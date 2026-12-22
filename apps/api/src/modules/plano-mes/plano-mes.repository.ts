import { and, asc, eq, inArray, isNotNull, sql } from 'drizzle-orm';

import { db } from '../../db/client.js';
import type { ExecutorDrizzle } from '../../db/executor.types.js';
import {
  categorias,
  liberacoesLazer,
  metodosPagamento,
  templatesTransacao,
  transacoes,
  users,
  usuarioFamilia,
} from '../../db/schema.js';
import type {
  CompraDeLazer,
  LancadoDoModelo,
  LiberacaoDoMes,
  MembroDoPlano,
  ModeloDoPlano,
  PlanoMesRepository,
} from './plano-mes.types.js';

/* v8 ignore start -- coberto contra PostgreSQL real em db/tests/plano-mes.pg.test.ts */
/** Leituras do plano do mês no PostgreSQL; toda consulta filtra por `familia_id`. */
export class DrizzlePlanoMesRepository implements PlanoMesRepository {
  constructor(private readonly database: ExecutorDrizzle = db) {}

  async listarModelosAtivos(input: { familiaId: string }): Promise<ModeloDoPlano[]> {
    const linhas = await this.database
      .select({
        id: templatesTransacao.id,
        nome: templatesTransacao.nome,
        tipo: templatesTransacao.tipo,
        cofrinhoId: templatesTransacao.cofrinhoId,
        valorPadrao: templatesTransacao.valorPadrao,
        ordem: templatesTransacao.ordem,
      })
      .from(templatesTransacao)
      .where(
        and(eq(templatesTransacao.familiaId, input.familiaId), eq(templatesTransacao.ativo, true)),
      )
      .orderBy(asc(templatesTransacao.ordem), asc(templatesTransacao.nome));
    return linhas.map((linha) => ({ ...linha, tipo: linha.tipo as ModeloDoPlano['tipo'] }));
  }

  async somarLancadosPorModelo(input: {
    familiaId: string;
    mesReferencia: string;
  }): Promise<LancadoDoModelo[]> {
    const linhas = await this.database
      .select({
        templateId: transacoes.templateId,
        valor: sql<string>`sum(${transacoes.valor})::numeric(14,2)::text`,
      })
      .from(transacoes)
      .where(
        and(
          eq(transacoes.familiaId, input.familiaId),
          eq(transacoes.mesReferencia, input.mesReferencia),
          isNotNull(transacoes.templateId),
        ),
      )
      .groupBy(transacoes.templateId);
    return linhas.flatMap((l) =>
      l.templateId ? [{ templateId: l.templateId, valor: l.valor }] : [],
    );
  }

  async listarMembros(input: { familiaId: string }): Promise<MembroDoPlano[]> {
    return this.database
      .select({
        usuarioId: usuarioFamilia.usuarioId,
        nome: users.nome,
        direitoLazer: usuarioFamilia.direitoLazer,
      })
      .from(usuarioFamilia)
      .innerJoin(users, eq(usuarioFamilia.usuarioId, users.id))
      .where(eq(usuarioFamilia.familiaId, input.familiaId))
      .orderBy(asc(usuarioFamilia.dataEntrada), asc(users.nome));
  }

  async travarMembro(input: {
    familiaId: string;
    usuarioId: string;
  }): Promise<MembroDoPlano | null> {
    const [membro] = await this.database
      .select({
        usuarioId: usuarioFamilia.usuarioId,
        nome: users.nome,
        direitoLazer: usuarioFamilia.direitoLazer,
      })
      .from(usuarioFamilia)
      .innerJoin(users, eq(usuarioFamilia.usuarioId, users.id))
      .where(
        and(
          eq(usuarioFamilia.familiaId, input.familiaId),
          eq(usuarioFamilia.usuarioId, input.usuarioId),
        ),
      )
      .for('update', { of: usuarioFamilia });
    return membro ?? null;
  }

  async definirDireitoLazer(input: {
    familiaId: string;
    usuarioId: string;
    valor: string;
  }): Promise<boolean> {
    const atualizados = await this.database
      .update(usuarioFamilia)
      .set({ direitoLazer: input.valor })
      .where(
        and(
          eq(usuarioFamilia.familiaId, input.familiaId),
          eq(usuarioFamilia.usuarioId, input.usuarioId),
        ),
      )
      .returning({ usuarioId: usuarioFamilia.usuarioId });
    return atualizados.length > 0;
  }

  async buscarCategoriaLazerId(input: { familiaId: string }): Promise<string | null> {
    const [achada] = await this.database
      .select({ id: categorias.id })
      .from(categorias)
      .where(
        and(
          eq(categorias.familiaId, input.familiaId),
          eq(categorias.papel, 'lazer'),
          eq(categorias.ativo, true),
        ),
      )
      .limit(1);
    return achada?.id ?? null;
  }

  async listarComprasDeLazerNoCredito(input: {
    familiaId: string;
    categoriaLazerId: string;
    mesesReferencia: string[];
  }): Promise<CompraDeLazer[]> {
    const linhas = await this.database
      .select({
        transacaoId: transacoes.id,
        descricao: transacoes.descricao,
        data: transacoes.data,
        valor: transacoes.valor,
        mesReferencia: transacoes.mesReferencia,
        usuarioRegistrouId: transacoes.usuarioRegistrouId,
        lazerDeUsuarioId: transacoes.lazerDeUsuarioId,
        lazerDaFamilia: transacoes.lazerDaFamilia,
        cartaoId: metodosPagamento.id,
        cartaoNome: metodosPagamento.nome,
        dataFechamento: metodosPagamento.dataFechamento,
        dataVencimento: metodosPagamento.dataVencimento,
      })
      .from(transacoes)
      .innerJoin(
        metodosPagamento,
        and(
          eq(metodosPagamento.id, transacoes.metodoPagamentoId),
          eq(metodosPagamento.familiaId, transacoes.familiaId),
        ),
      )
      .where(
        and(
          eq(transacoes.familiaId, input.familiaId),
          eq(transacoes.categoriaId, input.categoriaLazerId),
          eq(transacoes.tipo, 'despesa'),
          eq(metodosPagamento.tipo, 'credito'),
          inArray(transacoes.mesReferencia, input.mesesReferencia),
        ),
      )
      .orderBy(asc(transacoes.data), asc(transacoes.criadoEm));
    return linhas.map(({ cartaoId, cartaoNome, dataFechamento, dataVencimento, ...compra }) => ({
      ...compra,
      cartao: { id: cartaoId, nome: cartaoNome, dataFechamento, dataVencimento },
    }));
  }

  async listarLiberacoes(input: {
    familiaId: string;
    mesReferencia: string;
  }): Promise<LiberacaoDoMes[]> {
    return this.database
      .select({
        id: liberacoesLazer.id,
        usuarioId: liberacoesLazer.usuarioId,
        direito: liberacoesLazer.direito,
        desconto: liberacoesLazer.desconto,
        valor: liberacoesLazer.valor,
        transacaoId: liberacoesLazer.transacaoId,
        liberadoEm: liberacoesLazer.liberadoEm,
      })
      .from(liberacoesLazer)
      .where(
        and(
          eq(liberacoesLazer.familiaId, input.familiaId),
          eq(liberacoesLazer.mesReferencia, input.mesReferencia),
        ),
      );
  }
}
/* v8 ignore stop */
