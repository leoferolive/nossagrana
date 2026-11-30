import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../services/api-client';
import { familiaService } from '../services/auth.service';
import { metodoPagamentoService } from '../services/core-financeiro.service';
import { planoMesService } from '../services/plano-mes.service';
import { useAuthSessionStore } from '../stores/auth-session.store';
import { useAvisoStore } from '../stores/aviso.store';
import { useMembrosStore } from '../stores/membros.store';
import { useMetodoPagamentoStore } from '../stores/metodo-pagamento.store';
import { useTransacaoStore } from '../stores/transacao.store';
import { compraDeLazer, passoDoPlano, pessoaDoLazer, planoDoMes } from '../test/fabricas-plano';
import { renderPagina } from '../test/render-pagina';

import { PassoLazerPage } from './passo-lazer-page';

vi.mock('../services/plano-mes.service', () => ({
  planoMesService: {
    obter: vi.fn(),
    definirDireito: vi.fn(),
    liberarLazer: vi.fn(),
    desfazerLazer: vi.fn(),
  },
}));
vi.mock('../services/auth.service', () => ({ familiaService: { listarMembros: vi.fn() } }));
vi.mock('../services/core-financeiro.service', () => ({
  metodoPagamentoService: { listar: vi.fn() },
}));

const TOKEN_DO_LEO = `h.${btoa(JSON.stringify({ sub: 'u-Leo' }))}.s`;
const TOKEN_DA_ANA = `h.${btoa(JSON.stringify({ sub: 'u-Ana' }))}.s`;

const membros = [
  { usuarioId: 'u-Leo', familiaId: 'f1', nome: 'Leo', role: 'admin', dataEntrada: '2026-01-01' },
  { usuarioId: 'u-Ana', familiaId: 'f1', nome: 'Ana', role: 'membro', dataEntrada: '2026-01-01' },
] as const;

const cartao = (id: string, nome: string, fechamento: number, vencimento: number) => ({
  id,
  familiaId: 'f1',
  nome,
  tipo: 'credito' as const,
  dataFechamento: fechamento,
  dataVencimento: vencimento,
  usuarioDonoId: 'u-Leo',
  ativo: true,
  criadoEm: '2026-01-01',
});

const LEO = pessoaDoLazer('Leo', '100.00', false, {
  desconto: '60.00',
  disponivel: '40.00',
  compras: [compraDeLazer()],
});
const ANA = pessoaDoLazer('Ana', '80.00');

const plano = (mes = '2026-11', pessoas = [LEO, ANA], lazer = {}) =>
  planoDoMes({ mes, pessoas, receitas: passoDoPlano([]), lazer });

const montar = (mes = '2026-11') =>
  renderPagina(<PassoLazerPage familiaId="f1" mes={mes} />, `/planejar/passo/lazer?mes=${mes}`);

