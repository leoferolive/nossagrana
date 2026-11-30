import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cofrinhoService } from '../services/cofrinho.service';
import { coreFinanceiroService, metodoPagamentoService } from '../services/core-financeiro.service';
import { planoMesService } from '../services/plano-mes.service';
import { itemDoPlano, passoDoPlano, pessoaDoLazer, planoDoMes } from '../test/fabricas-plano';
import { useTransacaoStore } from '../stores/transacao.store';
import { renderPagina } from '../test/render-pagina';

import { PlanejarPage } from './planejar-page';

vi.mock('../services/core-financeiro.service', () => ({
  lazyApiClient: { request: vi.fn() },
  coreFinanceiroService: { getDashboardOrcamento: vi.fn() },
  metodoPagamentoService: { listar: vi.fn() },
}));
vi.mock('../services/plano-mes.service', () => ({ planoMesService: { obter: vi.fn() } }));
vi.mock('../services/cofrinho.service', () => ({ cofrinhoService: { listar: vi.fn() } }));

const orcamento = (status: 'ok' | 'warning' | 'exceeded') => ({
  categoriaId: status,
  categoriaNome: status,
  status,
});
const cartao = (id: string, nome: string, fechamento: number, vencimento: number) => ({
  id,
  nome,
  tipo: 'credito',
  dataFechamento: fechamento,
  dataVencimento: vencimento,
  ativo: true,
});

// Plano do roteiro: receitas prontas, 3 de 5 contas fixas, cofrinhos pendentes, lazer de duas pessoas.
const planoPadrao = () =>
  planoDoMes({
    receitas: passoDoPlano([itemDoPlano('Salário', { valorLancado: '5000.00' })], '5000.00'),
    contasFixas: passoDoPlano(
      [
        itemDoPlano('Aluguel', { valorLancado: '1500.00' }),
        itemDoPlano('Luz', { valorLancado: '200.00' }),
        itemDoPlano('Água', { valorLancado: '100.00' }),
        itemDoPlano('Internet', { valorPadrao: '100.00' }),
        itemDoPlano('Gás', { valorPadrao: '50.00' }),
      ],
      '1950.00',
    ),
    cofrinhos: passoDoPlano([itemDoPlano('Viagem', { valorPadrao: '300.00' })], '300.00'),
    pessoas: [pessoaDoLazer('Leo', '400.00', true), pessoaDoLazer('Ana', '350.00')],
    sobra: '2000.00',
  });

const configurarDados = (plano = planoPadrao()) => {
  vi.mocked(planoMesService.obter).mockResolvedValue(plano);
  vi.mocked(coreFinanceiroService.getDashboardOrcamento).mockResolvedValue([
    orcamento('ok'),
    orcamento('exceeded'),
  ] as never);
  vi.mocked(metodoPagamentoService.listar).mockResolvedValue({
    metodosPagamento: [cartao('m1', 'Nubank', 28, 5)],
  } as never);
  vi.mocked(cofrinhoService.listar).mockResolvedValue({ cofrinhos: [{ id: 'c1' }] } as never);
};

