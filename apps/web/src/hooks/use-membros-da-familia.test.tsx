import type { FamiliaListMembersResponse } from '@nossagrana/types';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthSessionStore } from '@/stores/auth-session.store';
import { useMembrosStore } from '@/stores/membros.store';

import { useMembrosDaFamilia } from './use-membros-da-familia';

const { listarMembros } = vi.hoisted(() => ({ listarMembros: vi.fn() }));
vi.mock('@/services/auth.service', () => ({ familiaService: { listarMembros } }));

type Membro = FamiliaListMembersResponse['membros'][number];
const membro = (usuarioId: string, nome: string, role: Membro['role']): Membro => ({
  usuarioId,
  familiaId: 'f1',
  nome,
  role,
  dataEntrada: '2026-01-01',
});

const tokenDe = (sub: string) => `h.${btoa(JSON.stringify({ sub }))}.s`;

describe('useMembrosDaFamilia', () => {
  beforeEach(() => {
    listarMembros.mockReset();
    useMembrosStore.getState().reset();
    useAuthSessionStore.setState({ accessToken: tokenDe('u1') });
  });

  it('carrega os membros e diz que sou admin quando meu papel na lista é admin', async () => {
    listarMembros.mockResolvedValue({
      membros: [membro('u1', 'Leo', 'admin'), membro('u2', 'Ana', 'membro')],
    });

    const { result } = renderHook(() => useMembrosDaFamilia('f1'));

    expect(result.current.carregando).toBe(true);
    await waitFor(() => expect(result.current.membros).toHaveLength(2));
    expect(result.current.usuarioId).toBe('u1');
    expect(result.current.souAdmin).toBe(true);
  });

  it('não é admin quando o papel do usuário logado é membro', async () => {
    useAuthSessionStore.setState({ accessToken: tokenDe('u2') });
    listarMembros.mockResolvedValue({
      membros: [membro('u1', 'Leo', 'admin'), membro('u2', 'Ana', 'membro')],
    });

    const { result } = renderHook(() => useMembrosDaFamilia('f1'));

    await waitFor(() => expect(result.current.membros).toHaveLength(2));
    expect(result.current.souAdmin).toBe(false);
  });

  it('expõe o erro quando a busca falha', async () => {
    listarMembros.mockRejectedValue(new Error('rede'));

    const { result } = renderHook(() => useMembrosDaFamilia('f1'));

    await waitFor(() => expect(result.current.erro).not.toBeNull());
    expect(result.current.souAdmin).toBe(false);
  });
});
