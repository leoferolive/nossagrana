import type { PlanoMesPessoaLazer } from '@nossagrana/types';

import { nomeDoMes } from '../../utils/date';
import { decimalParaCentavos } from '../../utils/valor-monetario';

/** O cartão de crédito da família, com os dias que decidem em que fatura a compra entra. */
export interface CartaoDoLazer {
  id: string;
  nome: string;
  dataFechamento: number | null;
  dataVencimento: number | null;
}

const temDias = (cartao: CartaoDoLazer): boolean =>
  cartao.dataFechamento !== null && cartao.dataVencimento !== null;

const doisDigitos = (n: number): string => String(n).padStart(2, '0');

const diasDoMes = (mes: string): number => {
  const [ano = 0, numero = 1] = mes.split('-').map(Number);
  return new Date(ano, numero, 0).getDate();
};

/** "05/11" no mês dado; vencimento além do fim do mês (31 em novembro) vale o último dia. */
const vencimentoNoMes = (dia: number, mes: string): string =>
  `${doisDigitos(Math.min(dia, diasDoMes(mes)))}/${mes.slice(5, 7)}`;

/** O cartão único que dá o dia da fatura: o das compras ou, sem compras, o único com dias. */
const cartaoDaFatura = (
  pessoa: PlanoMesPessoaLazer,
  cartoes: CartaoDoLazer[],
): CartaoDoLazer | null | undefined => {
  const ids = new Set(pessoa.compras.map((compra) => compra.cartaoId));
  if (ids.size === 0)
    return cartoes.filter(temDias).length === 1 ? cartoes.find(temDias) : undefined;
  if (ids.size > 1) return undefined;
  return cartoes.find((cartao) => cartao.id === [...ids][0]) ?? null;
};

/**
 * Rótulo do desconto: "Lazer na fatura que vence em 05/11" quando há uma fatura só (a das compras
 * da pessoa, ou o único cartão com dias da família), "Lazer nas faturas que vencem em novembro"
 * com mais de uma. Sem o dia do cartão (sem dias ou fora da lista), diz só o mês.
 */
export const rotuloDaFatura = (
  pessoa: PlanoMesPessoaLazer,
  cartoes: CartaoDoLazer[],
  mesVencimento: string,
): string => {
  const cartao = cartaoDaFatura(pessoa, cartoes);
  if (cartao === undefined) return `Lazer nas faturas que vencem em ${nomeDoMes(mesVencimento)}`;
  if (cartao === null || cartao.dataVencimento === null || !temDias(cartao)) {
    return `Lazer na fatura que vence em ${nomeDoMes(mesVencimento)}`;
  }
  return `Lazer na fatura que vence em ${vencimentoNoMes(cartao.dataVencimento, mesVencimento)}`;
};

/**
 * Quanto "Confirmar lazer" libera: o disponível de quem ainda não tem liberação, inclusive quem
 * tem disponível zero (a liberação sem despesa é o que deixa o passo pronto).
 */
export const totalALiberar = (pessoas: PlanoMesPessoaLazer[]) => {
  const faltam = pessoas.filter((pessoa) => pessoa.liberacao === null);
  return {
    centavos: faltam.reduce((soma, pessoa) => soma + decimalParaCentavos(pessoa.disponivel), 0),
    usuarioIds: faltam.map((pessoa) => pessoa.usuarioId),
  };
};

/** O direito ou o desconto de hoje já não são os de quando o lazer foi liberado. */
export const liberacaoDesatualizada = (pessoa: PlanoMesPessoaLazer): boolean => {
  const { liberacao } = pessoa;
  if (liberacao === null) return false;
  return (
    decimalParaCentavos(liberacao.direito) !== decimalParaCentavos(pessoa.direito) ||
    decimalParaCentavos(liberacao.desconto) !== decimalParaCentavos(pessoa.desconto)
  );
};

/** "05/11" a partir de AAAA-MM-DD, sem converter fuso. */
export const diaEMes = (dataISO: string): string =>
  `${dataISO.slice(8, 10)}/${dataISO.slice(5, 7)}`;

/** "17/11": o dia da liberação em São Paulo (o instante vem em UTC, e à noite o UTC já é o dia seguinte). */
export const dataDaLiberacao = (liberadoEm: string): string =>
  new Date(liberadoEm).toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
  });