// O cartão do plano é uma região própria: "Cofrinhos" também é linha de Acompanhar.
const linhaDoPlano = async (titulo: string) => {
  const cartaoDoPlano = await screen.findByRole('region', { name: 'Plano do mês' });
  return (await within(cartaoDoPlano).findByText(titulo)).closest('li') as HTMLElement;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 16, 12));
  configurarDados();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('PlanejarPage > plano do mês', () => {
  it('mostra Planejar como cabeçalho de aba, com a pílula de mês e sem Voltar', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    expect(screen.getByRole('heading', { level: 1, name: 'Planejar' })).toBeInTheDocument();
    expect(screen.getByText('Novembro de 2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Voltar' })).not.toBeInTheDocument();
    await linhaDoPlano('Receitas');
  });

  it('busca o plano do mês e da família', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    await linhaDoPlano('Receitas');
    expect(planoMesService.obter).toHaveBeenCalledWith('2026-11', 'f1');
  });

  it('o cartão do plano é uma conta de subtrair: receita em verde e os demais com "−"', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const receitas = await linhaDoPlano('Receitas');
    expect(within(receitas).getByText(/5\.000,00/)).toHaveClass('text-success');
    const fixas = await linhaDoPlano('Contas fixas');
    expect(within(fixas).getByText(/^−R\$\s1\.950,00$/)).toBeInTheDocument();
    const cofrinhos = await linhaDoPlano('Cofrinhos');
    expect(within(cofrinhos).getByText(/^−R\$\s300,00$/)).toBeInTheDocument();
  });

  it('o subtotal do lazer é a soma dos direitos das pessoas', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const lazer = await linhaDoPlano('Lazer de cada um');
    expect(within(lazer).getByText(/^−R\$\s750,00$/)).toBeInTheDocument();
  });

  it('cada linha mostra a situação do passo', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    expect(within(await linhaDoPlano('Receitas')).getByText('1 de 1 lançada')).toBeInTheDocument();
    expect(
      within(await linhaDoPlano('Contas fixas')).getByText('3 de 5 lançadas'),
    ).toBeInTheDocument();
    expect(within(await linhaDoPlano('Cofrinhos')).getByText('0 de 1 lançado')).toBeInTheDocument();
    expect(
      within(await linhaDoPlano('Lazer de cada um')).getByText('1 de 2 liberados'),
    ).toBeInTheDocument();
  });

  it('marca o passo pronto, o em andamento e os pendentes', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    expect(
      within(await linhaDoPlano('Receitas')).getByRole('img', { name: 'Pronto' }),
    ).toBeInTheDocument();
    const fixas = await linhaDoPlano('Contas fixas');
    expect(within(fixas).getByRole('img', { name: 'Em andamento' })).toBeInTheDocument();
    expect(fixas).toHaveClass('bg-accent-soft');
    expect(
      within(await linhaDoPlano('Cofrinhos')).getByRole('img', { name: 'Pendente' }),
    ).toBeInTheDocument();
    expect(
      within(await linhaDoPlano('Lazer de cada um')).getByRole('img', { name: 'Pendente' }),
    ).toBeInTheDocument();
  });

  it('mostra a sobra do plano em 26/800 e a pendência em warning', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    await linhaDoPlano('Receitas');
    expect(screen.getByText('Sobra do plano')).toBeInTheDocument();
    const sobra = screen.getByText(/^R\$\s2\.000,00$/);
    expect(sobra).toHaveClass('text-[26px]', 'font-extrabold');
    expect(sobra).not.toHaveClass('text-danger');
    const pendencia = screen.getByText('Ainda faltam 2 contas fixas para lançar');
    expect(pendencia).toHaveClass('text-warning');
    expect(screen.getByText('Ainda falta 1 aporte de cofrinho para lançar')).toBeInTheDocument();
  });

  it('sobra negativa fica em danger', async () => {
    configurarDados(planoDoMes({ sobra: '-120.50' }));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const sobra = await screen.findByText(/120,50/);
    expect(sobra).toHaveClass('text-danger');
    // O mesmo sinal "−" (U+2212) dos subtotais, não o hífen do número.
    expect(sobra.textContent).toMatch(/^−R\$\s120,50$/);
  });

  it('plano completo não tem pendência nem botão de continuar', async () => {
    configurarDados(
      planoDoMes({
        receitas: passoDoPlano([itemDoPlano('Salário', { valorLancado: '10.00' })], '10.00'),
        pessoas: [pessoaDoLazer('Leo', '10.00', true)],
      }),
    );
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    await linhaDoPlano('Receitas');
    expect(screen.queryByText(/ainda falt/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /continuar/i })).not.toBeInTheDocument();
  });

  it('o botão leva ao passo em andamento, com o mês no endereço', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const botao = await screen.findByRole('link', { name: 'Continuar nas contas fixas' });
    expect(botao).toHaveAttribute('href', '/planejar/passo/contas-fixas?mes=2026-11');
    expect(botao).toHaveClass('bg-success', 'min-h-14');
    fireEvent.click(botao);
    expect(screen.getByTestId('sonda-local')).toHaveTextContent(
      '/planejar/passo/contas-fixas?mes=2026-11',
    );
  });

  const planoComLazerEmAndamento = () =>
    planoDoMes({
      receitas: passoDoPlano([itemDoPlano('Salário', { valorLancado: '10.00' })], '10.00'),
      pessoas: [pessoaDoLazer('Leo', '10.00')],
    });

  it('passo em andamento é o do lazer: o botão leva ao passo 4 com o mês no endereço', async () => {
    configurarDados(planoComLazerEmAndamento());
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const botao = await screen.findByRole('link', { name: 'Continuar no lazer' });
    expect(botao).toHaveAttribute('href', '/planejar/passo/lazer?mes=2026-11');
    fireEvent.click(botao);
    expect(screen.getByTestId('sonda-local')).toHaveTextContent(
      '/planejar/passo/lazer?mes=2026-11',
    );
  });

  it('aparelho em UTC na virada: "Continuar no lazer" vale para o mês corrente de São Paulo', async () => {
    const tzOriginal = process.env.TZ;
    process.env.TZ = 'UTC';
    vi.setSystemTime(new Date('2026-12-01T01:00:00Z'));
    configurarDados(planoComLazerEmAndamento());
    vi.mocked(planoMesService.obter).mockImplementation(async (mes) => ({
      ...planoComLazerEmAndamento(),
      mes,
    }));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar?mes=2026-11');
    expect(await screen.findByRole('link', { name: 'Continuar no lazer' })).toHaveAttribute(
      'href',
      '/planejar/passo/lazer?mes=2026-11',
    );
    process.env.TZ = tzOriginal;
  });

  it('no mês seguinte o passo 4 só informa: sem botão de continuar no lazer', async () => {
    vi.mocked(planoMesService.obter).mockImplementation(async (mes) => ({
      ...planoComLazerEmAndamento(),
      mes,
    }));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar?mes=2026-12');
    await linhaDoPlano('Receitas');
    expect(screen.queryByRole('link', { name: 'Continuar no lazer' })).not.toBeInTheDocument();
  });

  it('as quatro linhas do plano levam ao passo, com o mês no endereço', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    expect(within(await linhaDoPlano('Receitas')).getByRole('link')).toHaveAttribute(
      'href',
      '/planejar/passo/receitas?mes=2026-11',
    );
    expect(within(await linhaDoPlano('Cofrinhos')).getByRole('link')).toHaveAttribute(
      'href',
      '/planejar/passo/cofrinhos?mes=2026-11',
    );
    expect(within(await linhaDoPlano('Lazer de cada um')).getByRole('link')).toHaveAttribute(
      'href',
      '/planejar/passo/lazer?mes=2026-11',
    );
  });

  it('passo sem modelos mostra o subtotal sem sinal: "R$ 0,00"', async () => {
    configurarDados(planoDoMes({ contasFixas: passoDoPlano([]) }));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const fixas = await linhaDoPlano('Contas fixas');
    expect(within(fixas).getByText(/^R\$\s0,00$/)).toBeInTheDocument();
  });

  it('passo sem modelos aparece como pronto, com "Sem modelos", sem quebrar o plano', async () => {
    configurarDados(planoDoMes({ contasFixas: passoDoPlano([]) }));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const fixas = await linhaDoPlano('Contas fixas');
    expect(within(fixas).getByRole('img', { name: 'Pronto' })).toBeInTheDocument();
    expect(within(fixas).getByText('Sem modelos')).toBeInTheDocument();
  });

  it('mês passado: mostra o plano sem o botão de continuar', async () => {
    vi.mocked(planoMesService.obter).mockImplementation(async (mes) =>
      planoDoMes({ mes, contasFixas: passoDoPlano([itemDoPlano('Luz')]) }),
    );
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    await linhaDoPlano('Receitas');
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    await waitFor(() => expect(planoMesService.obter).toHaveBeenLastCalledWith('2026-10', 'f1'));
    await screen.findByText('Outubro de 2026');
    expect(screen.queryByRole('link', { name: /continuar/i })).not.toBeInTheDocument();
    expect(within(await linhaDoPlano('Contas fixas')).getByRole('link')).toHaveAttribute(
      'href',
      '/planejar/passo/contas-fixas?mes=2026-10',
    );
  });

  it('recarregar pela versão mantém o cartão na tela, sem voltar ao carregando', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    await linhaDoPlano('Receitas');
    vi.mocked(planoMesService.obter).mockReturnValue(new Promise(() => undefined));
    act(() => useTransacaoStore.getState().sinalizarMudanca());
    await waitFor(() => expect(planoMesService.obter).toHaveBeenCalledTimes(2));
    expect(screen.queryByText('Carregando o plano...')).not.toBeInTheDocument();
    expect(screen.getByText('Sobra do plano')).toBeInTheDocument();
  });

  it('enquanto carrega o plano, mostra o aviso', () => {
    vi.mocked(planoMesService.obter).mockReturnValue(new Promise(() => undefined));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    expect(screen.getByText('Carregando o plano...')).toBeInTheDocument();
    expect(screen.queryByText('Sobra do plano')).not.toBeInTheDocument();
  });

  it('se o plano falha, avisa e oferece "Tentar de novo"', async () => {
    vi.mocked(planoMesService.obter).mockRejectedValueOnce(new Error('rede'));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o plano do mês.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    await linhaDoPlano('Receitas');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('PlanejarPage > Acompanhar', () => {
  it('Limites por categoria: "N de M estourados" do orçamento do mês', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const limites = await screen.findByRole('link', { name: /limites por categoria/i });
    expect(limites).toHaveAttribute('href', '/planejar/limites');
    await waitFor(() => expect(limites).toHaveTextContent('1 de 2 estourado'));
    expect(coreFinanceiroService.getDashboardOrcamento).toHaveBeenCalledWith('f1', '2026-11');
  });

  it('mês sem orçamento fica sem resumo, nunca "0 de 0"', async () => {
    vi.mocked(coreFinanceiroService.getDashboardOrcamento).mockResolvedValue([] as never);
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const limites = await screen.findByRole('link', { name: /limites por categoria/i });
    await waitFor(() => expect(cofrinhoService.listar).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.queryByText('Carregando resumos...')).not.toBeInTheDocument(),
    );
    expect(limites).toHaveTextContent(/^Limites por categoria$/);
  });

  it('uma linha de fatura por cartão de crédito ativo, com os dias do cartão', async () => {
    vi.mocked(metodoPagamentoService.listar).mockResolvedValue({
      metodosPagamento: [
        cartao('m1', 'Nubank', 28, 5),
        { ...cartao('m3', 'Antigo', 10, 17), ativo: false },
        { ...cartao('m4', 'Pix', 0, 0), tipo: 'pix' },
      ],
    } as never);
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const nubank = await screen.findByRole('link', { name: /fatura nubank/i });
    expect(nubank).toHaveAttribute('href', '/planejar/fatura/m1?mes=2026-11');
    await waitFor(() => expect(nubank).toHaveTextContent('fecha dia 28 · vence dia 5'));
    expect(screen.queryByRole('link', { name: /fatura antigo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /fatura pix/i })).not.toBeInTheDocument();
  });

  it('Cofrinhos segue em Acompanhar, com "N ativos"', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const cofrinhos = await screen.findByRole('link', { name: /^cofrinhos \d/i });
    expect(cofrinhos).toHaveAttribute('href', '/planejar/cofrinhos');
    await waitFor(() => expect(cofrinhos).toHaveTextContent('1 ativo'));
  });

  it('as linhas são links de pelo menos 44px, dentro de um cartão', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    const limites = await screen.findByRole('link', { name: /limites por categoria/i });
    expect(limites).toHaveClass('min-h-11');
    expect(limites.closest('ul')).toHaveClass('bg-panel', 'shadow-soft', 'rounded-[18px]');
  });

  it('se um resumo falha, avisa e deixa a linha sem resumo, com as demais intactas', async () => {
    vi.mocked(coreFinanceiroService.getDashboardOrcamento).mockRejectedValue(new Error('rede'));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    expect(await screen.findByText(/resumos do mês/i)).toBeInTheDocument();
    const limites = screen.getByRole('link', { name: /limites por categoria/i });
    expect(limites).not.toHaveTextContent(/estourado/);
  });

  it('trocar o mês busca os resumos e o plano do mês escolhido', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    await linhaDoPlano('Receitas');
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    await waitFor(() =>
      expect(coreFinanceiroService.getDashboardOrcamento).toHaveBeenLastCalledWith('f1', '2026-10'),
    );
    expect(planoMesService.obter).toHaveBeenLastCalledWith('2026-10', 'f1');
  });
});

