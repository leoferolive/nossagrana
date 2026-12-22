import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import { transacaoService } from '@/services/core-financeiro.service';
import { useCategoriaStore } from '@/stores/categoria.store';
import { useMembrosStore } from '@/stores/membros.store';
import { useMetodoPagamentoStore } from '@/stores/metodo-pagamento.store';
import { useTransacaoStore } from '@/stores/transacao.store';
import { ExtratoPage } from '@/pages/extrato-page';

import { renderPagina } from './render-pagina';

/**
 * Apoio dos testes do Extrato (`extrato-page*.test.tsx`): relógio fixo em 16/11/2026, limpeza das
 * stores, a transação de exemplo `T`, `listaDoMes` e `abrir`. Cada arquivo de teste registra os
 * `vi.mock` dos serviços (o Vitest só os aplica no próprio arquivo) e chama `configurarExtratoDeTeste()`.
 */
export const configurarExtratoDeTeste = () => {
  beforeEach(() => {
    // Só o relógio: as promises e os temporizadores do Testing Library seguem reais.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 16, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.clearAllMocks();
    useTransacaoStore.setState({
      transacoes: [],
      carregando: false,
      erro: null,
      filtros: {},
      versao: 0,
    });
    useCategoriaStore.setState({ categorias: [], carregando: false, erro: null });
    useMetodoPagamentoStore.setState({ metodos: [], carregando: false, erro: null });
    useMembrosStore.getState().reset();
  });
};

export const T = (overrides = {}) => ({
  id: 't1',
  tipo: 'despesa' as const,
  valor: '150.00',
  categoriaId: 'c1',
  descricao: 'Mercado',
  data: '2026-11-10',
  mesReferencia: '2026-11',
  metodoPagamentoId: null,
  usuarioRegistrouId: 'u1',
  recorrente: false,
  frequencia: null,
  dataFimRecorrencia: null,
  parcelado: false,
  numeroParcelas: null,
  parcelaAtual: null,
  valorTotal: null,
  valorParcela: null,
  transacaoPaiId: null,
  lazerDeUsuarioId: null,
  lazerDaFamilia: false,
  templateId: null,
  familiaId: 'f1',
  criadoEm: '2026-11-10T00:00:00Z',
  atualizadoEm: '2026-11-10T00:00:00Z',
  ...overrides,
});

export const listaDoMes = (...transacoes: ReturnType<typeof T>[]) =>
  vi.mocked(transacaoService.listar).mockResolvedValue({ transacoes });

export const abrir = (onEditar = vi.fn()) => {
  renderPagina(
    <ExtratoPage familiaId="f1" onNovaTransacao={vi.fn()} onEditarTransacao={onEditar} />,
  );
  return onEditar;
};
