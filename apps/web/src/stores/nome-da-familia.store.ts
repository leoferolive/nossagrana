import { create } from 'zustand';

import { listarMinhasFamilias } from '../services/cadastros-da-familia';
import { aindaEhAFamiliaAtiva } from '../utils/familia-ativa';

interface NomeDaFamiliaStore {
  /** Família a que `nome` pertence; `null` antes da primeira busca e depois de `reset`. */
  familiaId: string | null;
  /** Nome da família ativa; `null` até a resposta chegar ou se ela não estiver na lista. */
  nome: string | null;
  /**
   * Busca o nome em `/familias/minhas` (a sessão só guarda o id). Revalida a cada chamada, mas
   * mantém o nome na tela enquanto isso e depois de uma falha. Falha nunca derruba a tela.
   */
  buscar(familiaId: string): Promise<void>;
  reset(): void;
}

/**
 * O nome da família ativa, para o topo do Início. Zerada em `limparDadosDaFamilia`; a resposta
 * de uma família que deixou de ser a ativa durante o pedido é descartada.
 */
export const useNomeDaFamiliaStore = create<NomeDaFamiliaStore>((set, get) => ({
  familiaId: null,
  nome: null,

  async buscar(familiaId) {
    if (get().familiaId !== familiaId) set({ familiaId, nome: null });
    try {
      const { familias } = await listarMinhasFamilias();
      if (!aindaEhAFamiliaAtiva(familiaId)) return;
      set({ nome: familias.find((f) => f.id === familiaId)?.nome ?? null });
    } catch {
      // Sem o nome, o topo mostra só o avatar genérico.
    }
  },

  reset: () => set({ familiaId: null, nome: null }),
}));
