import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';

import { db } from '../../db/client.js';
import type { ExecutorDrizzle } from '../../db/executor.types.js';
import { liberacoesLazer } from '../../db/schema.js';
import type { ParticipanteInMemory } from '../../shared/unit-of-work/unit-of-work.types.js';
import { encontrarErroPostgres } from '../../shared/postgres/encontrar-erro-postgres.js';
import type { LiberacaoLazerConsulta } from '../transacao/transacao.types.js';
import { INDICE_LIBERACAO_UNICA, LiberacaoDuplicadaError } from './plano-mes.errors.js';
import type {
  LiberacaoDoMes,
  LiberacaoLazer,
  LiberacaoLazerAtualizada,
  LiberacaoLazerRepository,
  NovaLiberacaoLazer,
} from './plano-mes.types.js';

const SQLSTATE_UNIQUE_VIOLATION = '23505';

/** Produção: a despesa é "de liberação" se alguma liberação da família aponta para ela. */
export class DrizzleLiberacaoLazerConsulta implements LiberacaoLazerConsulta {
  constructor(private readonly database: ExecutorDrizzle = db) {}

  async transacaoEhDeLiberacao(input: {
    transacaoId: string;
    familiaId: string;
  }): Promise<boolean> {
    const [achada] = await this.database
      .select({ id: liberacoesLazer.id })
      .from(liberacoesLazer)
      .where(
        and(
          eq(liberacoesLazer.transacaoId, input.transacaoId),
          eq(liberacoesLazer.familiaId, input.familiaId),
        ),
      )
      .limit(1);
    return achada !== undefined;
  }
}

const CAMPOS = {
  id: liberacoesLazer.id,
  familiaId: liberacoesLazer.familiaId,
  usuarioId: liberacoesLazer.usuarioId,
  mesReferencia: liberacoesLazer.mesReferencia,
  direito: liberacoesLazer.direito,
  desconto: liberacoesLazer.desconto,
  valor: liberacoesLazer.valor,
  transacaoId: liberacoesLazer.transacaoId,
  liberadoPor: liberacoesLazer.liberadoPor,
  liberadoEm: liberacoesLazer.liberadoEm,
} as const;

/* v8 ignore start -- coberto contra PostgreSQL real em db/tests/plano-mes-liberacao.pg.test.ts */
/** Escritas da liberação no PostgreSQL; toda consulta e mudança filtra por `familia_id`. */
export class DrizzleLiberacaoLazerRepository
  extends DrizzleLiberacaoLazerConsulta
  implements LiberacaoLazerRepository
{
  constructor(private readonly executor: ExecutorDrizzle = db) {
    super(executor);
  }

  async buscar(input: {
    familiaId: string;
    usuarioId: string;
    mesReferencia: string;
  }): Promise<LiberacaoLazer | null> {
    const [achada] = await this.executor
      .select(CAMPOS)
      .from(liberacoesLazer)
      .where(
        and(
          eq(liberacoesLazer.familiaId, input.familiaId),
          eq(liberacoesLazer.usuarioId, input.usuarioId),
          eq(liberacoesLazer.mesReferencia, input.mesReferencia),
        ),
      )
      .limit(1);
    return achada ?? null;
  }

  async criar(input: NovaLiberacaoLazer): Promise<LiberacaoLazer> {
    try {
      const [criada] = await this.executor.insert(liberacoesLazer).values(input).returning(CAMPOS);
      return criada as LiberacaoLazer;
    } catch (erro) {
      const violacao = encontrarErroPostgres(erro, SQLSTATE_UNIQUE_VIOLATION);
      if (violacao?.constraint_name !== INDICE_LIBERACAO_UNICA) throw erro;
      throw new LiberacaoDuplicadaError(input.usuarioId, input.mesReferencia);
    }
  }

  async atualizar(input: LiberacaoLazerAtualizada): Promise<LiberacaoLazer | null> {
    const { id, familiaId, ...campos } = input;
    const [atualizada] = await this.executor
      .update(liberacoesLazer)
      .set(campos)
      .where(and(eq(liberacoesLazer.id, id), eq(liberacoesLazer.familiaId, familiaId)))
      .returning(CAMPOS);
    return atualizada ?? null;
  }

  async remover(input: { id: string; familiaId: string }): Promise<boolean> {
    const removidas = await this.executor
      .delete(liberacoesLazer)
      .where(and(eq(liberacoesLazer.id, input.id), eq(liberacoesLazer.familiaId, input.familiaId)))
      .returning({ id: liberacoesLazer.id });
    return removidas.length > 0;
  }
}
/* v8 ignore stop */

