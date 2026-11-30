import { create } from 'zustand';

import type { DashboardOrcamentoResponse, DashboardResumoResponse } from '@nossagrana/types';

import { coreFinanceiroService } from '../services/core-financeiro.service';
import { aindaEhAFamiliaAtiva } from '../utils/familia-ativa';

interface DadosDoDashboard {
  /** `familiaId|mês` a que `resumo` e `orcamento` pertencem; `null` antes da primeira carga. */
  chave: string | null;
  mes: string | null;
  resumo: DashboardResumoResponse | null;
  orcamento: DashboardOrcamentoResponse | null;
  erroResumo: string | null;
  erroOrcamento: string | null;
}

interface DashboardStore extends DadosDoDashboard {
  /**
   * Carrega o resumo e os limites do mês, cada um falhando por conta própria. Sem `mesReferencia`,
   * repete o último mês pedido (o aviso do WebSocket não sabe qual mês a tela mostra). Recarregar
   * o mesmo mês mantém os dados na tela; mudar de mês ou de família os zera.
   */
  fetchAll(familiaId: string, mesReferencia?: string): Promise<void>;
  reset(): void;
}

const VAZIO: DadosDoDashboard = {
  chave: null,
  mes: null,
  resumo: null,
  orcamento: null,
  erroResumo: null,
  erroOrcamento: null,
};

// Cada carga leva um número: a resposta de uma carga superada (outro mês, ou `reset`) é descartada.
let geracao = 0;

/**
 * Resumo do mês e limites por categoria do Início. A família ativa pode mudar com um pedido em
 * voo: a resposta só é gravada se a família ainda for a mesma (a store é global e zerada por
 * `limparDadosDaFamilia`).
 */
export const useDashboardStore = create<DashboardStore>((set, get) => ({
  ...VAZIO,

  async fetchAll(familiaId, mesReferencia) {
    const mes = mesReferencia ?? get().mes ?? undefined;
    const chave = `${familiaId}|${mes ?? ''}`;
    if (get().chave === chave) set({ erroResumo: null, erroOrcamento: null });
    else set({ ...VAZIO, chave, mes: mes ?? null });
    const minha = ++geracao;
    const vale = () => geracao === minha && aindaEhAFamiliaAtiva(familiaId);
    await Promise.all([
      coreFinanceiroService.getDashboardResumo(familiaId, mes).then(
        (resumo) => vale() && set({ resumo, erroResumo: null }),
        () => vale() && set({ erroResumo: 'Não foi possível carregar o saldo' }),
      ),
      coreFinanceiroService.getDashboardOrcamento(familiaId, mes).then(
        (orcamento) => vale() && set({ orcamento, erroOrcamento: null }),
        () => vale() && set({ erroOrcamento: 'Não foi possível carregar os limites' }),
      ),
    ]);
  },

  reset() {
    geracao += 1;
    set(VAZIO);
  },
}));
