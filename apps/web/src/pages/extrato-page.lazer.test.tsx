import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useCategoriaStore } from '@/stores/categoria.store';
import { useMembrosStore } from '@/stores/membros.store';
import { abrir, configurarExtratoDeTeste, listaDoMes, T } from '@/test/extrato-de-teste';

vi.mock('@/contexts/use-auth', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    accessToken: 'tok',
    login: vi.fn(),
    logout: vi.fn(),
    setAccessToken: vi.fn(),
  }),
}));

vi.mock('@/services/auth.service', () => ({
  familiaService: {
    listarMembros: vi.fn().mockResolvedValue({
      membros: [
        { usuarioId: 'u1', familiaId: 'f1', nome: 'Leo', role: 'admin', dataEntrada: '2026-01-01' },
        {
          usuarioId: 'u2',
          familiaId: 'f1',
          nome: 'Ana',
          role: 'membro',
          dataEntrada: '2026-01-01',
        },
      ],
    }),
  },
}));

vi.mock('@/services/core-financeiro.service', () => ({
  lazyApiClient: { request: vi.fn() },
  transacaoService: {
    listar: vi.fn(),
  },
  metodoPagamentoService: {
    listar: vi.fn().mockResolvedValue({ metodosPagamento: [] }),
  },
  categoriaService: {
    listar: vi.fn().mockResolvedValue({ categorias: [] }),
  },
  coreFinanceiroService: {},
}));

configurarExtratoDeTeste();

describe('ExtratoPage > de quem é o gasto de lazer', () => {
  const comCategorias = () =>
    useCategoriaStore.setState({
      categorias: [
        {
          id: 'c-lazer',
          nome: 'Lazer',
          tipo: 'despesa',
          familiaId: 'f1',
          ativo: true,
          papel: 'lazer',
          criadoPor: 'u1',
          criadoEm: '',
        },
        {
          id: 'c1',
          nome: 'Mercado',
          tipo: 'despesa',
          familiaId: 'f1',
          ativo: true,
          papel: null,
          criadoPor: 'u1',
          criadoEm: '',
        },
      ],
      carregando: false,
      erro: null,
    });

  it('mostra "Lazer de <nome>" do dono, "Lazer da família" e quem registrou quando não há dono', async () => {
    comCategorias();
    listaDoMes(
      T({ id: 'a', descricao: 'Cinema', categoriaId: 'c-lazer', lazerDeUsuarioId: 'u2' }),
      T({ id: 'b', descricao: 'Pizza', categoriaId: 'c-lazer', lazerDaFamilia: true }),
      T({ id: 'c', descricao: 'Parque', categoriaId: 'c-lazer', usuarioRegistrouId: 'u1' }),
    );
    abrir();
    expect(await screen.findByRole('button', { name: /Cinema.*Lazer de Ana/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pizza.*Lazer da família/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Parque.*Lazer de Leo/ })).toBeInTheDocument();
  });

  it('despesa de outra categoria e receita não mostram de quem é', async () => {
    comCategorias();
    listaDoMes(
      T({ id: 'a', descricao: 'Feira', categoriaId: 'c1' }),
      T({ id: 'b', descricao: 'Bônus', categoriaId: 'c-lazer', tipo: 'receita' }),
    );
    abrir();
    await screen.findByRole('button', { name: /Feira/ });
    await waitFor(() => expect(useMembrosStore.getState().membros).toHaveLength(2));
    expect(screen.queryByText(/Lazer d[eao]/)).not.toBeInTheDocument();
  });
});