describe('PlanejarPage > mês no endereço', () => {
  const local = () => screen.getByTestId('sonda-local');

  it('link direto com ?mes= abre aquele mês', async () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar?mes=2026-12');
    expect(screen.getByText('Dezembro de 2026')).toBeInTheDocument();
    await waitFor(() => expect(planoMesService.obter).toHaveBeenCalledWith('2026-12', 'f1'));
  });

  it.each(['/planejar', '/planejar?mes=2026-13', '/planejar?mes=abc'])(
    '%s abre o mês corrente sem gravar o parâmetro',
    async (entrada) => {
      renderPagina(<PlanejarPage familiaId="f1" />, entrada);
      expect(screen.getByText('Novembro de 2026')).toBeInTheDocument();
      await waitFor(() => expect(planoMesService.obter).toHaveBeenCalledWith('2026-11', 'f1'));
      expect(local()).toHaveTextContent(entrada);
    },
  );

  it('trocar o mês grava o mês no endereço', () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(local()).toHaveTextContent(/^\/planejar\?mes=2026-10$/);
  });

  it('trocar o mês substitui a entrada: o voltar do navegador sai do Planejar', () => {
    renderPagina(<PlanejarPage familiaId="f1" />, ['/mais', '/planejar']);
    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    }
    expect(local()).toHaveTextContent(/^\/planejar\?mes=2026-08$/);
    fireEvent.click(screen.getByRole('button', { name: 'Sonda: histórico para trás' }));
    expect(local()).toHaveTextContent(/^\/mais$/);
  });

  it('dezembro, abrir um passo e voltar pelo histórico: Planejar em dezembro', async () => {
    vi.mocked(planoMesService.obter).mockImplementation(async (mes) => ({
      ...planoPadrao(),
      mes,
    }));
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar?mes=2026-12');
    const botao = await screen.findByRole('link', { name: 'Continuar nas contas fixas' });
    fireEvent.click(botao);
    expect(local()).toHaveTextContent('/planejar/passo/contas-fixas?mes=2026-12');
    fireEvent.click(screen.getByRole('button', { name: 'Sonda: histórico para trás' }));
    expect(local()).toHaveTextContent(/^\/planejar\?mes=2026-12$/);
    expect(screen.getByText('Dezembro de 2026')).toBeInTheDocument();
  });

  it('o Planejar avança um mês além do corrente e trava nele', () => {
    renderPagina(<PlanejarPage familiaId="f1" />, '/planejar');
    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(local()).toHaveTextContent(/^\/planejar\?mes=2026-12$/);
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled();
  });
});
