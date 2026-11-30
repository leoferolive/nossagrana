import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./auth.service', () => ({ familiaService: { listarMinhas: vi.fn() } }));
vi.mock('./core-financeiro.service', () => ({
  categoriaService: { listar: vi.fn() },
  metodoPagamentoService: { listar: vi.fn() },
}));

import { familiaService } from './auth.service';
import { categoriaService, metodoPagamentoService } from './core-financeiro.service';
import {
  listarCategoriasDaFamilia,
  listarMetodosDaFamilia,
  listarMinhasFamilias,
  esquecerBuscasDosCadastros,
} from './cadastros-da-familia';

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  vi.useRealTimers();
  esquecerBuscasDosCadastros();
});

describe('cadastros da família com busca única', () => {
  it('pedidos simultâneos da mesma família viram uma requisição', async () => {
    vi.mocked(categoriaService.listar).mockResolvedValue({ categorias: [] });
    const [a, b] = await Promise.all([
      listarCategoriasDaFamilia('f1'),
      listarCategoriasDaFamilia('f1'),
    ]);
    expect(categoriaService.listar).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
  });

  it('famílias diferentes não compartilham a busca', async () => {
    vi.mocked(metodoPagamentoService.listar).mockResolvedValue({ metodosPagamento: [] });
    await Promise.all([listarMetodosDaFamilia('f1'), listarMetodosDaFamilia('f2')]);
    expect(metodoPagamentoService.listar).toHaveBeenCalledTimes(2);
  });

  it('depois de terminar, o pedido seguinte vai de novo à API', async () => {
    vi.mocked(familiaService.listarMinhas).mockResolvedValue({ familias: [] });
    await listarMinhasFamilias();
    await listarMinhasFamilias();
    expect(familiaService.listarMinhas).toHaveBeenCalledTimes(2);
  });

  it('a falha chega a todos e não fica guardada', async () => {
    vi.mocked(categoriaService.listar).mockRejectedValueOnce(new Error('rede'));
    const pedidos = Promise.allSettled([
      listarCategoriasDaFamilia('f1'),
      listarCategoriasDaFamilia('f1'),
    ]);
    expect((await pedidos).map((r) => r.status)).toEqual(['rejected', 'rejected']);
    vi.mocked(categoriaService.listar).mockResolvedValue({ categorias: [] });
    await expect(listarCategoriasDaFamilia('f1')).resolves.toEqual({ categorias: [] });
  });

  it('esquecer as buscas em voo faz o pedido seguinte ir à API (troca de família)', async () => {
    vi.mocked(categoriaService.listar).mockReturnValue(new Promise(() => {}) as never);
    void listarCategoriasDaFamilia('f1');
    esquecerBuscasDosCadastros();
    vi.mocked(categoriaService.listar).mockResolvedValue({ categorias: [] });
    await listarCategoriasDaFamilia('f1');
    expect(categoriaService.listar).toHaveBeenCalledTimes(2);
  });
});

describe('cadastros da família com tempo limite', () => {
  it('busca pendurada rejeita após 15 s e a próxima chamada vai de novo à API', async () => {
    vi.useFakeTimers();
    vi.mocked(categoriaService.listar).mockReturnValueOnce(new Promise(() => undefined));
    const primeira = listarCategoriasDaFamilia('f1');
    const rejeitou = expect(primeira).rejects.toThrow(/15 s/);

    await vi.advanceTimersByTimeAsync(15_000);
    await rejeitou;

    vi.mocked(categoriaService.listar).mockResolvedValueOnce({ categorias: [] });
    await expect(listarCategoriasDaFamilia('f1')).resolves.toEqual({ categorias: [] });
    expect(categoriaService.listar).toHaveBeenCalledTimes(2);
  });

  it('quem pede durante a espera compartilha a mesma busca e o mesmo limite', async () => {
    vi.useFakeTimers();
    vi.mocked(familiaService.listarMinhas).mockReturnValue(new Promise(() => undefined));
    const a = listarMinhasFamilias();
    const b = listarMinhasFamilias();
    const rejeitaram = Promise.allSettled([a, b]);

    await vi.advanceTimersByTimeAsync(15_000);

    expect((await rejeitaram).map((r) => r.status)).toEqual(['rejected', 'rejected']);
    expect(familiaService.listarMinhas).toHaveBeenCalledTimes(1);
  });

  it('busca que responde antes do limite não rejeita nem deixa timer pendente', async () => {
    vi.useFakeTimers();
    vi.mocked(metodoPagamentoService.listar).mockResolvedValue({ metodosPagamento: [] });
    await listarMetodosDaFamilia('f1');
    expect(vi.getTimerCount()).toBe(0);
  });
});
