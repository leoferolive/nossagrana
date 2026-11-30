import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { categoriaService, metodoPagamentoService } from '@/services/core-financeiro.service';
import { useAuthSessionStore } from '@/stores/auth-session.store';
import { useCategoriaStore } from '@/stores/categoria.store';
import { useMetodoPagamentoStore } from '@/stores/metodo-pagamento.store';

import { useDadosDoPainel } from './use-dados-do-painel';

vi.mock('@/services/core-financeiro.service', () => ({
  lazyApiClient: { request: vi.fn() },
  transacaoService: { listar: vi.fn().mockResolvedValue({ transacoes: [] }) },
  categoriaService: { listar: vi.fn() },
  metodoPagamentoService: { listar: vi.fn() },
}));

beforeEach(() => {
  useCategoriaStore.setState({ categorias: [], carregando: false, erro: null });
  useMetodoPagamentoStore.setState({ metodos: [], carregando: false, erro: null });
  useAuthSessionStore.setState({ familiaIdAtiva: 'f1' });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('useDadosDoPainel > respostas de outra família', () => {
  it('categorias e formas de pagamento da família anterior não entram nas stores depois da troca', async () => {
    let resolverCategorias: (v: unknown) => void = () => {};
    let resolverMetodos: (v: unknown) => void = () => {};
    vi.mocked(categoriaService.listar).mockReturnValue(
      new Promise((r) => (resolverCategorias = r)) as never,
    );
    vi.mocked(metodoPagamentoService.listar).mockReturnValue(
      new Promise((r) => (resolverMetodos = r)) as never,
    );
    renderHook(() => useDadosDoPainel({ familiaId: 'f1', onSubmit: vi.fn() }));

    act(() => useAuthSessionStore.setState({ familiaIdAtiva: 'f2' }));
    await act(async () => {
      resolverCategorias({
        categorias: [{ id: 'c1', nome: 'De f1', tipo: 'despesa', ativo: true }],
      });
      resolverMetodos({
        metodosPagamento: [{ id: 'm1', nome: 'De f1', tipo: 'pix', ativo: true }],
      });
    });

    expect(useCategoriaStore.getState().categorias).toEqual([]);
    expect(useMetodoPagamentoStore.getState().metodos).toEqual([]);
  });
});
