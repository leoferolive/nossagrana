import type { PlanoMes } from '@nossagrana/types';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { planoMesService } from '@/services/plano-mes.service';
import { useTransacaoStore } from '@/stores/transacao.store';

import { usePlanoMes } from './use-plano-mes';

vi.mock('@/services/plano-mes.service', () => ({ planoMesService: { obter: vi.fn() } }));

const plano = (mes: string): PlanoMes => ({ mes, sobra: '0.00' }) as PlanoMes;

const adiavel = () => {
  let resolver: (p: PlanoMes) => void = () => undefined;
  const promessa = new Promise<PlanoMes>((resolve) => {
    resolver = resolve;
  });
  return { promessa, resolver };
};

describe('usePlanoMes', () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.resetAllMocks();
    useTransacaoStore.setState({ versao: 0 });
  });

  it('carrega o plano do mês e da família', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(plano('2026-11'));
    const { result } = renderHook(() => usePlanoMes('fam-1', '2026-11'));
    expect(result.current.carregando).toBe(true);
    await waitFor(() => expect(result.current.carregando).toBe(false));
    expect(planoMesService.obter).toHaveBeenCalledWith('2026-11', 'fam-1');
    expect(result.current.plano?.mes).toBe('2026-11');
    expect(result.current.erro).toBeNull();
  });

  it('recarrega quando a versão da store de transações muda', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(plano('2026-11'));
    const { result } = renderHook(() => usePlanoMes('fam-1', '2026-11'));
    await waitFor(() => expect(result.current.carregando).toBe(false));
    act(() => useTransacaoStore.getState().sinalizarMudanca());
    await waitFor(() => expect(planoMesService.obter).toHaveBeenCalledTimes(2));
  });

  it('descarta a resposta de um mês anterior que chega depois', async () => {
    const outubro = adiavel();
    vi.mocked(planoMesService.obter).mockImplementation((mes) =>
      mes === '2026-10' ? outubro.promessa : Promise.resolve(plano(mes)),
    );
    const { result, rerender } = renderHook(({ mes }) => usePlanoMes('fam-1', mes), {
      initialProps: { mes: '2026-10' },
    });
    rerender({ mes: '2026-11' });
    await waitFor(() => expect(result.current.plano?.mes).toBe('2026-11'));
    await act(async () => outubro.resolver(plano('2026-10')));
    expect(result.current.plano?.mes).toBe('2026-11');
  });

  it('expõe o erro e permite tentar de novo', async () => {
    vi.mocked(planoMesService.obter).mockRejectedValueOnce(new Error('x'));
    const { result } = renderHook(() => usePlanoMes('fam-1', '2026-11'));
    await waitFor(() => expect(result.current.erro).not.toBeNull());
    expect(result.current.plano).toBeNull();
    vi.mocked(planoMesService.obter).mockResolvedValue(plano('2026-11'));
    act(() => result.current.recarregar());
    await waitFor(() => expect(result.current.plano?.mes).toBe('2026-11'));
    expect(result.current.erro).toBeNull();
  });

  it('ao trocar de mês, não mostra o plano do mês anterior enquanto carrega', async () => {
    const novembro = adiavel();
    vi.mocked(planoMesService.obter).mockImplementation((mes) =>
      mes === '2026-11' ? novembro.promessa : Promise.resolve(plano(mes)),
    );
    const { result, rerender } = renderHook(({ mes }) => usePlanoMes('fam-1', mes), {
      initialProps: { mes: '2026-10' },
    });
    await waitFor(() => expect(result.current.plano?.mes).toBe('2026-10'));
    rerender({ mes: '2026-11' });
    expect(result.current.plano).toBeNull();
    expect(result.current.carregando).toBe(true);
  });
});
