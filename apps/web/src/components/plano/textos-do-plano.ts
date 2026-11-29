import type { PlanoMes, PlanoMesPasso } from '@nossagrana/types';

import { formatBRL } from '../../utils/formatting';
import { centavosParaDecimal, decimalParaCentavos } from '../../utils/valor-monetario';

import { PASSOS_DO_PLANO, passoDoPlano, type DadosDoPasso } from './passos';

const plural = (quantidade: number, [singular, varios]: readonly [string, string]): string =>
  quantidade === 1 ? singular : varios;

/** "3 de 5 lançadas"; passo sem modelos diz isso em vez de "0 de 0". */
export const situacaoDoPasso = (passo: PlanoMesPasso, dados: DadosDoPasso): string =>
  passo.quantidade === 0
    ? 'Sem modelos'
    : `${passo.lancados} de ${passo.quantidade} ${plural(passo.quantidade, dados.lancado)}`;

/** "1 de 2 liberados" no passo do lazer. */
export const situacaoDoLazer = (plano: PlanoMes): string => {
  const { pessoas } = plano.lazer;
  if (pessoas.length === 0) return 'Sem pessoas';
  const liberadas = pessoas.filter((pessoa) => pessoa.liberacao !== null).length;
  return `${liberadas} de ${pessoas.length} ${pessoas.length === 1 ? 'liberado' : 'liberados'}`;
};

/** Soma dos direitos de lazer das pessoas, em decimal da API. */
export const subtotalDoLazer = (plano: PlanoMes): string =>
  centavosParaDecimal(
    plano.lazer.pessoas.reduce((soma, pessoa) => soma + decimalParaCentavos(pessoa.direito), 0),
  );

/** Valor de uma linha que sai da sobra: o sinal "−" vem na frente do valor. */
export const valorDeDesconto = (decimal: string): string => `−${formatBRL(decimal)}`;

/** "Ainda faltam 2 contas fixas para lançar", uma frase por passo com algo a lançar. */
export const pendenciasDoPlano = (plano: PlanoMes): string[] =>
  PASSOS_DO_PLANO.flatMap((dados) => {
    const passo = passoDoPlano(plano, dados);
    const faltam = passo.quantidade - passo.lancados;
    if (faltam <= 0) return [];
    const verbo = faltam === 1 ? 'falta' : 'faltam';
    return [`Ainda ${verbo} ${faltam} ${plural(faltam, dados.pendente)} para lançar`];
  });