const cartaoDe = async (nome: string) =>
  (await screen.findByRole('heading', { name: nome })).closest('section') as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 16, 12));
  vi.mocked(planoMesService.obter).mockImplementation(async (mes) => plano(mes));
  vi.mocked(planoMesService.liberarLazer).mockResolvedValue([]);
  vi.mocked(planoMesService.desfazerLazer).mockResolvedValue(undefined);
  vi.mocked(planoMesService.definirDireito).mockResolvedValue({ usuarioId: 'u-Leo', direito: '1' });
  vi.mocked(familiaService.listarMembros).mockResolvedValue({ membros: [...membros] });
  vi.mocked(metodoPagamentoService.listar).mockResolvedValue({
    metodosPagamento: [cartao('c-nubank', 'Nubank', 25, 5)],
  });
  useAuthSessionStore.setState({ accessToken: TOKEN_DO_LEO, familiaIdAtiva: 'f1' });
  useMembrosStore.getState().reset();
  useMetodoPagamentoStore.setState({ metodos: [], carregando: false, erro: null });
  useTransacaoStore.setState({ versao: 0 });
  useAvisoStore.setState({ aviso: null });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('PassoLazerPage > tela', () => {
  it('cabeçalho "Lazer de cada um", "Passo 4 de 4" e voltar para o Planejar do mesmo mês', async () => {
    montar();
    expect(screen.getByRole('heading', { level: 1, name: 'Lazer de cada um' })).toBeInTheDocument();
    expect(screen.getByText('Passo 4 de 4')).toBeInTheDocument();
    await cartaoDe('Leo');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByTestId('sonda-local')).toHaveTextContent(/^\/planejar\?mes=2026-11$/);
  });

  it('a frase de regra e a nota dizem o mês da fatura e o que o desconto soma', async () => {
    montar();
    await cartaoDe('Leo');
    expect(
      screen.getByText(
        'O direito de cada um no mês, menos o lazer que já entrou na fatura do cartão que vence em novembro.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'O desconto soma os lançamentos da categoria Lazer que cada pessoa fez no cartão.',
      ),
    ).toBeInTheDocument();
  });

  it('um cartão por pessoa, cada um só com as compras dela, sem "Da família"', async () => {
    montar();
    const leo = await cartaoDe('Leo');
    const ana = await cartaoDe('Ana');
    expect(within(leo).getByText(/Cinema/)).toBeInTheDocument();
    expect(within(ana).queryByText(/Cinema/)).not.toBeInTheDocument();
    expect(within(ana).getByText('nenhum')).toBeInTheDocument();
    expect(screen.queryByText('Da família')).not.toBeInTheDocument();
  });

  it('o rótulo da fatura usa o vencimento do cartão da compra', async () => {
    montar();
    const leo = await cartaoDe('Leo');
    await waitFor(() =>
      expect(within(leo).getByText('Lazer na fatura que vence em 05/11')).toBeInTheDocument(),
    );
  });

  it('carregando e erro com "Tentar de novo"', async () => {
    vi.mocked(planoMesService.obter).mockRejectedValueOnce(new Error('rede'));
    montar();
    expect(screen.getByText('Carregando o plano...')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o plano do mês.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await cartaoDe('Leo')).toBeInTheDocument();
  });
});

describe('PassoLazerPage > avisos', () => {
  it('cartão sem dias avisa e leva a Métodos de pagamento', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano('2026-11', [LEO], { cartoesSemDias: [{ id: 'c-x', nome: 'Inter' }] }),
    );
    montar();
    await cartaoDe('Leo');
    expect(
      screen.getByText(
        'O cartão Inter está sem dia de fechamento ou de vencimento: as compras dele contam no próprio mês',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Métodos de pagamento' })).toHaveAttribute(
      'href',
      '/mais/metodos-pagamento',
    );
  });

  it('sem categoria de lazer avisa e trava o "Confirmar lazer" com o motivo', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano('2026-11', [LEO], { categoriaLazerConfigurada: false }),
    );
    montar();
    await cartaoDe('Leo');
    expect(screen.getByText('A família não tem uma categoria de Lazer ativa')).toBeInTheDocument();
    const botao = screen.getByRole('button', { name: 'Confirmar lazer' });
    expect(botao).toBeDisabled();
    expect(botao).toHaveAccessibleDescription(/categoria de Lazer/);
  });
});

