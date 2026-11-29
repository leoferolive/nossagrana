import type { PlanoMesLiberacaoResultado, PlanoMesPessoaLazer } from '@nossagrana/types';

import { executarComIdempotencia } from '../../shared/idempotencia/idempotencia.executor.js';
import type {
  OpcoesIdempotencia,
  ResultadoIdempotente,
} from '../../shared/idempotencia/idempotencia.types.js';
import type { ReferenciaOwnershipChecker } from '../../shared/referencia-ownership/referencia-ownership.types.js';
import { ReferenciaInvalidaError } from '../../shared/referencia-ownership/referencia-ownership.validator.js';
import type { UnitOfWork } from '../../shared/unit-of-work/unit-of-work.types.js';
import { deCentavos, paraCentavos } from '../cofrinho/cofrinho.centavos.js';
import type { FamiliaRepository } from '../familia/familia.types.js';
import { mesAnterior } from '../transacao/mes-referencia.service.js';
import type { SnapshotNotifier } from '../transacao/transacao.types.js';
import {
  ApenasAdminError,
  CategoriaLazerAusenteError,
  LiberacaoNaoEncontradaError,
  MesFechadoParaLazerError,
} from './plano-mes.errors.js';
import { montarLazer } from './plano-mes.lazer.js';
import type { RelogioDoPlano } from './plano-mes.relogio.js';
import type {
  LiberacaoLazer,
  LiberacaoRepositorios,
  PlanoMesRepository,
} from './plano-mes.types.js';

export interface DependenciasLiberacao {
  unitOfWork: UnitOfWork<LiberacaoRepositorios>;
  /** Fora da unidade: categoria de lazer e direito de lazer. */
  planoMes: PlanoMesRepository;
  referencias: ReferenciaOwnershipChecker;
  admins: Pick<FamiliaRepository, 'isUserAdmin'>;
  snapshot?: SnapshotNotifier;
  relogio: RelogioDoPlano;
}

interface EntradaLiberar {
  familiaId: string;
  /** Quem confirmou o lazer (fica como autor da despesa). */
  atorId: string;
  mes: string;
  usuarioIds: string[];
}

export interface ResultadoLiberacao {
  mes: string;
  liberacoes: PlanoMesLiberacaoResultado[];
}

interface ContextoLiberacao {
  familiaId: string;
  atorId: string;
  mes: string;
  hoje: string;
  categoriaLazerId: string;
}

/**
 * Liberação do lazer do mês: lança, para cada pessoa, uma despesa na categoria
 * de lazer no valor disponível (direito − lazer dela no cartão, na fatura que
 * vence no mês). Uma liberação por família + pessoa + mês; liberar de novo
 * atualiza em vez de duplicar. Só o mês corrente aceita escrita.
 */
export class LiberacaoLazerService {
  constructor(private readonly deps: DependenciasLiberacao) {}

  /** Admin da família edita o direito de lazer de um membro atual. */
  async definirDireito(input: {
    familiaId: string;
    atorId: string;
    usuarioId: string;
    valor: string;
  }): Promise<{ usuarioId: string; direito: string }> {
    const { familiaId, atorId, usuarioId } = input;
    if (!(await this.deps.admins.isUserAdmin({ familiaId, usuarioId: atorId }))) {
      throw new ApenasAdminError(atorId, familiaId);
    }
    await this.exigirMembro(familiaId, usuarioId);
    const valor = deCentavos(paraCentavos(input.valor));
    const gravou = await this.deps.planoMes.definirDireitoLazer({ familiaId, usuarioId, valor });
    if (!gravou) throw naoEMembro(familiaId, usuarioId);
    return { usuarioId, direito: valor };
  }

  /**
   * Libera (ou refaz) o lazer de cada pessoa numa unidade só, com
   * `Idempotency-Key` opcional: tudo grava junto ou nada grava. Pessoas em
   * ordem de id para o lock de cada uma nunca cruzar com outra requisição.
   */
  async liberar(
    input: EntradaLiberar,
    idempotencia: OpcoesIdempotencia<ResultadoLiberacao> | null,
  ): Promise<ResultadoIdempotente<ResultadoLiberacao>> {
    this.exigirMesCorrente(input.mes);
    const usuarioIds = [...new Set(input.usuarioIds)].sort();
    const contexto = await this.prepararContexto(input);
    for (const usuarioId of usuarioIds) await this.exigirMembro(input.familiaId, usuarioId);

    const resultado = await this.deps.unitOfWork.executar(({ repos }) =>
      executarComIdempotencia(repos.idempotencia, idempotencia, async () => ({
        mes: input.mes,
        liberacoes: await this.liberarCada(repos, contexto, usuarioIds),
      })),
    );
    if (resultado.tipo === 'executada') await this.marcarSnapshot(input.familiaId, input.mes);
    return resultado;
  }

