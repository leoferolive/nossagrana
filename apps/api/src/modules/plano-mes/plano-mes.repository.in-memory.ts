import type { ParticipanteInMemory } from '../../shared/unit-of-work/unit-of-work.types.js';
import { InMemoryLiberacaoLazerRepository } from './plano-mes.liberacao.repository.js';
import type {
  CompraDeLazer,
  LancadoDoModelo,
  LiberacaoDoMes,
  MembroDoPlano,
  ModeloDoPlano,
  PlanoMesRepository,
} from './plano-mes.types.js';
import { paraCentavos, deCentavos } from '../cofrinho/cofrinho.centavos.js';

interface DaFamilia {
  familiaId: string;
}

/** Lançamento ligado a um modelo, como o repositório o enxerga. */
export interface LancamentoDeModelo extends DaFamilia {
  templateId: string;
  mesReferencia: string;
  valor: string;
}

/** Compra de lazer no crédito de uma categoria da família. */
export interface CompraSemeada extends CompraDeLazer, DaFamilia {
  categoriaId: string;
}

/**
 * Fake do repositório do plano do mês: guarda o que o teste semeia e filtra
 * por família como o banco faria (a família errada nunca enxerga o registro).
 */
export class InMemoryPlanoMesRepository
  implements PlanoMesRepository, ParticipanteInMemory<InMemoryPlanoMesRepository>
{
  private readonly modelos: Array<ModeloDoPlano & DaFamilia> = [];
  private readonly lancamentos: LancamentoDeModelo[] = [];
  private readonly membros: Array<MembroDoPlano & DaFamilia> = [];
  private readonly categoriasLazer = new Map<string, { id: string; ativa: boolean }>();
  private readonly compras: CompraSemeada[] = [];

  /** As liberações vivem num repositório só, que a guarda de transações e a unidade de trabalho também usam. */
  constructor(private readonly liberacoes = new InMemoryLiberacaoLazerRepository()) {}

  /** Leituras e direito não são transacionais neste fake: a unidade usa o próprio objeto. */
  abrirStaging(): InMemoryPlanoMesRepository {
    return this;
  }

  publicar(): void {}

  semearModelo(modelo: ModeloDoPlano & DaFamilia): void {
    this.modelos.push(modelo);
  }

  semearLancamento(lancamento: LancamentoDeModelo): void {
    this.lancamentos.push(lancamento);
  }

  semearMembro(membro: MembroDoPlano & DaFamilia): void {
    this.membros.push(membro);
  }

  semearCategoriaLazer(familiaId: string, categoriaId: string, ativa = true): void {
    this.categoriasLazer.set(familiaId, { id: categoriaId, ativa });
  }

  semearCompra(compra: CompraSemeada): void {
    this.compras.push(compra);
  }

  semearLiberacao(
    liberacao: LiberacaoDoMes & DaFamilia & { mesReferencia: string; liberadoPor?: string },
  ): void {
    this.liberacoes.semear({ liberadoPor: 'semente', ...liberacao });
  }

  async listarModelosAtivos(input: { familiaId: string }): Promise<ModeloDoPlano[]> {
    return this.modelos
      .filter((m) => m.familiaId === input.familiaId)
      .sort((a, b) => a.ordem - b.ordem);
  }

  async somarLancadosPorModelo(input: {
    familiaId: string;
    mesReferencia: string;
  }): Promise<LancadoDoModelo[]> {
    const somas = new Map<string, number>();
    for (const l of this.lancamentos) {
      if (l.familiaId !== input.familiaId || l.mesReferencia !== input.mesReferencia) continue;
      somas.set(l.templateId, (somas.get(l.templateId) ?? 0) + paraCentavos(l.valor));
    }
    return [...somas].map(([templateId, centavos]) => ({
      templateId,
      valor: deCentavos(centavos),
    }));
  }

  async listarMembros(input: { familiaId: string }): Promise<MembroDoPlano[]> {
    return this.membros.filter((m) => m.familiaId === input.familiaId);
  }

  async buscarCategoriaLazerId(input: { familiaId: string }): Promise<string | null> {
    const categoria = this.categoriasLazer.get(input.familiaId);
    return categoria?.ativa ? categoria.id : null;
  }

  async listarComprasDeLazerNoCredito(input: {
    familiaId: string;
    categoriaLazerId: string;
    mesesReferencia: string[];
  }): Promise<CompraDeLazer[]> {
    return this.compras.filter(
      (c) =>
        c.familiaId === input.familiaId &&
        c.categoriaId === input.categoriaLazerId &&
        input.mesesReferencia.includes(c.mesReferencia),
    );
  }

  async listarLiberacoes(input: {
    familiaId: string;
    mesReferencia: string;
  }): Promise<LiberacaoDoMes[]> {
    return this.liberacoes.listarDoMes(input);
  }

  async travarMembro(input: {
    familiaId: string;
    usuarioId: string;
  }): Promise<MembroDoPlano | null> {
    return (
      this.membros.find(
        (m) => m.familiaId === input.familiaId && m.usuarioId === input.usuarioId,
      ) ?? null
    );
  }

  async definirDireitoLazer(input: {
    familiaId: string;
    usuarioId: string;
    valor: string;
  }): Promise<boolean> {
    const indice = this.membros.findIndex(
      (m) => m.familiaId === input.familiaId && m.usuarioId === input.usuarioId,
    );
    if (indice === -1) return false;
    this.membros[indice] = { ...this.membros[indice]!, direitoLazer: input.valor };
    return true;
  }
}
