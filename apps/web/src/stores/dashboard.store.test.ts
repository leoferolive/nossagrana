import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockService = vi.hoisted(() => ({
  getDashboardResumo: vi.fn(),
  getDashboardOrcamento: vi.fn(),
}));

vi.mock('../services/core-financeiro.service', () => ({
  coreFinanceiroService: mockService,
}));

import { useAuthSessionStore } from './auth-session.store';
import { useDashboardStore } from './dashboard.store';

const resumo = (mesReferencia = '2026-11') => ({
  mesReferencia,
  totalReceitas: '5000.00',
  totalDespesas: '3000.00',
  saldo: '2000.00',
  mesAnterior: null,
});

const adiada = <T>() => {
  let resolver: (valor: T) => void = () => {};
  const promessa = new Promise<T>((resolve) => (resolver = resolve));
  return { promessa, resolver };
};

const estado = () => useDashboardStore.getState();

describe('useDashboardStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado().reset();
    useAuthSessionStore.setState({ familiaIdAtiva: 'f1' });
  });

  afterEach(() => {
    useAuthSessionStore.setState({ familiaIdAtiva: null });
  });

  it('começa vazio', () => {
    expect(estado()).toMatchObject({
      chave: null,
      resumo: null,
      orcamento: null,
      erroResumo: null,
      erroOrcamento: null,
    });
  });

  it('fetchAll guarda o resumo e os limites do mês pedido', async () => {
    mockService.getDashboardResumo.mockResolvedValue(resumo());
    mockService.getDashboardOrcamento.mockResolvedValue([]);

    await estado().fetchAll('f1', '2026-11');

    expect(mockService.getDashboardResumo).toHaveBeenCalledWith('f1', '2026-11');
    expect(mockService.getDashboardOrcamento).toHaveBeenCalledWith('f1', '2026-11');
    expect(estado()).toMatchObject({ chave: 'f1|2026-11', resumo: resumo(), orcamento: [] });
  });

  it('cada bloco falha por conta própria', async () => {
    mockService.getDashboardResumo.mockRejectedValue(new Error('rede'));
    mockService.getDashboardOrcamento.mockResolvedValue([]);

    await estado().fetchAll('f1', '2026-11');

    expect(estado().erroResumo).toBeTruthy();
    expect(estado().erroOrcamento).toBeNull();
    expect(estado().orcamento).toEqual([]);
  });

  it('o erro some quando a carga seguinte dá certo', async () => {
    mockService.getDashboardResumo.mockRejectedValueOnce(new Error('rede'));
    mockService.getDashboardOrcamento.mockResolvedValue([]);
    await estado().fetchAll('f1', '2026-11');
    mockService.getDashboardResumo.mockResolvedValue(resumo());

    await estado().fetchAll('f1', '2026-11');

    expect(estado().erroResumo).toBeNull();
    expect(estado().resumo).toEqual(resumo());
  });

  it('recarregar o mesmo mês mantém os dados na tela até a resposta chegar', async () => {
    mockService.getDashboardResumo.mockResolvedValue(resumo());
    mockService.getDashboardOrcamento.mockResolvedValue([]);
    await estado().fetchAll('f1', '2026-11');
    const segunda = adiada<ReturnType<typeof resumo>>();
    mockService.getDashboardResumo.mockReturnValue(segunda.promessa);

    const carga = estado().fetchAll('f1', '2026-11');

    expect(estado().resumo).toEqual(resumo());
    segunda.resolver({ ...resumo(), saldo: '1500.00' });
    await carga;
    expect(estado().resumo?.saldo).toBe('1500.00');
  });

  it('trocar de mês zera o que era do mês anterior', async () => {
    mockService.getDashboardResumo.mockResolvedValue(resumo());
    mockService.getDashboardOrcamento.mockResolvedValue([]);
    await estado().fetchAll('f1', '2026-11');
    mockService.getDashboardResumo.mockReturnValue(new Promise(() => {}));
    mockService.getDashboardOrcamento.mockReturnValue(new Promise(() => {}));

    void estado().fetchAll('f1', '2026-10');

    expect(estado()).toMatchObject({ chave: 'f1|2026-10', resumo: null, orcamento: null });
  });

  it('sem mês, repete o último mês pedido (o aviso do WebSocket não sabe qual é)', async () => {
    mockService.getDashboardResumo.mockResolvedValue(resumo('2026-10'));
    mockService.getDashboardOrcamento.mockResolvedValue([]);
    await estado().fetchAll('f1', '2026-10');

    await estado().fetchAll('f1');

    expect(mockService.getDashboardResumo).toHaveBeenLastCalledWith('f1', '2026-10');
    expect(estado().chave).toBe('f1|2026-10');
  });

  it('descarta a resposta de uma carga que já foi superada por outra', async () => {
    const velha = adiada<ReturnType<typeof resumo>>();
    mockService.getDashboardResumo.mockReturnValueOnce(velha.promessa);
    mockService.getDashboardOrcamento.mockResolvedValue([]);
    const primeira = estado().fetchAll('f1', '2026-10');
    mockService.getDashboardResumo.mockResolvedValue(resumo('2026-11'));
    await estado().fetchAll('f1', '2026-11');

    velha.resolver(resumo('2026-10'));
    await primeira;

    expect(estado().resumo?.mesReferencia).toBe('2026-11');
  });

  it('descarta a resposta que chega depois da troca de família', async () => {
    const lenta = adiada<ReturnType<typeof resumo>>();
    mockService.getDashboardResumo.mockReturnValue(lenta.promessa);
    mockService.getDashboardOrcamento.mockResolvedValue([]);
    const carga = estado().fetchAll('f1', '2026-11');

    useAuthSessionStore.setState({ familiaIdAtiva: 'f2' });
    lenta.resolver(resumo());
    await carga;

    expect(estado().resumo).toBeNull();
    expect(estado().orcamento).toBeNull();
  });

  it('reset descarta o que ainda está em voo', async () => {
    const lenta = adiada<ReturnType<typeof resumo>>();
    mockService.getDashboardResumo.mockReturnValue(lenta.promessa);
    mockService.getDashboardOrcamento.mockResolvedValue([]);
    const carga = estado().fetchAll('f1', '2026-11');

    estado().reset();
    lenta.resolver(resumo());
    await carga;

    expect(estado()).toMatchObject({ chave: null, resumo: null, orcamento: null });
  });
});
