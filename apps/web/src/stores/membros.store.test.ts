import type { FamiliaListMembersResponse } from '@nossagrana/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { limparDadosDaFamilia } from './limpar-dados-da-familia';
import { useMembrosStore } from './membros.store';

const { listarMembros } = vi.hoisted(() => ({ listarMembros: vi.fn() }));
vi.mock('@/services/auth.service', () => ({ familiaService: { listarMembros } }));
vi.mock('@/hooks/use-categorias-mais-usadas', () => ({ esquecerBuscasDeCategorias: vi.fn() }));

type Membro = FamiliaListMembersResponse['membros'][number];
const membro = (usuarioId: string, nome: string, role: Membro['role'] = 'membro'): Membro => ({
  usuarioId,
  familiaId: 'f1',
  nome,
  role,
  dataEntrada: '2026-01-01',
});

describe('useMembrosStore', () => {
  beforeEach(() => {
    listarMembros.mockReset();
    useMembrosStore.getState().reset();
  });

  it('busca os membros da família e guarda a lista', async () => {
    listarMembros.mockResolvedValue({ membros: [membro('u1', 'Leo', 'admin')] });

    await useMembrosStore.getState().buscar('f1');

    expect(listarMembros).toHaveBeenCalledWith('f1');
    expect(useMembrosStore.getState().membros.map((m) => m.nome)).toEqual(['Leo']);
    expect(useMembrosStore.getState().carregando).toBe(false);
  });

  it('chamadas simultâneas para a mesma família disparam uma busca só', async () => {
    listarMembros.mockResolvedValue({ membros: [membro('u1', 'Leo')] });

    await Promise.all([
      useMembrosStore.getState().buscar('f1'),
      useMembrosStore.getState().buscar('f1'),
    ]);

    expect(listarMembros).toHaveBeenCalledTimes(1);
  });

  it('revalida a cada chamada: a segunda busca atualiza a lista (mudança feita em outro aparelho)', async () => {
    listarMembros.mockResolvedValueOnce({ membros: [membro('u1', 'Leo')] });
    await useMembrosStore.getState().buscar('f1');

    listarMembros.mockResolvedValueOnce({ membros: [membro('u1', 'Leo'), membro('u2', 'Ana')] });
    await useMembrosStore.getState().buscar('f1');

    expect(listarMembros).toHaveBeenCalledTimes(2);
    expect(useMembrosStore.getState().membros.map((m) => m.nome)).toEqual(['Leo', 'Ana']);
  });

  it('durante a revalidação a lista segue na tela, sem "carregando"', async () => {
    listarMembros.mockResolvedValueOnce({ membros: [membro('u1', 'Leo')] });
    await useMembrosStore.getState().buscar('f1');
    let resolver: (v: { membros: Membro[] }) => void = () => {};
    listarMembros.mockReturnValueOnce(new Promise((r) => (resolver = r)));

    const busca = useMembrosStore.getState().buscar('f1');

    expect(useMembrosStore.getState().membros.map((m) => m.nome)).toEqual(['Leo']);
    expect(useMembrosStore.getState().carregando).toBe(false);
    // Uma terceira chamada com a revalidação em voo não dispara outra busca.
    await useMembrosStore.getState().buscar('f1');
    expect(listarMembros).toHaveBeenCalledTimes(2);
    resolver({ membros: [membro('u2', 'Ana')] });
    await busca;
    expect(useMembrosStore.getState().membros.map((m) => m.nome)).toEqual(['Ana']);
  });

  it('falha na revalidação mantém a lista e não mostra erro', async () => {
    listarMembros.mockResolvedValueOnce({ membros: [membro('u1', 'Leo')] });
    await useMembrosStore.getState().buscar('f1');
    listarMembros.mockRejectedValueOnce(new Error('429'));

    await useMembrosStore.getState().buscar('f1');

    expect(useMembrosStore.getState().membros).toHaveLength(1);
    expect(useMembrosStore.getState().erro).toBeNull();
  });

  it('a resposta de uma família anterior, que chega depois da troca, é descartada', async () => {
    let resolverF1: (v: { membros: Membro[] }) => void = () => {};
    listarMembros.mockReturnValueOnce(new Promise((r) => (resolverF1 = r)));
    listarMembros.mockResolvedValueOnce({ membros: [membro('u2', 'Ana')] });

    const buscaF1 = useMembrosStore.getState().buscar('f1');
    await useMembrosStore.getState().buscar('f2');
    resolverF1({ membros: [membro('u1', 'Leo')] });
    await buscaF1;

    expect(useMembrosStore.getState().familiaId).toBe('f2');
    expect(useMembrosStore.getState().membros.map((m) => m.nome)).toEqual(['Ana']);
  });

  it('busca de novo ao mudar de família e não mistura as pessoas', async () => {
    listarMembros
      .mockResolvedValueOnce({ membros: [membro('u1', 'Leo')] })
      .mockResolvedValueOnce({ membros: [membro('u2', 'Ana')] });

    await useMembrosStore.getState().buscar('f1');
    await useMembrosStore.getState().buscar('f2');

    expect(useMembrosStore.getState().membros.map((m) => m.nome)).toEqual(['Ana']);
  });

  it('não guarda a falha: guarda o erro e a próxima chamada tenta de novo', async () => {
    listarMembros.mockRejectedValueOnce(new Error('rede'));
    listarMembros.mockResolvedValueOnce({ membros: [membro('u1', 'Leo')] });

    await useMembrosStore.getState().buscar('f1');
    expect(useMembrosStore.getState().erro).toBe(
      'Não foi possível carregar os membros da família.',
    );
    expect(useMembrosStore.getState().membros).toEqual([]);

    await useMembrosStore.getState().buscar('f1');
    expect(useMembrosStore.getState().erro).toBeNull();
    expect(useMembrosStore.getState().membros).toHaveLength(1);
  });

  it('descarta a resposta que chega depois de a família ser trocada', async () => {
    let resolver: (v: { membros: Membro[] }) => void = () => {};
    listarMembros.mockReturnValueOnce(new Promise((r) => (resolver = r)));

    const busca = useMembrosStore.getState().buscar('f1');
    limparDadosDaFamilia();
    resolver({ membros: [membro('u1', 'Leo')] });
    await busca;

    expect(useMembrosStore.getState().membros).toEqual([]);
  });

  it('invalidar zera a família: a próxima leitura busca de novo e a resposta em voo é descartada', async () => {
    listarMembros.mockResolvedValue({ membros: [membro('u1', 'Leo')] });
    await useMembrosStore.getState().buscar('f1');

    useMembrosStore.getState().invalidar();
    expect(useMembrosStore.getState().familiaId).toBeNull();

    listarMembros.mockResolvedValue({ membros: [membro('u1', 'Leo'), membro('u2', 'Ana')] });
    await useMembrosStore.getState().buscar('f1');
    expect(listarMembros).toHaveBeenCalledTimes(2);
    expect(useMembrosStore.getState().membros).toHaveLength(2);
  });

  it('é zerada por limparDadosDaFamilia', async () => {
    listarMembros.mockResolvedValue({ membros: [membro('u1', 'Leo')] });
    await useMembrosStore.getState().buscar('f1');

    limparDadosDaFamilia();

    expect(useMembrosStore.getState().membros).toEqual([]);
    expect(useMembrosStore.getState().familiaId).toBeNull();
  });
});
