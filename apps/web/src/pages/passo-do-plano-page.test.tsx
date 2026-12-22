import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { planoMesService } from '../services/plano-mes.service';
import { templateTransacaoService } from '../services/template-transacao.service';
import { useAvisoStore } from '../stores/aviso.store';
import { useTransacaoStore } from '../stores/transacao.store';
import { itemDoPlano, passoDoPlano, planoDoMes } from '../test/fabricas-plano';
import { renderPagina } from '../test/render-pagina';
import type { ChaveDoPasso } from '../routes/caminhos';

import { PassoDoPlanoPage } from './passo-do-plano-page';

vi.mock('../services/plano-mes.service', () => ({ planoMesService: { obter: vi.fn() } }));
vi.mock('../services/template-transacao.service', () => ({
  templateTransacaoService: { listar: vi.fn(), aplicar: vi.fn() },
}));
// O gerenciador de modelos tem testes próprios: aqui basta saber que abre e fecha.
vi.mock('../components/templates-gerenciar-modal', () => ({
  TemplatesGerenciarModal: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <div role="dialog" aria-label="Modelos">
        <button type="button" onClick={onClose}>
          Fechar modelos
        </button>
      </div>
    ) : null,
}));

const CONTAS = passoDoPlano(
  [
    itemDoPlano('Aluguel', { valorLancado: '1500.00' }),
    itemDoPlano('Luz', { valorPadrao: '120.50' }),
    itemDoPlano('Internet', { valorPadrao: '100.00' }),
    itemDoPlano('Gás'),
  ],
  '1720.50',
);

const plano = (mes = '2026-11', contasFixas = CONTAS) => planoDoMes({ mes, contasFixas });

const montar = (passo: ChaveDoPasso = 'contas-fixas', mes = '2026-11') =>
  renderPagina(
    <PassoDoPlanoPage familiaId="f1" passo={passo} mes={mes} />,
    `/planejar/passo/${passo}?mes=${mes}`,
  );

const campo = (nome: string) => screen.findByLabelText(nome);
const digitar = async (nome: string, valor: string) =>
  fireEvent.change(await campo(nome), { target: { value: valor } });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 16, 12));
  vi.mocked(planoMesService.obter).mockImplementation(async (mes) => plano(mes));
  vi.mocked(templateTransacaoService.listar).mockResolvedValue({ templates: [] });
  vi.mocked(templateTransacaoService.aplicar).mockResolvedValue({
    transacoesCriadas: 1,
    aportesCriados: 0,
    total: 1,
  });
  useTransacaoStore.setState({ versao: 0 });
  useAvisoStore.setState({ aviso: null });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('PassoDoPlanoPage > cabeçalho', () => {
  it.each([
    ['receitas', 'Receitas', 'Passo 1 de 4'],
    ['contas-fixas', 'Contas fixas', 'Passo 2 de 4'],
    ['cofrinhos', 'Cofrinhos', 'Passo 3 de 4'],
  ] as const)('o passo %s mostra o título e "%s"', async (passo, titulo, numero) => {
    montar(passo);
    expect(screen.getByRole('heading', { level: 1, name: titulo })).toBeInTheDocument();
    expect(screen.getByText(numero)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText('Carregando o plano...')).not.toBeInTheDocument(),
    );
  });

  it('o voltar de link direto vai para o Planejar', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByTestId('sonda-local')).toHaveTextContent(/^\/planejar\?mes=2026-11$/);
  });

  it('busca o plano do mês do endereço, não o corrente', async () => {
    montar('contas-fixas', '2026-10');
    await campo('Luz').catch(() => undefined);
    expect(planoMesService.obter).toHaveBeenCalledWith('2026-10', 'f1');
  });
});

describe('PassoDoPlanoPage > voltar ao mês do plano', () => {
  it('o voltar de link direto leva ao Planejar no mesmo mês', () => {
    montar('contas-fixas', '2026-10');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByTestId('sonda-local')).toHaveTextContent(/^\/planejar\?mes=2026-10$/);
  });
});

