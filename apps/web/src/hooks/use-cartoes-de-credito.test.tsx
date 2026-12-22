import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { metodoPagamentoService } from '@/services/core-financeiro.service';
import { useAuthSessionStore } from '@/stores/auth-session.store';
import { useMetodoPagamentoStore } from '@/stores/metodo-pagamento.store';

import { useCartoesDeCredito } from './use-cartoes-de-credito';

vi.mock('@/services/core-financeiro.service', () => ({
  lazyApiClient: { request: vi.fn() },
  metodoPagamentoService: { listar: vi.fn() },
}));

const cartao = (id: string, nome: string) => ({
  id,
  familiaId: 'f',
  nome,
  tipo: 'credito' as const,
  dataFechamento: 25,
  dataVencimento: 5,
  usuarioDonoId: 'u1',
  ativo: true,
  criadoEm: '2026-01-01',
});

beforeEach(() => {
  useMetodoPagamentoStore.setState({ metodos: [], carregando: false, erro: null });
  useAuthSessionStore.setState({ familiaIdAtiva: 'f1' });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('useCartoesDeCredito', () => {
  it('carrega os cartões ativos de crédito da família', async () => {
    vi.mocked(metodoPagamentoService.listar).mockResolvedValue({
      metodosPagamento: [cartao('c1', 'Nubank'), { ...cartao('c2', 'Pix'), tipo: 'pix' as const }],
    });
    const { result } = renderHook(() => useCartoesDeCredito('f1'));
    await waitFor(() => expect(result.current).toHaveLength(1));
    expect(result.current[0]).toMatchObject({ nome: 'Nubank', dataFechamento: 25 });
  });

  it('revalida ao montar mesmo com a store cheia, sem esvaziar a lista enquanto isso', async () => {
    useMetodoPagamentoStore.setState({ metodos: [cartao('c1', 'Nubank')] });
    vi.mocked(metodoPagamentoService.listar).mockReturnValue(new Promise(() => {}) as never);

    const { result } = renderHook(() => useCartoesDeCredito('f1'));

    expect(metodoPagamentoService.listar).toHaveBeenCalledWith('f1');
    expect(result.current).toHaveLength(1);
  });

  it('a resposta da família anterior, que chega depois da troca, não entra na store', async () => {
    let resolver: (v: { metodosPagamento: ReturnType<typeof cartao>[] }) => void = () => {};
    vi.mocked(metodoPagamentoService.listar).mockReturnValue(
      new Promise((r) => (resolver = r)) as never,
    );
    renderHook(() => useCartoesDeCredito('f1'));

    act(() => useAuthSessionStore.setState({ familiaIdAtiva: 'f2' }));
    await act(async () => resolver({ metodosPagamento: [cartao('c1', 'Cartão de f1')] }));

    expect(useMetodoPagamentoStore.getState().metodos).toEqual([]);
  });
});
