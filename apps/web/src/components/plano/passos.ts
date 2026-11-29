import type { PlanoMes, PlanoMesPasso } from '@nossagrana/types';

import type { ChaveDoPasso } from '../../routes/caminhos';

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
  /** Chave do passo na resposta do plano. */
  noPlano: keyof PlanoMes['passos'];
}

export const PASSOS_DO_PLANO: readonly DadosDoPasso[] = [
  {
    chave: 'receitas',
    numero: 1,
    titulo: 'Receitas',
    continuar: 'Continuar nas receitas',
    pendente: ['receita', 'receitas'],
    lancado: ['lançada', 'lançadas'],
    noPlano: 'receitas',
  },
  {
    chave: 'contas-fixas',
    numero: 2,
    titulo: 'Contas fixas',
    continuar: 'Continuar nas contas fixas',
    pendente: ['conta fixa', 'contas fixas'],
    lancado: ['lançada', 'lançadas'],
    noPlano: 'contasFixas',
  },
  {
    chave: 'cofrinhos',
    numero: 3,
    titulo: 'Cofrinhos',
    continuar: 'Continuar nos cofrinhos',
    pendente: ['aporte de cofrinho', 'aportes de cofrinho'],
    lancado: ['lançado', 'lançados'],
    noPlano: 'cofrinhos',
  },
];

export const passoDoPlano = (plano: PlanoMes, dados: DadosDoPasso): PlanoMesPasso =>
  plano.passos[dados.noPlano];
