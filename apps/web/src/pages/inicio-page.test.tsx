import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../services/plano-mes.service', () => ({ planoMesService: { obter: vi.fn() } }));
vi.mock('../services/auth.service', () => ({
  familiaService: { listarMinhas: vi.fn(), listarMembros: vi.fn() },
}));
vi.mock('../services/core-financeiro.service', () => ({
  lazyApiClient: { request: vi.fn() },
  coreFinanceiroService: { getDashboardResumo: vi.fn(), getDashboardOrcamento: vi.fn() },
  transacaoService: { listar: vi.fn() },
  metodoPagamentoService: { listar: vi.fn() },
  categoriaService: { listar: vi.fn() },
}));

import { familiaService } from '../services/auth.service';
import {
  categoriaService,
  coreFinanceiroService,
  metodoPagamentoService,
  transacaoService,
} from '../services/core-financeiro.service';
import { planoMesService } from '../services/plano-mes.service';
import { useAuthSessionStore } from '../stores/auth-session.store';
import { useCategoriaStore } from '../stores/categoria.store';
import { limparDadosDaFamilia } from '../stores/limpar-dados-da-familia';
import { useMetodoPagamentoStore } from '../stores/metodo-pagamento.store';
import { useTransacaoStore } from '../stores/transacao.store';
import { itemDoPlano, passoDoPlano, pessoaDoLazer, planoDoMes } from '../test/fabricas-plano';
import { transacaoDeTeste } from '../test/fabricas-transacao';
import { renderPagina } from '../test/render-pagina';

import { InicioPage } from './inicio-page';

const resumo = (saldo = '1900.00', mes = '2026-11') => ({
  mesReferencia: mes,
  totalReceitas: '5000.00',
  totalDespesas: '3100.00',
  saldo,
  mesAnterior: null,
});

const limiteEstourado = {
  categoriaId: 'c1',
  categoriaNome: 'Alimentação',
  valorLimite: '800.00',
  totalGasto: '1084.55',
  percentual: 135,
  status: 'exceeded' as const,
};

const planoMeio = (mes = '2026-11') =>
  planoDoMes({
    mes,
    receitas: passoDoPlano([itemDoPlano('Salário', { valorLancado: '5000.00' })], '5000.00'),
    contasFixas: passoDoPlano([itemDoPlano('Luz'), itemDoPlano('Água')], '200.00'),
    cofrinhos: passoDoPlano([itemDoPlano('Reserva')], '100.00'),
    pessoas: [pessoaDoLazer('Ana', '300.00')],
  });

const cartao = {
  id: 'm1',
  familiaId: 'f1',
  nome: 'Nubank',
  tipo: 'credito' as const,
  dataFechamento: 25,
  dataVencimento: 5,
  usuarioDonoId: 'u1',
  ativo: true,
  criadoEm: '2026-01-01',
};

const lancamentos = [
  transacaoDeTeste({ id: 'a', descricao: 'Mercado', data: '2026-11-10', mesReferencia: '2026-11' }),
  transacaoDeTeste({ id: 'b', descricao: 'Padaria', data: '2026-11-12', mesReferencia: '2026-11' }),
  transacaoDeTeste({ id: 'c', descricao: 'Antiga', data: '2026-11-01', mesReferencia: '2026-11' }),
];

