import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import { planoMesService } from '@/services/plano-mes.service';
import { useAvisoStore } from '@/stores/aviso.store';
import { useTransacaoStore } from '@/stores/transacao.store';

import { useLazerDoPasso } from './use-lazer-do-passo';

vi.mock('@/services/plano-mes.service', () => ({
  planoMesService: { liberarLazer: vi.fn(), desfazerLazer: vi.fn(), definirDireito: vi.fn() },
}));

const montar = () => renderHook(() => useLazerDoPasso({ familiaId: 'f1', mes: '2026-11' }));

beforeEach(() => {
  vi.mocked(planoMesService.liberarLazer).mockResolvedValue([]);
  vi.mocked(planoMesService.desfazerLazer).mockResolvedValue(undefined);
  vi.mocked(planoMesService.definirDireito).mockResolvedValue({ usuarioId: 'u1', direito: '1.00' });
  useTransacaoStore.setState({ versao: 0 });
  useAvisoStore.setState({ aviso: null });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('useLazerDoPasso > liberar', () => {
  it('envia o mês, as pessoas e a família com uma chave, sinaliza a mudança e avisa', async () => {
    const { result } = montar();

    let ok = false;
    await act(async () => {
      ok = await result.current.liberar(['u1', 'u2'], 'Lazer liberado');
    });

    expect(ok).toBe(true);
    expect(planoMesService.liberarLazer).toHaveBeenCalledWith(
      '2026-11',
      ['u1', 'u2'],
      'f1',
      expect.any(String),
    );
    expect(useTransacaoStore.getState().versao).toBe(1);
    expect(useAvisoStore.getState().aviso?.mensagem).toBe('Lazer liberado');
  });

  it('dois toques seguidos enviam uma vez só', async () => {
    let terminar: () => void = () => undefined;
    vi.mocked(planoMesService.liberarLazer).mockReturnValue(
      new Promise((resolver) => {
        terminar = () => resolver([]);
      }),
    );
    const { result } = montar();

    let primeiro: Promise<boolean> = Promise.resolve(false);
    let segundo = true;
    await act(async () => {
      primeiro = result.current.liberar(['u1'], 'ok');
      segundo = await result.current.liberar(['u1'], 'ok');
      terminar();
      await primeiro;
    });

    expect(segundo).toBe(false);
    expect(planoMesService.liberarLazer).toHaveBeenCalledTimes(1);
  });

  it('cada envio leva uma chave de idempotência nova', async () => {
    const { result } = montar();
    await act(async () => {
      await result.current.liberar(['u1'], 'ok');
      await result.current.liberar(['u1'], 'ok');
    });
    const chaves = vi.mocked(planoMesService.liberarLazer).mock.calls.map((c) => c[3]);
    expect(new Set(chaves).size).toBe(2);
  });

  it('na falha guarda o erro, não sinaliza e libera o botão', async () => {
    vi.mocked(planoMesService.liberarLazer).mockRejectedValue(new ApiError(500, 'x'));
    const { result } = montar();

    let ok = true;
    await act(async () => {
      ok = await result.current.liberar(['u1'], 'ok');
    });

    expect(ok).toBe(false);
    expect(result.current.erro).toBe('Não foi possível concluir. Tente de novo.');
    expect(result.current.enviando).toBe(false);
    expect(useTransacaoStore.getState().versao).toBe(0);
  });
});

describe('useLazerDoPasso > desfazer e direito', () => {
  it('desfaz o lazer da pessoa no mês e sinaliza', async () => {
    const { result } = montar();
    await act(async () => {
      await result.current.desfazer('u1', 'Ana', 'Lazer desfeito');
    });
    expect(planoMesService.desfazerLazer).toHaveBeenCalledWith('u1', '2026-11', 'f1');
    expect(useTransacaoStore.getState().versao).toBe(1);
  });

  it('define o direito e sinaliza', async () => {
    const { result } = montar();
    await act(async () => {
      await result.current.definirDireito('u1', '150.00');
    });
    expect(planoMesService.definirDireito).toHaveBeenCalledWith('u1', '150.00', 'f1');
    expect(useTransacaoStore.getState().versao).toBe(1);
  });

  it('403 no direito diz que só o administrador edita', async () => {
    vi.mocked(planoMesService.definirDireito).mockRejectedValue(new ApiError(403, 'x'));
    const { result } = montar();
    await act(async () => {
      await result.current.definirDireito('u1', '150.00');
    });
    expect(result.current.erro).toBe('Só quem administra a família pode editar o direito.');
  });

  it('409 sem código (disputa de lock): mensagem genérica e o plano recarrega', async () => {
    vi.mocked(planoMesService.liberarLazer).mockRejectedValue(new ApiError(409, 'x'));
    const { result } = montar();
    await act(async () => {
      await result.current.liberar(['u1'], 'ok');
    });
    expect(result.current.erro).toBe('Não foi possível concluir. Tente de novo.');
    expect(useTransacaoStore.getState().versao).toBe(1);
  });

  it.each([
    ['MES_FECHADO_PARA_LAZER', /O mês virou: só o mês corrente libera o lazer/],
    ['CATEGORIA_LAZER_AUSENTE', /categoria de Lazer ativa/],
    ['LIBERACAO_DUPLICADA', /já tem lazer liberado/],
  ])('409 %s: mensagem própria e o plano recarrega', async (code, mensagem) => {
    vi.mocked(planoMesService.liberarLazer).mockRejectedValue(
      new ApiError(409, 'x', undefined, code),
    );
    const { result } = montar();
    await act(async () => {
      await result.current.liberar(['u1'], 'ok');
    });
    expect(result.current.erro).toMatch(mensagem);
    expect(useTransacaoStore.getState().versao).toBe(1);
  });

  it('409 de código desconhecido mantém a mensagem genérica', async () => {
    vi.mocked(planoMesService.liberarLazer).mockRejectedValue(
      new ApiError(409, 'x', undefined, 'NOVO_CODIGO'),
    );
    const { result } = montar();
    await act(async () => {
      await result.current.liberar(['u1'], 'ok');
    });
    expect(result.current.erro).toBe('Não foi possível concluir. Tente de novo.');
  });

  it('403 APENAS_ADMIN diz que só quem administra a família pode', async () => {
    vi.mocked(planoMesService.liberarLazer).mockRejectedValue(
      new ApiError(403, 'x', undefined, 'APENAS_ADMIN'),
    );
    const { result } = montar();
    await act(async () => {
      await result.current.liberar(['u1'], 'ok');
    });
    expect(result.current.erro).toMatch(/Só quem administra a família/);
  });

  it('403 FAMILIA_SEM_ACESSO no direito não diz "só quem administra": é falta de acesso à família', async () => {
    vi.mocked(planoMesService.definirDireito).mockRejectedValue(
      new ApiError(403, 'x', undefined, 'FAMILIA_SEM_ACESSO'),
    );
    const { result } = montar();
    await act(async () => {
      await result.current.definirDireito('u1', '150.00');
    });
    expect(result.current.erro).toBe('Você não tem acesso a esta família.');
  });

  it('desfazer: o 409 não cita a categoria de Lazer', async () => {
    vi.mocked(planoMesService.desfazerLazer).mockRejectedValue(
      new ApiError(409, 'x', undefined, 'MES_FECHADO_PARA_LAZER'),
    );
    const { result } = montar();
    await act(async () => {
      await result.current.desfazer('u1', 'Ana', 'ok');
    });
    expect(result.current.erro).not.toMatch(/categoria/i);
  });

  it('desfazer: o 404 diz que já tinha sido desfeito e recarrega o plano', async () => {
    vi.mocked(planoMesService.desfazerLazer).mockRejectedValue(
      new ApiError(404, 'x', undefined, 'LIBERACAO_NAO_ENCONTRADA'),
    );
    const { result } = montar();
    let feito = false;
    await act(async () => {
      feito = await result.current.desfazer('u1', 'Ana', 'ok');
    });
    expect(result.current.erro).toBe('O lazer de Ana já tinha sido desfeito.');
    expect(useTransacaoStore.getState().versao).toBe(1);
    expect(feito).toBe(true);
  });

  it('limparErro tira o erro', async () => {
    vi.mocked(planoMesService.desfazerLazer).mockRejectedValue(new Error('x'));
    const { result } = montar();
    await act(async () => {
      await result.current.desfazer('u1', 'Ana', 'ok');
    });
    act(() => result.current.limparErro());
    expect(result.current.erro).toBeNull();
  });
});