  /** Remove a despesa e a liberação da pessoa no mês, na mesma transação. */
  async desfazer(input: { familiaId: string; mes: string; usuarioId: string }): Promise<void> {
    const { familiaId, mes, usuarioId } = input;
    this.exigirMesCorrente(mes);
    await this.deps.unitOfWork.executar(async ({ repos }) => {
      // Mesmo lock do liberar; quem já saiu da família pode ter a liberação desfeita (sem lock).
      await repos.planoMes.travarMembro({ familiaId, usuarioId });
      const liberacao = await repos.liberacoes.buscar({ familiaId, usuarioId, mesReferencia: mes });
      if (!liberacao) throw new LiberacaoNaoEncontradaError(usuarioId, mes);
      // A liberação aponta para a despesa (FK): ela sai primeiro.
      await repos.liberacoes.remover({ id: liberacao.id, familiaId });
      if (liberacao.transacaoId) {
        await repos.transacoes.delete({ id: liberacao.transacaoId, familiaId });
      }
    });
    await this.marcarSnapshot(familiaId, mes);
  }

  private exigirMesCorrente(mes: string): void {
    const corrente = this.deps.relogio.mesCorrente();
    if (mes !== corrente) throw new MesFechadoParaLazerError(mes, corrente);
  }

  private async exigirMembro(familiaId: string, usuarioId: string): Promise<void> {
    await this.deps.referencias.validar({
      familiaId,
      membro: { id: usuarioId, exigirAtiva: true },
    });
  }

  private async prepararContexto(input: EntradaLiberar): Promise<ContextoLiberacao> {
    const { familiaId, atorId, mes } = input;
    const categoriaLazerId = await this.deps.planoMes.buscarCategoriaLazerId({ familiaId });
    if (!categoriaLazerId) throw new CategoriaLazerAusenteError(familiaId);
    await this.deps.referencias.validar({
      familiaId,
      categoria: { id: categoriaLazerId, exigirAtiva: true, tipo: 'despesa' },
    });
    return { familiaId, atorId, mes, hoje: this.deps.relogio.hoje(), categoriaLazerId };
  }

  private async liberarCada(
    repos: LiberacaoRepositorios,
    contexto: ContextoLiberacao,
    usuarioIds: string[],
  ): Promise<PlanoMesLiberacaoResultado[]> {
    const resultados: PlanoMesLiberacaoResultado[] = [];
    for (const usuarioId of usuarioIds) {
      resultados.push(await liberarPessoa(repos, contexto, usuarioId));
    }
    return resultados;
  }

  private async marcarSnapshot(familiaId: string, mes: string): Promise<void> {
    await this.deps.snapshot?.marcarDivergente(familiaId, mes);
  }
}

function naoEMembro(familiaId: string, usuarioId: string): ReferenciaInvalidaError {
  return new ReferenciaInvalidaError(
    'membro',
    'nao_encontrada',
    `Referência inválida (membro da família): recebido "${usuarioId}", esperado um ID de membro da família ${familiaId}`,
  );
}

/** O que a pessoa tem a liberar agora: o passo 4 dela, calculado pelas mesmas regras do resumo. */
async function passoDaPessoa(
  repos: LiberacaoRepositorios,
  contexto: ContextoLiberacao,
  usuarioId: string,
): Promise<PlanoMesPessoaLazer> {
  const { familiaId, mes, categoriaLazerId } = contexto;
  const membro = await repos.planoMes.travarMembro({ familiaId, usuarioId });
  if (!membro) throw naoEMembro(familiaId, usuarioId);
  const compras = await repos.planoMes.listarComprasDeLazerNoCredito({
    familiaId,
    categoriaLazerId,
    mesesReferencia: [mesAnterior(mes), mes],
  });
  const { pessoas } = montarLazer({ mes, membros: [membro], compras, liberacoes: [] });
  return pessoas[0] as PlanoMesPessoaLazer;
}

