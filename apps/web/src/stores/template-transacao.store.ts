import type { TemplateTransacaoListItem } from '@nossagrana/types';
import { create } from 'zustand';

import { templateTransacaoService } from '../services/template-transacao.service';

interface TemplateTransacaoStore {
  templates: TemplateTransacaoListItem[];
  carregando: boolean;
  erro: string | null;

  fetchTemplates: (familiaId: string) => Promise<void>;
}

/**
 * Os modelos de lançamento da família, lidos pelo gerenciador de modelos. O lançamento em lote
 * dos passos do plano não passa por aqui: vive em `useLancarDoPasso`.
 */
export const useTemplateTransacaoStore = create<TemplateTransacaoStore>((set) => ({
  templates: [],
  carregando: false,
  erro: null,

  async fetchTemplates(familiaId: string) {
    set({ carregando: true, erro: null });
    try {
      const data = await templateTransacaoService.listar(familiaId);
      set({ templates: data.templates, carregando: false });
    } catch {
      set({ erro: 'Erro ao carregar templates', carregando: false });
    }
  },
}));
