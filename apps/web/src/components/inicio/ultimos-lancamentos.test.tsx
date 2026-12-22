import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { transacaoDeTeste } from '../../test/fabricas-transacao';
import { renderPagina } from '../../test/render-pagina';
import { ExtratoContexto, type DadosDoExtrato } from '../extrato/extrato-contexto';

import { UltimosLancamentos } from './ultimos-lancamentos';

afterEach(cleanup);

const dados = (onAbrir = vi.fn()): DadosDoExtrato => ({
  nomeDaCategoria: () => 'Mercado',
  nomeDoMetodo: () => null,
  rotuloDoLazer: () => null,
  onAbrir,
});

const mostrar = (
  props: Partial<Parameters<typeof UltimosLancamentos>[0]> = {},
  contexto = dados(),
) =>
  renderPagina(
    <ExtratoContexto.Provider value={contexto}>
      <UltimosLancamentos
        mes="2026-11"
        transacoes={[]}
        carregando={false}
        falhou={false}
        onTentarDeNovo={vi.fn()}
        {...props}
      />
    </ExtratoContexto.Provider>,
  );

describe('UltimosLancamentos', () => {
  it('mostra os dois mais recentes (data, depois criação) e o link "Ver extrato" do mesmo mês', () => {
    mostrar({
      transacoes: [
        transacaoDeTeste({ id: 'a', descricao: 'Antigo', data: '2026-11-02' }),
        transacaoDeTeste({
          id: 'b',
          descricao: 'Ontem cedo',
          data: '2026-11-09',
          criadoEm: '2026-11-09T08:00:00Z',
        }),
        transacaoDeTeste({
          id: 'c',
          descricao: 'Ontem tarde',
          data: '2026-11-09',
          criadoEm: '2026-11-09T18:00:00Z',
        }),
        transacaoDeTeste({ id: 'd', descricao: 'Hoje', data: '2026-11-10' }),
      ],
    });
    expect(screen.getByRole('heading', { name: 'Últimos lançamentos' })).toBeInTheDocument();
    const linhas = within(screen.getByRole('list'))
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label'));
    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toMatch(/^Hoje,/);
    expect(linhas[1]).toMatch(/^Ontem tarde,/);
    expect(screen.getByRole('link', { name: 'Ver extrato' })).toHaveAttribute(
      'href',
      '/extrato?mes=2026-11',
    );
  });

  it('tocar numa linha abre a edição, como no Extrato', () => {
    const onAbrir = vi.fn();
    const t = transacaoDeTeste({ descricao: 'Feira' });
    mostrar({ transacoes: [t] }, dados(onAbrir));
    fireEvent.click(screen.getByRole('button', { name: /^Feira,/ }));
    expect(onAbrir).toHaveBeenCalledWith(t);
  });

  it('mês sem lançamentos', () => {
    mostrar();
    expect(screen.getByText('Nenhum lançamento em novembro')).toBeInTheDocument();
  });

  it('carregando mostra um esqueleto em vez da lista vazia', () => {
    mostrar({ carregando: true });
    expect(screen.getByRole('status', { name: 'Carregando os lançamentos' })).toBeInTheDocument();
    expect(screen.queryByText(/Nenhum lançamento/)).not.toBeInTheDocument();
  });

  it('já com lançamentos, a recarga não troca a lista pelo esqueleto', () => {
    mostrar({ carregando: true, transacoes: [transacaoDeTeste({ descricao: 'Feira' })] });
    expect(screen.getByRole('button', { name: /^Feira,/ })).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Carregando os lançamentos' })).toBeNull();
  });

  it('falha mostra a mensagem com "Tentar de novo"', () => {
    const onTentarDeNovo = vi.fn();
    mostrar({ falhou: true, onTentarDeNovo });
    expect(screen.getByText('Não foi possível carregar os lançamentos')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onTentarDeNovo).toHaveBeenCalled();
  });
});
