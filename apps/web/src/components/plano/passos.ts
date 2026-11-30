import type { PlanoMes, PlanoMesPasso } from '@nossagrana/types';

import { CHAVE_DO_LAZER, type ChaveDoPasso } from '../../routes/caminhos';

export interface DadosDoPasso {
  chave: ChaveDoPasso;
  numero: 1 | 2 | 3;
  titulo: string;
  /** Texto do botão do plano ("nas contas fixas": a contração muda por passo). */
  continuar: string;
  /** O que falta lançar, no singular e no plural ("conta fixa", "contas fixas"). */
  pendente: readonly [string, string];
  /** "lançada"/"lançadas" concordam com o gênero do passo. */
  lancado: readonly [string, string];
  /** "conta preenchida" no rodapé do passo. */
  preenchido: readonly [string, string];
  /** "conta lançada" no aviso depois de lançar. */
  avisoLancado: readonly [string, string];
  /** Chave do passo na resposta do plano. */
  noPlano: keyof PlanoMes['passos'];
}

export const PASSOS_POR_CHAVE: Record<ChaveDoPasso, DadosDoPasso> = {
  receitas: {
    chave: 'receitas',
    numero: 1,
    titulo: 'Receitas',
    continuar: 'Continuar nas receitas',
    pendente: ['receita', 'receitas'],
    lancado: ['lançada', 'lançadas'],
    preenchido: ['receita preenchida', 'receitas preenchidas'],
    avisoLancado: ['receita lançada', 'receitas lançadas'],
    noPlano: 'receitas',
  },
  'contas-fixas': {
    chave: 'contas-fixas',
    numero: 2,
    titulo: 'Contas fixas',
    continuar: 'Continuar nas contas fixas',
    pendente: ['conta fixa', 'contas fixas'],
    lancado: ['lançada', 'lançadas'],
    preenchido: ['conta preenchida', 'contas preenchidas'],
    avisoLancado: ['conta lançada', 'contas lançadas'],
    noPlano: 'contasFixas',
  },
  cofrinhos: {
    chave: 'cofrinhos',
    numero: 3,
    titulo: 'Cofrinhos',
    continuar: 'Continuar nos cofrinhos',
    pendente: ['aporte de cofrinho', 'aportes de cofrinho'],
    lancado: ['lançado', 'lançados'],
    preenchido: ['aporte preenchido', 'aportes preenchidos'],
    avisoLancado: ['aporte lançado', 'aportes lançados'],
    noPlano: 'cofrinhos',
  },
};

/** Os passos 1 a 3 na ordem do plano. */
export const PASSOS_DO_PLANO: readonly DadosDoPasso[] = Object.values(PASSOS_POR_CHAVE);

export const passoDoPlano = (plano: PlanoMes, dados: DadosDoPasso): PlanoMesPasso =>
  plano.passos[dados.noPlano];

/** Singular para 1 e plural para o resto ("1 conta", "0 contas"). */
export const porQuantidade = (
  quantidade: number,
  [singular, varios]: readonly [string, string],
): string => (quantidade === 1 ? singular : varios);

/** Chave de um passo de lista (1 a 3); o lazer tem tela própria (`ehPassoDoLazer`) e lixo não é passo. */
export const ehChaveDoPasso = (chave: string | undefined): chave is ChaveDoPasso =>
  chave !== undefined && Object.hasOwn(PASSOS_POR_CHAVE, chave);

/** O endereço é o do passo 4, Lazer de cada um. */
export const ehPassoDoLazer = (chave: string | undefined): boolean => chave === CHAVE_DO_LAZER;