async function liberarPessoa(
  repos: LiberacaoRepositorios,
  contexto: ContextoLiberacao,
  usuarioId: string,
): Promise<PlanoMesLiberacaoResultado> {
  const pessoa = await passoDaPessoa(repos, contexto, usuarioId);
  const existente = await repos.liberacoes.buscar({
    familiaId: contexto.familiaId,
    usuarioId,
    mesReferencia: contexto.mes,
  });
  const transacaoId = existente
    ? await refazer(repos, contexto, pessoa, existente)
    : await liberarNova(repos, contexto, pessoa);
  return {
    usuarioId,
    acao: existente ? 'refeita' : 'liberada',
    direito: pessoa.direito,
    desconto: pessoa.desconto,
    valor: pessoa.disponivel,
    transacaoId,
  };
}

const temValor = (pessoa: PlanoMesPessoaLazer) => paraCentavos(pessoa.disponivel) > 0;

/** Despesa de lazer da pessoa: categoria de lazer, valor disponível, sem forma de pagamento. */
async function lancarDespesa(
  repos: LiberacaoRepositorios,
  contexto: ContextoLiberacao,
  pessoa: PlanoMesPessoaLazer,
): Promise<string> {
  const despesa = await repos.transacoes.create({
    familiaId: contexto.familiaId,
    tipo: 'despesa',
    valor: pessoa.disponivel,
    categoriaId: contexto.categoriaLazerId,
    descricao: `Lazer de ${pessoa.nome}`,
    data: contexto.hoje,
    mesReferencia: contexto.mes,
    metodoPagamentoId: null,
    usuarioRegistrouId: contexto.atorId,
    lazerDeUsuarioId: pessoa.usuarioId,
  });
  return despesa.id;
}

async function liberarNova(
  repos: LiberacaoRepositorios,
  contexto: ContextoLiberacao,
  pessoa: PlanoMesPessoaLazer,
): Promise<string | null> {
  const transacaoId = temValor(pessoa) ? await lancarDespesa(repos, contexto, pessoa) : null;
  await repos.liberacoes.criar({
    familiaId: contexto.familiaId,
    usuarioId: pessoa.usuarioId,
    mesReferencia: contexto.mes,
    direito: pessoa.direito,
    desconto: pessoa.desconto,
    valor: pessoa.disponivel,
    transacaoId,
    liberadoPor: contexto.atorId,
  });
  return transacaoId;
}

/**
 * Refazer: a liberação e a despesa continuam uma só. Ordem das escritas pela
 * FK da liberação para a despesa: criar a despesa antes de ligar, e desligar
 * antes de apagar.
 */
async function refazer(
  repos: LiberacaoRepositorios,
  contexto: ContextoLiberacao,
  pessoa: PlanoMesPessoaLazer,
  existente: LiberacaoLazer,
): Promise<string | null> {
  const transacaoId = await despesaRefeita(repos, contexto, pessoa, existente.transacaoId);
  await repos.liberacoes.atualizar({
    id: existente.id,
    familiaId: contexto.familiaId,
    direito: pessoa.direito,
    desconto: pessoa.desconto,
    valor: pessoa.disponivel,
    transacaoId,
    liberadoPor: contexto.atorId,
    liberadoEm: new Date(),
  });
  if (existente.transacaoId && !transacaoId) {
    await repos.transacoes.delete({ id: existente.transacaoId, familiaId: contexto.familiaId });
  }
  return transacaoId;
}

async function despesaRefeita(
  repos: LiberacaoRepositorios,
  contexto: ContextoLiberacao,
  pessoa: PlanoMesPessoaLazer,
  transacaoAtualId: string | null,
): Promise<string | null> {
  if (!temValor(pessoa)) return null;
  const atual = transacaoAtualId
    ? await repos.transacoes.findById({ id: transacaoAtualId, familiaId: contexto.familiaId })
    : null;
  if (!atual) return lancarDespesa(repos, contexto, pessoa);
  await repos.transacoes.update({
    id: atual.id,
    familiaId: atual.familiaId,
    tipo: atual.tipo,
    valor: pessoa.disponivel,
    categoriaId: atual.categoriaId,
    descricao: atual.descricao,
    data: atual.data,
    mesReferencia: atual.mesReferencia,
    metodoPagamentoId: atual.metodoPagamentoId,
  });
  return atual.id;
}
