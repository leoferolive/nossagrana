import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockFamilias = vi.hoisted(() => ({ listarMinhas: vi.fn() }));

vi.mock('../services/auth.service', () => ({ familiaService: mockFamilias }));

import { useAuthSessionStore } from './auth-session.store';
import { useNomeDaFamiliaStore } from './nome-da-familia.store';

const minhas = (...familias: { id: string; nome: string }[]) => ({
  familias: familias.map((f) => ({ ...f, role: 'admin' as const, dataEntrada: '2026-01-01' })),
});

const estado = () => useNomeDaFamiliaStore.getState();

describe('useNomeDaFamiliaStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado().reset();
    useAuthSessionStore.setState({ familiaIdAtiva: 'f1' });
  });

  afterEach(() => {
    useAuthSessionStore.setState({ familiaIdAtiva: null });
  });

  it('guarda o nome da família ativa, achada pelo id na lista de /familias/minhas', async () => {
    mockFamilias.listarMinhas.mockResolvedValue(
      minhas({ id: 'f0', nome: 'Outra' }, { id: 'f1', nome: 'Família Silva' }),
    );

    await estado().buscar('f1');

    expect(estado()).toMatchObject({ familiaId: 'f1', nome: 'Família Silva' });
  });

  it('família fora da lista fica sem nome', async () => {
    mockFamilias.listarMinhas.mockResolvedValue(minhas({ id: 'f0', nome: 'Outra' }));

    await estado().buscar('f1');

    expect(estado().nome).toBeNull();
  });

  it('falha não guarda nada e não levanta erro', async () => {
    mockFamilias.listarMinhas.mockRejectedValue(new Error('rede'));

    await expect(estado().buscar('f1')).resolves.toBeUndefined();

    expect(estado().nome).toBeNull();
  });

  it('revalida a cada busca e mantém o nome na tela até a resposta chegar', async () => {
    mockFamilias.listarMinhas.mockResolvedValue(minhas({ id: 'f1', nome: 'Silva' }));
    await estado().buscar('f1');
    let resolver: (v: ReturnType<typeof minhas>) => void = () => {};
    mockFamilias.listarMinhas.mockReturnValue(new Promise((r) => (resolver = r)));

    const busca = estado().buscar('f1');
    expect(estado().nome).toBe('Silva');
    resolver(minhas({ id: 'f1', nome: 'Silva Souza' }));
    await busca;

    expect(estado().nome).toBe('Silva Souza');
  });

  it('falha na revalidação mantém o nome que já havia', async () => {
    mockFamilias.listarMinhas.mockResolvedValue(minhas({ id: 'f1', nome: 'Silva' }));
    await estado().buscar('f1');
    mockFamilias.listarMinhas.mockRejectedValue(new Error('rede'));

    await estado().buscar('f1');

    expect(estado().nome).toBe('Silva');
  });

  it('o nome de outra família não aparece enquanto a nova busca não chega', async () => {
    mockFamilias.listarMinhas.mockResolvedValue(minhas({ id: 'f1', nome: 'Silva' }));
    await estado().buscar('f1');
    let resolver: (v: ReturnType<typeof minhas>) => void = () => {};
    mockFamilias.listarMinhas.mockReturnValue(new Promise((r) => (resolver = r)));

    const busca = estado().buscar('f2');

    expect(estado()).toMatchObject({ familiaId: 'f2', nome: null });
    resolver(minhas());
    await busca;
  });

  it('descarta a resposta que chega depois da troca de família', async () => {
    let resolver: (v: ReturnType<typeof minhas>) => void = () => {};
    mockFamilias.listarMinhas.mockReturnValue(new Promise((r) => (resolver = r)));
    const busca = estado().buscar('f1');

    useAuthSessionStore.setState({ familiaIdAtiva: 'f2' });
    resolver(minhas({ id: 'f1', nome: 'Silva' }));
    await busca;

    expect(estado().nome).toBeNull();
  });
});
