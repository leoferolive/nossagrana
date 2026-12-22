import type { FamiliaListMembersResponse } from '@nossagrana/types';
import { create } from 'zustand';

import { familiaService } from '@/services/auth.service';

export type MembroDaFamilia = FamiliaListMembersResponse['membros'][number];

interface MembrosStore {
  /** Família a que `membros` pertence; `null` antes da primeira busca e depois de `reset`. */
  familiaId: string | null;
  membros: MembroDaFamilia[];
  /** A primeira carga da família está em andamento (a revalidação não liga isto). */
  carregando: boolean;
  /** `membros` já tem a resposta da API para `familiaId`. */
  carregado: boolean;
  erro: string | null;
  /**
   * Revalida a cada chamada (cada tela que monta): com a lista da mesma família já carregada, ela
   * segue na tela e é trocada pela resposta nova; uma falha na revalidação mantém a lista, sem
   * erro. Só não busca de novo se já há uma busca em voo para a família.
   */
  buscar: (familiaId: string) => Promise<void>;
  reset: () => void;
  /**
   * Descarta a lista (e qualquer busca em voo) depois de a família ganhar ou perder membro: quem
   * lê a seguir busca de novo. Quem já está na tela só vê a mudança ao voltar a montar.
   */
  invalidar: () => void;
}

const VAZIO = { familiaId: null, membros: [], carregando: false, carregado: false, erro: null };

// Cada busca leva um número; `reset` e uma busca nova de outra família invalidam as anteriores,
// cujas respostas, se chegarem depois, são descartadas.
let geracao = 0;
let emVoo: string | null = null;

/**
 * Os membros da família ativa (nome e papel), lidos pelo passo 4, pelo "Lazer de quem" do Lançar
 * e pelo Extrato. Zerada em `limparDadosDaFamilia`; uma resposta que chega depois da troca de
 * família é descartada.
 */
export const useMembrosStore = create<MembrosStore>((set, get) => ({
  ...VAZIO,

  async buscar(familiaId) {
    const atual = get();
    const mesma = atual.familiaId === familiaId;
    if (mesma && emVoo === familiaId) return;
    if (!(mesma && atual.carregado)) {
      set({ familiaId, membros: [], carregado: false, carregando: true, erro: null });
    }
    const minha = ++geracao;
    emVoo = familiaId;
    try {
      const { membros } = await familiaService.listarMembros(familiaId);
      if (geracao !== minha) return;
      emVoo = null;
      set({ membros, carregado: true, carregando: false, erro: null });
    } catch {
      if (geracao !== minha) return;
      emVoo = null;
      if (get().carregado) return;
      set({ carregando: false, erro: 'Não foi possível carregar os membros da família.' });
    }
  },

  reset() {
    geracao += 1;
    emVoo = null;
    set(VAZIO);
  },
  invalidar() {
    geracao += 1;
    emVoo = null;
    set(VAZIO);
  },
}));