const abrir = (onEditar = vi.fn(), opcoes: { strict?: boolean } = {}) => {
  renderPagina(<InicioPage familiaId="f1" onEditarTransacao={onEditar} />, '/', opcoes);
  return onEditar;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 14, 12, 0, 0));
  localStorage.setItem('tour-boas-vindas', 'true');
  useAuthSessionStore.setState({ familiaIdAtiva: 'f1' });
  vi.mocked(coreFinanceiroService.getDashboardResumo).mockImplementation(async (_f, mes) =>
    resumo('1900.00', mes),
  );
  vi.mocked(coreFinanceiroService.getDashboardOrcamento).mockResolvedValue([limiteEstourado]);
  vi.mocked(planoMesService.obter).mockImplementation(async (mes) => planoMeio(mes));
  vi.mocked(transacaoService.listar).mockResolvedValue({ transacoes: lancamentos });
  vi.mocked(metodoPagamentoService.listar).mockResolvedValue({ metodosPagamento: [cartao] });
  vi.mocked(categoriaService.listar).mockResolvedValue({ categorias: [] });
  vi.mocked(familiaService.listarMembros).mockResolvedValue({ membros: [] });
  vi.mocked(familiaService.listarMinhas).mockResolvedValue({
    familias: [{ id: 'f1', nome: 'Família Silva', role: 'admin', dataEntrada: '2026-01-01' }],
  });
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
  useAuthSessionStore.setState({ familiaIdAtiva: null });
  limparDadosDaFamilia();
  useTransacaoStore.setState({ versao: 0 });
  useCategoriaStore.setState({ categorias: [] });
  useMetodoPagamentoStore.setState({ metodos: [] });
});

describe('InicioPage: requisições por abertura', () => {
  const chamadas = () => ({
    categorias: vi.mocked(categoriaService.listar).mock.calls.length,
    metodos: vi.mocked(metodoPagamentoService.listar).mock.calls.length,
    minhas: vi.mocked(familiaService.listarMinhas).mock.calls.length,
    membros: vi.mocked(familiaService.listarMembros).mock.calls.length,
    resumo: vi.mocked(coreFinanceiroService.getDashboardResumo).mock.calls.length,
    limites: vi.mocked(coreFinanceiroService.getDashboardOrcamento).mock.calls.length,
    plano: vi.mocked(planoMesService.obter).mock.calls.length,
    lancamentos: vi.mocked(transacaoService.listar).mock.calls.length,
  });

  it('busca cada recurso uma vez, mesmo com blocos que usam o mesmo cadastro', async () => {
    abrir();
    await screen.findByText('Mercado');
    await screen.findByText('Família Silva');
    expect(chamadas()).toEqual({
      categorias: 1,
      metodos: 1,
      minhas: 1,
      membros: 1,
      resumo: 1,
      limites: 1,
      plano: 1,
      lancamentos: 1,
    });
  });

  it('em StrictMode não passa de duas por recurso', async () => {
    abrir(vi.fn(), { strict: true });
    await screen.findByText('Mercado');
    await screen.findByText('Família Silva');
    Object.values(chamadas()).forEach((total) => expect(total).toBeLessThanOrEqual(2));
    expect(chamadas().categorias).toBe(1);
    expect(chamadas().metodos).toBe(1);
    expect(chamadas().minhas).toBe(1);
  });
});