describe('PassoDoPlanoPage > o que falta lançar', () => {
  it('lista os itens pendentes com a contagem, cada um com campo e valor padrão como placeholder', async () => {
    montar();
    expect(await screen.findByText('Faltam lançar em novembro')).toBeInTheDocument();
    expect(screen.getByText('3 contas fixas')).toBeInTheDocument();
    expect(await campo('Luz')).toHaveAttribute('placeholder', '120,50');
    expect(await campo('Internet')).toHaveAttribute('placeholder', '100,00');
    expect(await campo('Gás')).toHaveAttribute('placeholder', '0,00');
    expect(screen.queryByLabelText('Aluguel')).not.toBeInTheDocument();
  });

  it('os campos começam vazios', async () => {
    montar();
    expect(await campo('Luz')).toHaveValue('');
  });

  it('enquanto carrega, mostra o aviso', () => {
    vi.mocked(planoMesService.obter).mockReturnValue(new Promise(() => undefined));
    montar();
    expect(screen.getByText('Carregando o plano...')).toBeInTheDocument();
  });

  it('se o plano falha, avisa e oferece "Tentar de novo"', async () => {
    vi.mocked(planoMesService.obter).mockRejectedValueOnce(new Error('rede'));
    montar();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o plano do mês.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await campo('Luz')).toBeInTheDocument();
  });

  it('tudo lançado: diz isso e não mostra rodapé de lançar', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano(
        '2026-11',
        passoDoPlano([itemDoPlano('Aluguel', { valorLancado: '1500.00' })], '1500.00'),
      ),
    );
    montar();
    expect(await screen.findByText('Tudo lançado em novembro.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lançar' })).not.toBeInTheDocument();
  });
});

describe('PassoDoPlanoPage > já lançadas', () => {
  it('mostra a contagem, o total e uma linha por conta lançada', async () => {
    montar();
    const secao = (await screen.findByText('Já lançadas')).closest('section') as HTMLElement;
    expect(within(secao).getByText(/^1 · R\$\s1\.500,00$/)).toBeInTheDocument();
    const linha = within(secao).getByText('Aluguel').closest('li') as HTMLElement;
    expect(within(linha).getByText(/R\$\s1\.500,00/)).toBeInTheDocument();
    expect(linha).toHaveClass('min-h-11');
    expect(within(linha).getByRole('img', { name: 'Lançada' })).toBeInTheDocument();
  });

  it('não abre edição ao tocar (a resposta do plano não traz o id do lançamento)', async () => {
    montar();
    const linha = (await screen.findByText('Aluguel')).closest('li') as HTMLElement;
    expect(within(linha).queryByRole('button')).not.toBeInTheDocument();
    expect(within(linha).queryByRole('link')).not.toBeInTheDocument();
  });

  it('sem nenhuma lançada, a seção some', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(
      plano('2026-11', passoDoPlano([itemDoPlano('Luz', { valorPadrao: '1.00' })])),
    );
    montar();
    await campo('Luz');
    expect(screen.queryByText('Já lançadas')).not.toBeInTheDocument();
  });
});

