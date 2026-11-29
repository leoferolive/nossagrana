import { ErroComEnvelopeHttp } from '../../shared/http/erro-com-envelope.js';
import { executarComIdempotencia } from '../../shared/idempotencia/idempotencia.executor.js';
import type {
  OpcoesIdempotencia,
  ResultadoIdempotente,
} from '../../shared/idempotencia/idempotencia.types.js';
import type { ReferenciaOwnershipChecker } from '../../shared/referencia-ownership/referencia-ownership.types.js';
import { referenciaEsperada } from '../../shared/referencia-ownership/referencia-ownership.validator.js';
import type { UnitOfWork } from '../../shared/unit-of-work/unit-of-work.types.js';
import { calcularMesReferencia } from './mes-referencia.service.js';
import { planejarRegistro, type PlanoRegistro } from './transacao.plano-registro.js';
import type {
  CofrinhoHandler,
  LiberacaoLazerConsulta,
  RegistrarTransacaoInput,
  SnapshotNotifier,
  Transacao,
  TransacaoFiltros,
  TransacaoRepositorios,
  TransacaoRepository,
} from './transacao.types.js';

export class TransacaoNotFoundError extends Error {
  constructor() {
    super('Transacao nao encontrada');
  }
}

/**
 * A despesa foi lançada por uma liberação de lazer: quem a edita ou desfaz é o
 * plano do mês (refazer ou desfazer a liberação), para o valor liberado e a
 * despesa nunca divergirem. Responde 409 pelo handler central.
 */
export class LancamentoDeLiberacaoLazerError extends ErroComEnvelopeHttp {
  readonly statusHttp = 409;
  readonly code = 'LANCAMENTO_DE_LIBERACAO_LAZER';

  constructor(transacaoId: string) {
    super(
      `Lançamento ${transacaoId} foi criado pela liberação do lazer do mês: refaça ou desfaça a liberação pelo Planejar em vez de editar ou excluir o lançamento`,
    );
  }
}

interface EditarInput {
  id: string;
  familiaId: string;
  tipo: 'receita' | 'despesa';
  valor: string;
  categoriaId: string;
  descricao?: string | null;
  data: string;
  metodoPagamentoId?: string | null;
  metodoPagamentoTipo?: 'credito' | 'debito' | 'pix' | 'dinheiro' | null;
  dataFechamento?: number | null;
  /** `undefined` mantém o que o lançamento já tem; `null` remove o dono do lazer. */
  lazerDeUsuarioId?: string | null;
  lazerDaFamilia?: boolean;
}

export class TransacaoService {
  constructor(
    private readonly repository: TransacaoRepository,
    private readonly referencias: ReferenciaOwnershipChecker,
    private readonly unitOfWork: UnitOfWork<TransacaoRepositorios>,
    private readonly snapshotNotifier?: SnapshotNotifier,
    private readonly cofrinhoHandler?: CofrinhoHandler,
    private readonly liberacoes?: LiberacaoLazerConsulta,
  ) {}

  /**
   * Pai, filhas (parcelas/recorrências) e movimentações de cofrinho são
   * gravados numa única Unit of Work (#85): falha em qualquer ponto desfaz
   * tudo, e a promise só resolve depois do commit.
   */
  async registrar(input: RegistrarTransacaoInput): Promise<Transacao> {
    const plano = await this.planejar(input);
    return this.unitOfWork.executar(({ repos }) => this.gravarPlano(repos, plano));
  }

  /**
   * `registrar` com `Idempotency-Key` (#90): a reserva da chave é a 1ª escrita
   * da MESMA unidade da série — replay devolve a resposta gravada sem gravar
   * nada; falha desfaz série e chave. Sem opções (`null`), executa sempre.
   * As validações de entrada rodam antes, também num replay.
   */
  async registrarIdempotente(
    input: RegistrarTransacaoInput,
    idempotencia: OpcoesIdempotencia<Transacao> | null,
  ): Promise<ResultadoIdempotente<Transacao>> {
    const plano = await this.planejar(input);
    return this.unitOfWork.executar(({ repos }) =>
      executarComIdempotencia(repos.idempotencia, idempotencia, () =>
        this.gravarPlano(repos, plano),
      ),
    );
  }

  private async planejar(input: RegistrarTransacaoInput): Promise<PlanoRegistro> {
    // Antes de qualquer escrita: parcelas/séries não podem ficar parcialmente gravadas.
    await this.referencias.validar({
      familiaId: input.familiaId,
      categoria: { id: input.categoriaId, exigirAtiva: true, tipo: input.tipo },
      metodoPagamento: referenciaEsperada(input.metodoPagamentoId),
      cofrinho: referenciaEsperada(input.cofrinhoId),
      membro: referenciaEsperada(input.lazerDeUsuarioId),
    });
    return planejarRegistro(input);
  }

  private async gravarPlano(repos: TransacaoRepositorios, plano: PlanoRegistro) {
    const pai = await repos.transacoes.create(plano.pai);
    if (plano.filhas.length === 0) return pai;

    const filhas = await repos.transacoes.createMany(
      plano.filhas.map((filha) => ({ ...filha, transacaoPaiId: pai.id })),
    );
    await this.movimentarCofrinho(repos, filhas, plano.cofrinhoDasFilhas);
    return pai;
  }