describe('InicioPage', () => {
  it('mostra os blocos na ordem do roteiro', async () => {
    abrir();
    await screen.findByText('Saldo de novembro');
    await screen.findByText('Mercado');
    const ordem = [
      screen.getByRole('link', { name: /trocar de família/ }),
      screen.getByText('Saldo de novembro'),
      screen.getByRole('img', { name: /hoje é o dia 14 de 30 do mês/ }),
      screen.getByRole('heading', { name: 'Plano de novembro' }),
      screen.getByRole('link', { name: /Alimentação passou do limite/ }),
      screen.getByRole('heading', { name: 'Últimos lançamentos' }),
    ];
    ordem.slice(1).forEach((elemento, i) => {
      const anterior = ordem[i]!;
      expect(
        anterior.compareDocumentPosition(elemento) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  it('o topo mostra o nome da família e o saldo traz entrou e saiu', async () => {
    abrir();
    expect(await screen.findByText('Família Silva')).toBeInTheDocument();
    expect(await screen.findByText(/^R\$\s*1\.900,00$/)).toBeInTheDocument();
    expect(screen.getByText(/Entrou R\$\s*5\.000,00/)).toBeInTheDocument();
    expect(screen.getByText(/saiu R\$\s*3\.100,00/)).toBeInTheDocument();
    expect(screen.getByText('Saiu 62% do que entrou')).toBeInTheDocument();
    expect(screen.getByText('Dia 25 fecha o Nubank')).toBeInTheDocument();
  });

  it('os últimos lançamentos são os dois mais recentes e tocar abre a edição', async () => {
    const onEditar = abrir();
    const secao = (await screen.findByRole('heading', { name: 'Últimos lançamentos' })).closest(
      'section',
    )!;
    await within(secao).findByText('Padaria');
    expect(within(secao).queryByText('Antiga')).not.toBeInTheDocument();
    fireEvent.click(within(secao).getByRole('button', { name: /^Padaria,/ }));
    expect(onEditar).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
    expect(within(secao).getByRole('link', { name: 'Ver extrato' })).toHaveAttribute(
      'href',
      '/extrato?mes=2026-11',
    );
  });

  it('o cartão do plano diz quantos passos estão prontos e leva ao passo em andamento', async () => {
    abrir();
    expect(await screen.findByText('1 de 4 prontos')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Contas fixas/ })).toHaveAttribute(
      'href',
      '/planejar/passo/contas-fixas?mes=2026-11',
    );
  });

  it('trocar o mês pela pílula recarrega tudo no mês novo, e o link do plano acompanha', async () => {
    abrir();
    await screen.findByText('Saldo de novembro');
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    await screen.findByText('Saldo de outubro');
    await waitFor(() =>
      expect(coreFinanceiroService.getDashboardResumo).toHaveBeenLastCalledWith('f1', '2026-10'),
    );
    expect(planoMesService.obter).toHaveBeenLastCalledWith('2026-10', 'f1');
    expect(transacaoService.listar).toHaveBeenLastCalledWith({ mesReferencia: '2026-10' }, 'f1');
    expect(await screen.findByText('Outubro fechado')).toBeInTheDocument();
    // Mês passado: o plano só informa.
    await screen.findByRole('heading', { name: 'Plano de outubro' });
    await screen.findByText('1 de 4 prontos');
    expect(screen.queryByRole('link', { name: /Contas fixas/ })).not.toBeInTheDocument();
  });

  it('sem limite estourado não há aviso', async () => {
    vi.mocked(coreFinanceiroService.getDashboardOrcamento).mockResolvedValue([]);
    abrir();
    await screen.findByText('Saldo de novembro');
    await screen.findByText('Mercado');
    expect(screen.queryByText(/passou do limite|passaram do limite/)).not.toBeInTheDocument();
  });

  it('o erro do saldo não derruba o resto e "Tentar de novo" carrega de novo', async () => {
    vi.mocked(coreFinanceiroService.getDashboardResumo).mockRejectedValueOnce(new Error('rede'));
    abrir();
    await screen.findByText('Não foi possível carregar o saldo');
    expect(await screen.findByText('Mercado')).toBeInTheDocument();
    expect(await screen.findByText('1 de 4 prontos')).toBeInTheDocument();
    // A régua segue sem a barra: o dia aparece, a porcentagem não.
    expect(screen.getByText(/^Hoje, dia \d+ de \d+$/)).toBeInTheDocument();
    expect(screen.queryByText(/^Saiu /)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Saldo de novembro')).toBeInTheDocument();
  });

  it('o erro do plano fica no cartão do plano, com "Tentar de novo"', async () => {
    vi.mocked(planoMesService.obter).mockRejectedValueOnce(new Error('rede'));
    abrir();
    await screen.findByText('Não foi possível carregar o plano');
    expect(await screen.findByText('Saldo de novembro')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('1 de 4 prontos')).toBeInTheDocument();
  });

  it('o erro dos lançamentos fica no bloco, com "Tentar de novo"', async () => {
    vi.mocked(transacaoService.listar).mockRejectedValueOnce(new Error('rede'));
    abrir();
    await screen.findByText('Não foi possível carregar os lançamentos');
    expect(await screen.findByText('Saldo de novembro')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Padaria')).toBeInTheDocument();
  });

  it('lançar com o Início aberto (versao) atualiza saldo, plano e lançamentos sem "carregando"', async () => {
    abrir();
    await screen.findByText(/^R\$\s*1\.900,00$/);
    vi.mocked(coreFinanceiroService.getDashboardResumo).mockImplementation(async (_f, mes) =>
      resumo('1800.00', mes),
    );
    vi.mocked(planoMesService.obter).mockResolvedValue(
      planoDoMes({
        receitas: passoDoPlano([itemDoPlano('Salário', { valorLancado: '5000.00' })], '5000.00'),
        contasFixas: passoDoPlano([itemDoPlano('Luz', { valorLancado: '100.00' })], '100.00'),
        cofrinhos: passoDoPlano([itemDoPlano('Reserva')], '100.00'),
        pessoas: [pessoaDoLazer('Ana', '300.00')],
      }),
    );
    vi.mocked(transacaoService.listar).mockResolvedValue({
      transacoes: [
        transacaoDeTeste({
          id: 'n',
          descricao: 'Nova compra',
          data: '2026-11-14',
          mesReferencia: '2026-11',
        }),
        ...lancamentos,
      ],
    });

    act(() => useTransacaoStore.getState().sinalizarMudanca());

    expect(screen.queryByRole('status', { name: 'Carregando o saldo' })).not.toBeInTheDocument();
    expect(await screen.findByText(/^R\$\s*1\.800,00$/)).toBeInTheDocument();
    expect(await screen.findByText('Nova compra')).toBeInTheDocument();
    expect(await screen.findByText('2 de 4 prontos')).toBeInTheDocument();
  });

  it('a resposta da família anterior, que chega depois da troca, não aparece', async () => {
    let resolver: (r: ReturnType<typeof resumo>) => void = () => {};
    vi.mocked(coreFinanceiroService.getDashboardResumo).mockReturnValue(
      new Promise((r) => (resolver = r)),
    );
    abrir();
    await screen.findByRole('status', { name: 'Carregando o saldo' });

    act(() => {
      useAuthSessionStore.setState({ familiaIdAtiva: 'f2' });
      limparDadosDaFamilia();
    });
    await act(async () => resolver(resumo('9999.00')));

    expect(screen.queryByText(/9\.999,00/)).not.toBeInTheDocument();
  });

  it('falha nos limites mostra "Não foi possível conferir os limites" e tentar de novo recarrega', async () => {
    vi.mocked(coreFinanceiroService.getDashboardOrcamento).mockRejectedValueOnce(new Error('rede'));
    abrir();
    await screen.findByText('Não foi possível conferir os limites');
    expect(await screen.findByText('Saldo de novembro')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(
      await screen.findByRole('link', { name: /Alimentação passou do limite/ }),
    ).toBeInTheDocument();
  });

  it('aviso remoto de lançamento (WebSocket) recarrega saldo, plano e últimos lançamentos', async () => {
    abrir();
    await screen.findByText('Padaria');
    const antes = {
      resumo: vi.mocked(coreFinanceiroService.getDashboardResumo).mock.calls.length,
      plano: vi.mocked(planoMesService.obter).mock.calls.length,
      lancamentos: vi.mocked(transacaoService.listar).mock.calls.length,
    };
    vi.mocked(transacaoService.listar).mockResolvedValue({
      transacoes: [
        transacaoDeTeste({
          id: 'r',
          descricao: 'De outro membro',
          data: '2026-11-14',
          mesReferencia: '2026-11',
        }),
        ...lancamentos,
      ],
    });

    act(() => useTransacaoStore.getState().sinalizarMudanca());

    expect(await screen.findByText('De outro membro')).toBeInTheDocument();
    expect(vi.mocked(coreFinanceiroService.getDashboardResumo).mock.calls.length).toBe(
      antes.resumo + 1,
    );
    expect(vi.mocked(planoMesService.obter).mock.calls.length).toBe(antes.plano + 1);
    expect(vi.mocked(transacaoService.listar).mock.calls.length).toBe(antes.lancamentos + 1);
  });
});