describe('PassoDoPlanoPage > rodapé e lançar', () => {
  it('sem campo preenchido, mostra "0 contas preenchidas" e o botão desabilitado', async () => {
    montar();
    await campo('Luz');
    expect(screen.getByText('0 contas preenchidas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lançar' })).toBeDisabled();
  });

  it('o resumo conta os preenchidos e soma em pt-BR', async () => {
    montar();
    await digitar('Luz', '1.234,50');
    expect(screen.getByText('1 conta preenchida')).toBeInTheDocument();
    await digitar('Internet', '100');
    expect(screen.getByText('2 contas preenchidas')).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s1\.334,50$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lançar' })).toBeEnabled();
  });

  it('campo zerado ou ilegível não conta como preenchido', async () => {
    montar();
    await digitar('Luz', '0');
    await digitar('Internet', 'abc');
    expect(screen.getByText('0 contas preenchidas')).toBeInTheDocument();
    expect(screen.getByLabelText('Internet')).toHaveAttribute('aria-invalid', 'true');
  });

  it('lança o mês do endereço e só os campos preenchidos, com chave de idempotência', async () => {
    montar();
    await digitar('Luz', '130,40');
    await digitar('Gás', '0');
    fireEvent.click(screen.getByRole('button', { name: 'Lançar' }));
    await waitFor(() => expect(templateTransacaoService.aplicar).toHaveBeenCalledTimes(1));
    expect(templateTransacaoService.aplicar).toHaveBeenCalledWith(
      'f1',
      { mesReferencia: '2026-11', itens: [{ templateId: 'tpl-Luz', valor: '130.40' }] },
      expect.any(String),
    );
  });

  it('lança no mês do endereço, não no corrente (relógio em novembro, passo de dezembro)', async () => {
    montar('contas-fixas', '2026-12');
    await digitar('Luz', '10');
    fireEvent.click(screen.getByRole('button', { name: 'Lançar' }));
    await waitFor(() => expect(templateTransacaoService.aplicar).toHaveBeenCalledTimes(1));
    expect(vi.mocked(templateTransacaoService.aplicar).mock.calls[0]?.[1].mesReferencia).toBe(
      '2026-12',
    );
  });

  it('campo inválido trava o Lançar, explica o formato e não apaga nada', async () => {
    montar();
    await digitar('Luz', '130,40');
    await digitar('Gás', '12,345');
    const botao = screen.getByRole('button', { name: 'Lançar' });
    expect(botao).toBeDisabled();
    const mensagem = screen.getByText(/até 2 casas decimais/);
    expect(screen.getByLabelText('Gás')).toHaveAttribute('aria-describedby', mensagem.id);
    expect(screen.getByLabelText('Gás')).toHaveValue('12,345');
    expect(screen.getByLabelText('Luz')).toHaveValue('130,40');
    fireEvent.click(botao);
    expect(templateTransacaoService.aplicar).not.toHaveBeenCalled();
    await digitar('Gás', '12,34');
    expect(screen.queryByText(/até 2 casas decimais/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lançar' })).toBeEnabled();
  });

  it('o botão desabilitado aponta o motivo por aria-describedby', async () => {
    montar();
    await campo('Luz');
    const botao = screen.getByRole('button', { name: 'Lançar' });
    const motivo = document.getElementById(botao.getAttribute('aria-describedby') ?? '');
    expect(motivo).toHaveTextContent('Preencha ao menos um valor');
  });

  it('o que foi digitado durante a gravação sobrevive; só o que foi enviado sai', async () => {
    let concluir: () => void = () => undefined;
    vi.mocked(templateTransacaoService.aplicar).mockReturnValue(
      new Promise((resolve) => {
        concluir = () => resolve({ transacoesCriadas: 1, aportesCriados: 0, total: 1 });
      }),
    );
    montar();
    await digitar('Luz', '130,40');
    fireEvent.click(screen.getByRole('button', { name: 'Lançar' }));
    await digitar('Gás', '25');
    await act(async () => concluir());
    await waitFor(() => expect(screen.getByLabelText('Luz')).toHaveValue(''));
    expect(screen.getByLabelText('Gás')).toHaveValue('25');
  });

  it('lançar duas vezes rápido grava um lote só', async () => {
    let concluir: () => void = () => undefined;
    vi.mocked(templateTransacaoService.aplicar).mockReturnValue(
      new Promise((resolve) => {
        concluir = () => resolve({ transacoesCriadas: 1, aportesCriados: 0, total: 1 });
      }),
    );
    montar();
    await digitar('Luz', '130,40');
    const botao = screen.getByRole('button', { name: 'Lançar' });
    fireEvent.click(botao);
    fireEvent.click(botao);
    expect(templateTransacaoService.aplicar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Lançando...' })).toBeDisabled();
    await act(async () => concluir());
  });

  it('no sucesso recarrega o plano, sinaliza a mudança, avisa e limpa os campos', async () => {
    montar();
    await digitar('Luz', '130,40');
    fireEvent.click(screen.getByRole('button', { name: 'Lançar' }));
    await waitFor(() => expect(useAvisoStore.getState().aviso?.mensagem).toBe('1 conta lançada'));
    expect(useTransacaoStore.getState().versao).toBe(1);
    await waitFor(() => expect(planoMesService.obter).toHaveBeenCalledTimes(2));
    expect(await campo('Luz')).toHaveValue('');
  });

  it('avisa a quantidade no plural', async () => {
    montar();
    await digitar('Luz', '10');
    await digitar('Internet', '20');
    fireEvent.click(screen.getByRole('button', { name: 'Lançar' }));
    await waitFor(() => expect(useAvisoStore.getState().aviso?.mensagem).toBe('2 contas lançadas'));
  });

  it('na falha, mantém os valores digitados e mostra o erro', async () => {
    vi.mocked(templateTransacaoService.aplicar).mockRejectedValueOnce(new Error('rede'));
    montar();
    await digitar('Luz', '130,40');
    fireEvent.click(screen.getByRole('button', { name: 'Lançar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível lançar');
    expect(screen.getByLabelText('Luz')).toHaveValue('130,40');
    expect(useTransacaoStore.getState().versao).toBe(0);
    expect(screen.getByRole('button', { name: 'Lançar' })).toBeEnabled();
  });

  it('cada envio leva uma chave de idempotência nova', async () => {
    vi.mocked(templateTransacaoService.aplicar).mockRejectedValueOnce(new Error('rede'));
    montar();
    await digitar('Luz', '130,40');
    fireEvent.click(screen.getByRole('button', { name: 'Lançar' }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Lançar' }));
    await waitFor(() => expect(templateTransacaoService.aplicar).toHaveBeenCalledTimes(2));
    const [primeira, segunda] = vi
      .mocked(templateTransacaoService.aplicar)
      .mock.calls.map((chamada) => chamada[2]);
    expect(primeira).not.toBe(segunda);
  });
});

describe('PassoDoPlanoPage > mês passado', () => {
  it('mostra o que faltou e o que foi lançado, sem campos nem botão de lançar', async () => {
    montar('contas-fixas', '2026-10');
    expect(await screen.findByText('Faltam lançar em outubro')).toBeInTheDocument();
    expect(screen.getByText('Luz')).toBeInTheDocument();
    expect(screen.getByText('Aluguel')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /lançar$/i })).not.toBeInTheDocument();
  });
});

describe('PassoDoPlanoPage > modelos', () => {
  it('"Gerenciar modelos" abre o gerenciador depois de carregar os modelos', async () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: 'Gerenciar modelos' }));
    expect(await screen.findByRole('dialog', { name: 'Modelos' })).toBeInTheDocument();
    expect(templateTransacaoService.listar).toHaveBeenCalledWith('f1');
  });

  it('o botão Modelos tem alvo de 44px', async () => {
    montar();
    const botao = screen.getByRole('button', { name: 'Gerenciar modelos' });
    expect(botao).toHaveClass('min-h-11');
    expect(botao).toHaveTextContent('Gerenciar modelos');
    expect(botao.className).not.toMatch(/nowrap|truncate/);
    await campo('Luz');
  });

  it('o segmento do cabeçalho segue o estado do passo no plano, não a posição', async () => {
    // Vendo os cofrinhos (passo 3) com as contas fixas (passo 2) ainda em andamento.
    const { container } = montar('cofrinhos');
    await waitFor(() =>
      expect(screen.queryByText('Carregando o plano...')).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(container.querySelector('[data-segmento="2"]')).toHaveClass('bg-text'),
    );
    expect(container.querySelector('[data-segmento="1"]')).toHaveClass('bg-success');
    // Sem modelos de cofrinho o passo 3 conta como pronto, mesmo sendo o aberto.
    expect(container.querySelector('[data-segmento="3"]')).toHaveClass('bg-success');
  });

  it('ao fechar o gerenciador, recarrega o plano', async () => {
    montar();
    await campo('Luz');
    fireEvent.click(screen.getByRole('button', { name: 'Gerenciar modelos' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Fechar modelos' }));
    await waitFor(() => expect(planoMesService.obter).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('passo sem modelos: mensagem para criar modelos e a ação de gerenciar', async () => {
    vi.mocked(planoMesService.obter).mockResolvedValue(plano('2026-11', passoDoPlano([])));
    montar();
    expect(await screen.findByText(/Nenhum modelo de conta fixa/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerenciar modelos' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lançar' })).not.toBeInTheDocument();
  });
});
