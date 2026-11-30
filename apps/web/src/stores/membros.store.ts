import type { FamiliaListMembersResponse } from '@nossagrana/types';
import { create } from 'zustand';

import { familiaService } from '@/services/auth.service';

export type MembroDaFamilia = FamiliaListMembersResponse['membros'][number];

interface MembrosStore {
  /** Família a que `membros` pertence; `null` antes da primeira busca e depois de `reset`. */
  familiaId: string | null;
  membros: MembroDaFamilia[];
  carregando: boolean;
  erro: string | null;
  /** Busca uma vez por família: não repete se já carregou ou está carregando; falha não fica guardada. */
  buscar: (familiaId: string) => Promise<void>;
  reset: () => void;
  /**
   * Descarta a lista (e qualquer busca em voo) depois de a família ganhar ou perder membro: quem
   * lê a seguir busca de novo. Quem já está na tela só vê a mudança ao voltar a montar.
   */
  invalidar: () => void;
}

const VAZIO = { familiaId: null, membros: [], carregando: false, erro: null };

/**
 * Os membros da família ativa (nome e papel), lidos pelo passo 4, pelo "Lazer de quem" do Lançar
 * e pelo Extrato. Zerada em `limparDadosDaFamilia`; uma resposta que chega depois da troca de
 * família é descartada.
 */
export const useMembrosStore = create<MembrosStore>((set, get) => ({
  ...VAZIO,

  async buscar(familiaId) {
    const atual = get();
    const jaTem = atual.familiaId === familiaId && (atual.carregando || atual.erro === null);
    if (jaTem) return;
    set({ familiaId, membros: [], carregando: true, erro: null });
    try {
      const { membros } = await familiaService.listarMembros(familiaId);
      if (get().familiaId === familiaId) set({ membros, carregando: false });
    } catch {
      if (get().familiaId !== familiaId) return;
      set({ carregando: false, erro: 'Não foi possível carregar os membros da família.' });
    }
  },

  reset: () => set(VAZIO),
  invalidar: () => set(VAZIO),
}));
