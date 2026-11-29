import type { PlanoMesCompra, PlanoMesPessoaLazer } from '@nossagrana/types';

import { deCentavos, paraCentavos } from '../cofrinho/cofrinho.centavos.js';
import { mesDeVencimento } from '../transacao/mes-referencia.service.js';
import { disponivelDoLazer, donoDoLazer } from './plano-mes.regras.js';
import type { CompraDeLazer, LiberacaoDoMes, MembroDoPlano } from './plano-mes.types.js';

const semDias = (c: CompraDeLazer) =>
  c.cartao.dataFechamento === null || c.cartao.dataVencimento === null;

/** A compra entra no plano do mês quando a fatura dela vence nesse mês. */
export function venceNoMes(compra: CompraDeLazer, mes: string): boolean {
  const vencimento = mesDeVencimento({
    mesReferencia: compra.mesReferencia,
    dataFechamento: compra.cartao.dataFechamento,
    dataVencimento: compra.cartao.dataVencimento,
  });
  return vencimento === mes;
}

function compraDoPlano(compra: CompraDeLazer): PlanoMesCompra {
  return {
    transacaoId: compra.transacaoId,
    descricao: compra.descricao,
    data: compra.data,
    valor: compra.valor,
    cartaoId: compra.cartao.id,
    cartaoNome: compra.cartao.nome,
    cartaoSemDias: semDias(compra),
  };
}

function liberacaoDoPlano(liberacao: LiberacaoDoMes | undefined) {
  if (!liberacao) return null;
  const { id, direito, desconto, valor, transacaoId, liberadoEm } = liberacao;
  return { id, direito, desconto, valor, transacaoId, liberadoEm: liberadoEm.toISOString() };
}

/** Passo 4 de uma pessoa: o direito, o que a fatura do mês já descontou e o que sobra liberar. */
function pessoaDoPlano(
  membro: MembroDoPlano,
  compras: CompraDeLazer[],
  liberacao: LiberacaoDoMes | undefined,
): PlanoMesPessoaLazer {
  const descontoCentavos = compras.reduce((soma, c) => soma + paraCentavos(c.valor), 0);
  const direitoCentavos = paraCentavos(membro.direitoLazer);
  const { disponivelCentavos, excedenteCentavos } = disponivelDoLazer(
    direitoCentavos,
    descontoCentavos,
  );
  return {
    usuarioId: membro.usuarioId,
    nome: membro.nome,
    direito: deCentavos(direitoCentavos),
    desconto: deCentavos(descontoCentavos),
    compras: compras.map(compraDoPlano),
    disponivel: deCentavos(disponivelCentavos),
    excedente: deCentavos(excedenteCentavos),
    liberacao: liberacaoDoPlano(liberacao),
  };
}

export interface LazerDoMes {
  pessoas: PlanoMesPessoaLazer[];
  cartoesSemDias: Array<{ id: string; nome: string }>;
  /** Soma dos direitos dos membros atuais, em centavos, para a sobra. */
  direitosCentavos: number;
}

/**
 * Passo 4. Só membros atuais aparecem: compra de quem saiu, e gasto "da
 * família", não desconta de ninguém.
 */
export function montarLazer(input: {
  mes: string;
  membros: MembroDoPlano[];
  compras: CompraDeLazer[];
  liberacoes: LiberacaoDoMes[];
}): LazerDoMes {
  const doMes = input.compras.filter((c) => venceNoMes(c, input.mes));
  const liberacaoPorPessoa = new Map(input.liberacoes.map((l) => [l.usuarioId, l]));
  const pessoas = input.membros.map((membro) =>
    pessoaDoPlano(
      membro,
      doMes.filter((c) => donoDoLazer(c) === membro.usuarioId),
      liberacaoPorPessoa.get(membro.usuarioId),
    ),
  );
  const direitosCentavos = pessoas.reduce((soma, p) => soma + paraCentavos(p.direito), 0);
  return { pessoas, cartoesSemDias: cartoesSemDias(doMes), direitosCentavos };
}

function cartoesSemDias(compras: CompraDeLazer[]): Array<{ id: string; nome: string }> {
  const porId = new Map<string, string>();
  for (const compra of compras.filter(semDias)) porId.set(compra.cartao.id, compra.cartao.nome);
  return [...porId].map(([id, nome]) => ({ id, nome }));
}
