import type { PlanoMes, PlanoMesPasso } from '@nossagrana/types';

export type NumeroDoPasso = 1 | 2 | 3 | 4;
export type EstadoDoPasso = 'pronto' | 'andamento' | 'pendente';

export interface SituacaoDoPasso {
  passo: NumeroDoPasso;
  estado: EstadoDoPasso;
}

// Passo sem itens conta como pronto: não há nada a lançar.
const passoLancado = (passo: PlanoMesPasso): boolean => passo.lancados === passo.quantidade;

/**
 * Situação dos quatro passos: pronto, o primeiro não pronto em andamento e os demais pendentes.
 * Passos 1 a 3 estão prontos com todos os itens lançados; o passo 4, com todas as pessoas
 * liberadas no mês (sem pessoas, não há o que liberar e ele conta como pronto).
 */
export const situacaoDosPassos = (plano: PlanoMes): SituacaoDoPasso[] => {
  const prontos = [
    passoLancado(plano.passos.receitas),
    passoLancado(plano.passos.contasFixas),
    passoLancado(plano.passos.cofrinhos),
    plano.lazer.pessoas.every((pessoa) => pessoa.liberacao !== null),
  ];
  const andamento = prontos.indexOf(false);
  return prontos.map((pronto, indice) => ({
    passo: (indice + 1) as NumeroDoPasso,
    estado: pronto ? 'pronto' : indice === andamento ? 'andamento' : 'pendente',
  }));
};