describe('PassoLazerPage > falha ao carregar os membros', () => {
  it('avisa e oferece "Tentar de novo" em vez de tratar a falha como "não sou admin"', async () => {
    vi.mocked(familiaService.listarMembros).mockRejectedValueOnce(new Error('429'));
    montar();
    await cartaoDe('Leo');
    const aviso = await screen.findByText('Não foi possível carregar a lista de pessoas.');
    expect(aviso).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar direito/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(
      await screen.findByRole('button', { name: 'Editar direito de Leo' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Não foi possível carregar a lista de pessoas.'),
    ).not.toBeInTheDocument();
  });
});

describe('PassoLazerPage > direito', () => {
  it('o admin edita o direito pelo painel e a tela recarrega', async () => {
    montar();
    const leo = await cartaoDe('Leo');
    await waitFor(() =>
      expect(
        within(leo).getByRole('button', { name: 'Editar direito de Leo' }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(within(leo).getByRole('button', { name: 'Editar direito de Leo' }));
    fireEvent.change(screen.getByLabelText('Direito do mês'), { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(planoMesService.definirDireito).toHaveBeenCalledWith('u-Leo', '200.00', 'f1'),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(useTransacaoStore.getState().versao).toBe(1);
  });

  it('quem não é admin não vê o botão de editar', async () => {
    useAuthSessionStore.setState({ accessToken: TOKEN_DA_ANA });
    montar();
    await cartaoDe('Leo');
    await waitFor(() => expect(useMembrosStore.getState().membros).toHaveLength(2));
    expect(screen.queryByRole('button', { name: /Editar direito/ })).not.toBeInTheDocument();
  });

  it('a falha ao salvar mantém o painel aberto com o erro', async () => {
    vi.mocked(planoMesService.definirDireito).mockRejectedValue(new Error('x'));
    montar();
    const leo = await cartaoDe('Leo');
    fireEvent.click(await within(leo).findByRole('button', { name: 'Editar direito de Leo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('PassoLazerPage > confirmar lazer', () => {
  it('o rodapé soma o disponível de quem falta, inclusive quem tem zero', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano('2026-11', [LEO, pessoaDoLazer('Ana', '0.00')]),
    );
    montar();
    await cartaoDe('Leo');
    expect(screen.getByText('Total a liberar · 2 pessoas')).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s40,00$/, { selector: 'p.text-lg' })).toBeInTheDocument();
  });

  it('envia todos os que faltam em um POST só, mesmo com dois toques', async () => {
    montar();
    await cartaoDe('Leo');
    const botao = screen.getByRole('button', { name: 'Confirmar lazer' });
    fireEvent.click(botao);
    fireEvent.click(botao);
    await waitFor(() => expect(planoMesService.liberarLazer).toHaveBeenCalledTimes(1));
    expect(planoMesService.liberarLazer).toHaveBeenCalledWith(
      '2026-11',
      ['u-Leo', 'u-Ana'],
      'f1',
      expect.any(String),
    );
    await waitFor(() => expect(useTransacaoStore.getState().versao).toBe(1));
  });

  it('quem já tem liberação não vai no envio; com todos liberados o rodapé some', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano('2026-11', [pessoaDoLazer('Leo', '100.00', true), ANA]),
    );
    montar();
    await cartaoDe('Leo');
    expect(screen.getByText('Total a liberar · 1 pessoa')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar lazer' }));
    await waitFor(() =>
      expect(planoMesService.liberarLazer).toHaveBeenCalledWith(
        '2026-11',
        ['u-Ana'],
        'f1',
        expect.any(String),
      ),
    );
  });

  it('todos liberados: sem rodapé', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano('2026-11', [pessoaDoLazer('Leo', '100.00', true), pessoaDoLazer('Ana', '80.00', true)]),
    );
    montar();
    await cartaoDe('Leo');
    expect(screen.queryByRole('button', { name: 'Confirmar lazer' })).not.toBeInTheDocument();
  });

  it('a falha mostra o erro e mantém o botão para tentar de novo', async () => {
    vi.mocked(planoMesService.liberarLazer).mockRejectedValue(new Error('x'));
    montar();
    await cartaoDe('Leo');
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar lazer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir');
    expect(screen.getByRole('button', { name: 'Confirmar lazer' })).toBeEnabled();
  });
});

describe('PassoLazerPage > refazer e desfazer', () => {
  beforeEach(() => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano('2026-11', [pessoaDoLazer('Leo', '100.00', true), ANA]),
    );
  });

  it('Refazer envia só aquela pessoa', async () => {
    montar();
    const leo = await cartaoDe('Leo');
    fireEvent.click(within(leo).getByRole('button', { name: 'Refazer o lazer de Leo' }));
    await waitFor(() =>
      expect(planoMesService.liberarLazer).toHaveBeenCalledWith(
        '2026-11',
        ['u-Leo'],
        'f1',
        expect.any(String),
      ),
    );
  });

  it('Desfazer pede confirmação em painel e Cancelar não desfaz', async () => {
    montar();
    const leo = await cartaoDe('Leo');
    fireEvent.click(within(leo).getByRole('button', { name: 'Desfazer o lazer de Leo' }));
    expect(screen.getByRole('dialog', { name: 'Desfazer o lazer de Leo?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(planoMesService.desfazerLazer).not.toHaveBeenCalled();
  });

  it('confirmar o desfazer chama a API com a pessoa e o mês e fecha o painel', async () => {
    montar();
    const leo = await cartaoDe('Leo');
    fireEvent.click(within(leo).getByRole('button', { name: 'Desfazer o lazer de Leo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    await waitFor(() =>
      expect(planoMesService.desfazerLazer).toHaveBeenCalledWith('u-Leo', '2026-11', 'f1'),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('PassoLazerPage > desfazer que outra pessoa já fez', () => {
  it('fecha o painel, devolve o foco ao botão e mostra a mensagem fora dele, com o plano recarregado', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano('2026-11', [pessoaDoLazer('Leo', '100.00', true), ANA]),
    );
    vi.mocked(planoMesService.desfazerLazer).mockRejectedValue(
      new ApiError(404, 'x', undefined, 'LIBERACAO_NAO_ENCONTRADA'),
    );
    montar();
    const leo = await cartaoDe('Leo');
    const origem = within(leo).getByRole('button', { name: 'Desfazer o lazer de Leo' });
    origem.focus();
    fireEvent.click(origem);
    const chamadasAntes = vi.mocked(planoMesService.obter).mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent('O lazer de Leo já tinha sido desfeito.');
    await waitFor(() =>
      expect(vi.mocked(planoMesService.obter).mock.calls.length).toBeGreaterThan(chamadasAntes),
    );
    await waitFor(() => expect(origem).toHaveFocus());
  });
});

describe('PassoLazerPage > mês gravável pelo fuso de São Paulo', () => {
  const tzOriginal = process.env.TZ;
  afterEach(() => {
    process.env.TZ = tzOriginal;
  });

  it('aparelho em UTC na virada: novembro (o corrente da API) escreve e dezembro só informa', async () => {
    process.env.TZ = 'UTC';
    vi.setSystemTime(new Date('2026-12-01T01:00:00Z'));
    montar('2026-11');
    await cartaoDe('Leo');
    expect(screen.getByRole('button', { name: 'Confirmar lazer' })).toBeInTheDocument();
    cleanup();

    montar('2026-12');
    await cartaoDe('Leo');
    expect(screen.queryByRole('button', { name: 'Confirmar lazer' })).not.toBeInTheDocument();
    expect(screen.getByText('Só o mês corrente pode liberar o lazer.')).toBeInTheDocument();
  });
});

describe('PassoLazerPage > mês que não é o corrente', () => {
  it.each([
    ['passado', '2026-10'],
    ['seguinte', '2026-12'],
  ])('mês %s é só leitura: sem rodapé, sem editar e com a frase de regra', async (_nome, mes) => {
    vi.mocked(planoMesService.obter).mockImplementation(async (m) =>
      plano(m, [pessoaDoLazer('Leo', '100.00', true), ANA]),
    );
    montar(mes);
    await cartaoDe('Leo');
    await waitFor(() => expect(useMembrosStore.getState().membros).toHaveLength(2));
    expect(screen.getByText('Só o mês corrente pode liberar o lazer.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmar lazer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar direito/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Refazer/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Desfazer/ })).not.toBeInTheDocument();
  });
});