/**
 * Fake: guarda as liberações por família, participa da `InMemoryUnitOfWork`
 * (staging publicado só no commit) e é a ÚNICA fonte das liberações dos testes
 * de rota: o resumo do plano e a guarda do `TransacaoService` leem daqui.
 */
export class InMemoryLiberacaoLazerRepository
  implements LiberacaoLazerRepository, ParticipanteInMemory<InMemoryLiberacaoLazerRepository>
{
  private liberacoes: LiberacaoLazer[] = [];
  private transacoesVinculadas = new Set<string>();

  abrirStaging(): InMemoryLiberacaoLazerRepository {
    const staging = new InMemoryLiberacaoLazerRepository();
    staging.liberacoes = [...this.liberacoes];
    staging.transacoesVinculadas = new Set(this.transacoesVinculadas);
    return staging;
  }

  publicar(staging: InMemoryLiberacaoLazerRepository): void {
    this.liberacoes = [...staging.liberacoes];
    this.transacoesVinculadas = new Set(staging.transacoesVinculadas);
  }

  /** Teste: liga uma despesa a uma liberação sem montar a liberação inteira. */
  vincularTransacao(input: { familiaId: string; transacaoId: string }): void {
    this.transacoesVinculadas.add(`${input.familiaId}:${input.transacaoId}`);
  }

  /** Teste: liberação já existente no mês. */
  semear(liberacao: LiberacaoLazer): void {
    this.liberacoes.push(liberacao);
  }

  async transacaoEhDeLiberacao(input: {
    transacaoId: string;
    familiaId: string;
  }): Promise<boolean> {
    if (this.transacoesVinculadas.has(`${input.familiaId}:${input.transacaoId}`)) return true;
    return this.liberacoes.some(
      (l) => l.familiaId === input.familiaId && l.transacaoId === input.transacaoId,
    );
  }

  async buscar(input: {
    familiaId: string;
    usuarioId: string;
    mesReferencia: string;
  }): Promise<LiberacaoLazer | null> {
    return (
      this.liberacoes.find(
        (l) =>
          l.familiaId === input.familiaId &&
          l.usuarioId === input.usuarioId &&
          l.mesReferencia === input.mesReferencia,
      ) ?? null
    );
  }

  async criar(input: NovaLiberacaoLazer): Promise<LiberacaoLazer> {
    if (await this.buscar(input)) {
      throw new LiberacaoDuplicadaError(input.usuarioId, input.mesReferencia);
    }
    const criada: LiberacaoLazer = { ...input, id: randomUUID(), liberadoEm: new Date() };
    this.liberacoes.push(criada);
    return criada;
  }

  async atualizar(input: LiberacaoLazerAtualizada): Promise<LiberacaoLazer | null> {
    const indice = this.liberacoes.findIndex(
      (l) => l.id === input.id && l.familiaId === input.familiaId,
    );
    if (indice === -1) return null;
    const { direito, desconto, valor, transacaoId, liberadoPor, liberadoEm } = input;
    const atual = this.liberacoes[indice] as LiberacaoLazer;
    const atualizada = { ...atual, direito, desconto, valor, transacaoId, liberadoPor, liberadoEm };
    this.liberacoes[indice] = atualizada;
    return atualizada;
  }

  async remover(input: { id: string; familiaId: string }): Promise<boolean> {
    const antes = this.liberacoes.length;
    this.liberacoes = this.liberacoes.filter(
      (l) => !(l.id === input.id && l.familiaId === input.familiaId),
    );
    return this.liberacoes.length < antes;
  }

  async listarDoMes(input: {
    familiaId: string;
    mesReferencia: string;
  }): Promise<LiberacaoDoMes[]> {
    return this.liberacoes.filter(
      (l) => l.familiaId === input.familiaId && l.mesReferencia === input.mesReferencia,
    );
  }
}
