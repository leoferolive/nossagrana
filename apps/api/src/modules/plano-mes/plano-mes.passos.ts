import type { PlanoMesItem, PlanoMesPasso } from '@nossagrana/types';

import { deCentavos, paraCentavos } from '../cofrinho/cofrinho.centavos.js';
import type { LancadoDoModelo, ModeloDoPlano } from './plano-mes.types.js';

export interface PassosDoPlano {
  receitas: PlanoMesPasso;
  contasFixas: PlanoMesPasso;
  cofrinhos: PlanoMesPasso;
  /** Subtotais em centavos, para a sobra. */
  subtotaisCentavos: { receitas: number; contasFixas: number; cofrinhos: number };
}

function itemDe(modelo: ModeloDoPlano, lancado: LancadoDoModelo | undefined): PlanoMesItem {
  return {
    templateId: modelo.id,
    nome: modelo.nome,
    valorPadrao: modelo.valorPadrao,
    lancado: lancado !== undefined,
    valorLancado: lancado?.valor ?? null,
  };
}

/** Valor que entra no subtotal: o lançado, ou o padrão do que ainda falta (0 sem padrão). */
function valorDoSubtotal(item: PlanoMesItem): number {
  const valor = item.valorLancado ?? item.valorPadrao;
  return valor === null ? 0 : paraCentavos(valor);
}

function passoDe(itens: PlanoMesItem[]): { passo: PlanoMesPasso; centavos: number } {
  const centavos = itens.reduce((soma, item) => soma + valorDoSubtotal(item), 0);
  const lancados = itens.filter((item) => item.lancado).length;
  const passo = { itens, quantidade: itens.length, lancados, subtotal: deCentavos(centavos) };
  return { passo, centavos };
}

/**
 * Passo 1: modelos de receita. Passo 2: modelos de despesa sem cofrinho.
 * Passo 3: modelos com cofrinho. "Lançado" = há lançamento do modelo no mês.
 */
export function montarPassos(modelos: ModeloDoPlano[], lancados: LancadoDoModelo[]): PassosDoPlano {
  const lancadoPorModelo = new Map(lancados.map((l) => [l.templateId, l]));
  const itensDe = (filtro: (m: ModeloDoPlano) => boolean) =>
    modelos.filter(filtro).map((m) => itemDe(m, lancadoPorModelo.get(m.id)));
  const receitas = passoDe(itensDe((m) => m.tipo === 'receita'));
  const contasFixas = passoDe(itensDe((m) => m.tipo === 'despesa' && m.cofrinhoId === null));
  const cofrinhos = passoDe(itensDe((m) => m.tipo === 'despesa' && m.cofrinhoId !== null));
  return {
    receitas: receitas.passo,
    contasFixas: contasFixas.passo,
    cofrinhos: cofrinhos.passo,
    subtotaisCentavos: {
      receitas: receitas.centavos,
      contasFixas: contasFixas.centavos,
      cofrinhos: cofrinhos.centavos,
    },
  };
}
