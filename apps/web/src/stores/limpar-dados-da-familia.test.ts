import { describe, expect, it, vi } from 'vitest';

import { esquecerBuscasDeCategorias } from '@/hooks/use-categorias-mais-usadas';

import { esquecerBuscasDosCadastros } from '@/services/cadastros-da-familia';

import { useAvisoStore } from './aviso.store';
import { useCategoriaStore } from './categoria.store';
import { useCofrinhoStore } from './cofrinho.store';
import { useDashboardStore } from './dashboard.store';
import { limparDadosDaFamilia } from './limpar-dados-da-familia';
import { useMembrosStore } from './membros.store';
import { useMetodoPagamentoStore } from './metodo-pagamento.store';
import { useNomeDaFamiliaStore } from './nome-da-familia.store';
import { useTemplateTransacaoStore } from './template-transacao.store';
import { useTransacaoStore } from './transacao.store';

vi.mock('@/hooks/use-categorias-mais-usadas', () => ({ esquecerBuscasDeCategorias: vi.fn() }));
vi.mock('@/services/cadastros-da-familia', () => ({ esquecerBuscasDosCadastros: vi.fn() }));

describe('limparDadosDaFamilia', () => {
  it('esquece as buscas das categorias mais usadas da família anterior', () => {
    limparDadosDaFamilia();
    expect(esquecerBuscasDeCategorias).toHaveBeenCalled();
  });

  it('esquece as buscas em voo de cadastros da família anterior', () => {
    limparDadosDaFamilia();
    expect(esquecerBuscasDosCadastros).toHaveBeenCalled();
  });

  it('fecha o aviso com "Desfazer" da família anterior', () => {
    useAvisoStore.getState().mostrar({ mensagem: 'Despesa lançada', desfazer: async () => {} });
    limparDadosDaFamilia();
    expect(useAvisoStore.getState().aviso).toBeNull();
  });

  it('zera todas as stores que guardam dado de família', () => {
    useCategoriaStore.setState({ categorias: [{ id: 'c' } as never], erro: 'x' });
    useCofrinhoStore.setState({ cofrinhos: [{ id: 'k' } as never] });
    useDashboardStore.setState({ chave: 'f1|2026-11', orcamento: [], erroResumo: 'x' });
    useMembrosStore.setState({ familiaId: 'f1', membros: [{ usuarioId: 'u' } as never] });
    useMetodoPagamentoStore.setState({ metodos: [{ id: 'm' } as never] });
    useNomeDaFamiliaStore.setState({ familiaId: 'f1', nome: 'Silva' });
    useTemplateTransacaoStore.setState({ templates: [{ id: 't' } as never] });
    useTransacaoStore.setState({
      transacoes: [{ id: 'x' } as never],
      filtros: { tipo: 'despesa' },
    });

    limparDadosDaFamilia();

    expect(useCategoriaStore.getState().categorias).toEqual([]);
    expect(useCofrinhoStore.getState().cofrinhos).toEqual([]);
    expect(useDashboardStore.getState().orcamento).toBeNull();
    expect(useDashboardStore.getState().chave).toBeNull();
    expect(useDashboardStore.getState().erroResumo).toBeNull();
    expect(useMembrosStore.getState().membros).toEqual([]);
    expect(useMembrosStore.getState().familiaId).toBeNull();
    expect(useMetodoPagamentoStore.getState().metodos).toEqual([]);
    expect(useNomeDaFamiliaStore.getState()).toMatchObject({ familiaId: null, nome: null });
    expect(useTemplateTransacaoStore.getState().templates).toEqual([]);
    expect(useTransacaoStore.getState().transacoes).toEqual([]);
    expect(useTransacaoStore.getState().filtros).toEqual({});
  });
});
