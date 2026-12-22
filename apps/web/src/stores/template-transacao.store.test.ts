import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockService = vi.hoisted(() => ({
  templateTransacaoService: { listar: vi.fn() },
}));

vi.mock('../services/template-transacao.service', () => mockService);

import { useTemplateTransacaoStore } from './template-transacao.store';

describe('useTemplateTransacaoStore.fetchTemplates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useTemplateTransacaoStore.setState({ templates: [], carregando: false, erro: null });
  });

  it('guarda os modelos da família', async () => {
    mockService.templateTransacaoService.listar.mockResolvedValue({
      templates: [{ id: 't1', nome: 'Aluguel' }],
    });
    await useTemplateTransacaoStore.getState().fetchTemplates('fam-1');
    expect(mockService.templateTransacaoService.listar).toHaveBeenCalledWith('fam-1');
    expect(useTemplateTransacaoStore.getState().templates).toHaveLength(1);
    expect(useTemplateTransacaoStore.getState().carregando).toBe(false);
  });

  it('na falha, guarda o erro e para de carregar', async () => {
    mockService.templateTransacaoService.listar.mockRejectedValue(new Error('rede'));
    await useTemplateTransacaoStore.getState().fetchTemplates('fam-1');
    expect(useTemplateTransacaoStore.getState().erro).toBe('Erro ao carregar templates');
    expect(useTemplateTransacaoStore.getState().carregando).toBe(false);
  });
});