  /**
   * Processar movimentações de cofrinho para filhas recorrentes. Roda dentro
   * da unidade: se falhar, as transações são desfeitas. O handler recebe os
   * `repos` do tx (#59), então o que ele grava entra no mesmo commit/rollback.
   */
  private async movimentarCofrinho(
    repos: TransacaoRepositorios,
    filhas: Transacao[],
    cofrinhoId: string | null,
  ) {
    if (!cofrinhoId || !this.cofrinhoHandler) return;
    for (const filha of filhas) {
      const { id, familiaId, valor, usuarioRegistrouId, mesReferencia, descricao } = filha;
      await this.cofrinhoHandler.processarTransacaoComCofrinho(
        { id, familiaId, valor, cofrinhoId, usuarioRegistrouId, mesReferencia, descricao },
        repos,
      );
    }
  }

  async listar(filtros: TransacaoFiltros) {
    return this.repository.list(filtros);
  }

  async detalhe(input: { id: string; familiaId: string }) {
    const t = await this.repository.findById(input);
    if (!t) throw new TransacaoNotFoundError();
    return t;
  }

  async editar(input: EditarInput) {
    const dataObj = new Date(`${input.data}T12:00:00Z`);
    const mesReferencia = calcularMesReferencia({
      data: dataObj,
      tipo: input.metodoPagamentoTipo ?? null,
      dataFechamento: input.dataFechamento ?? null,
    });

    const existing = await this.repository.findById({ id: input.id, familiaId: input.familiaId });
    if (!existing) throw new TransacaoNotFoundError();
    await this.recusarSeDeLiberacao(existing);

    await this.referencias.validar({
      familiaId: input.familiaId,
      // Mesma categoria já gravada pode seguir inativa; troca exige categoria ativa.
      categoria: {
        id: input.categoriaId,
        exigirAtiva: input.categoriaId !== existing.categoriaId,
        tipo: input.tipo,
      },
      metodoPagamento: referenciaEsperada(input.metodoPagamentoId, existing.metodoPagamentoId),
      // O mesmo dono já gravado pode seguir mesmo que tenha saído da família.
      membro: donoNovoDoLazer(input, existing),
    });

    const updated = await this.repository.update({
      id: input.id,
      familiaId: input.familiaId,
      tipo: input.tipo,
      valor: input.valor,
      categoriaId: input.categoriaId,
      descricao: input.descricao ?? null,
      data: input.data,
      mesReferencia,
      metodoPagamentoId: input.metodoPagamentoId ?? null,
      ...lazerAposEdicao(input),
    });

    if (!updated) throw new TransacaoNotFoundError();

    await this.snapshotNotifier?.marcarDivergente(input.familiaId, existing.mesReferencia);

    return updated;
  }

  async excluir(input: { id: string; familiaId: string }) {
    const existing = await this.repository.findById(input);
    if (!existing) throw new TransacaoNotFoundError();
    await this.recusarSeDeLiberacao(existing);

    const deleted = await this.repository.delete(input);
    if (!deleted) throw new TransacaoNotFoundError();

    await this.snapshotNotifier?.marcarDivergente(input.familiaId, existing.mesReferencia);
  }

  private async recusarSeDeLiberacao(transacao: Transacao): Promise<void> {
    const deLiberacao = await this.liberacoes?.transacaoEhDeLiberacao({
      transacaoId: transacao.id,
      familiaId: transacao.familiaId,
    });
    if (deLiberacao) throw new LancamentoDeLiberacaoLazerError(transacao.id);
  }

  async anteciparParcelas(input: {
    transacaoPaiId: string;
    familiaId: string;
    novoMesReferencia: string;
    dataMinima: string;
  }) {
    const updated = await this.repository.updateManyByPaiId({
      transacaoPaiId: input.transacaoPaiId,
      familiaId: input.familiaId,
      dataMinima: input.dataMinima,
      fields: { mesReferencia: input.novoMesReferencia },
    });

    if (updated === 0) throw new TransacaoNotFoundError();
    return updated;
  }
}

/** Dono do lazer a validar na edição: só um dono novo, diferente do gravado. */
function donoNovoDoLazer(input: EditarInput, existing: Transacao) {
  if (!input.lazerDeUsuarioId || input.lazerDeUsuarioId === existing.lazerDeUsuarioId) {
    return undefined;
  }
  return { id: input.lazerDeUsuarioId, exigirAtiva: true };
}

/**
 * Lazer gravado pela edição: o que foi enviado vale e o outro estado é limpo
 * (uma pessoa desfaz "da família" e vice-versa); sem nada enviado, o repositório mantém o gravado.
 */
function lazerAposEdicao(input: EditarInput) {
  if (input.lazerDaFamilia === true) return { lazerDaFamilia: true, lazerDeUsuarioId: null };
  if (input.lazerDeUsuarioId) {
    return { lazerDeUsuarioId: input.lazerDeUsuarioId, lazerDaFamilia: false };
  }
  return {
    ...(input.lazerDeUsuarioId === null && { lazerDeUsuarioId: null }),
    ...(input.lazerDaFamilia === false && { lazerDaFamilia: false }),
  };
}
