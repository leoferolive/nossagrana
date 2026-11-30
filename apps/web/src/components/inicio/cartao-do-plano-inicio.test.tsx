import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { itemDoPlano, passoDoPlano, pessoaDoLazer, planoDoMes } from '../../test/fabricas-plano';
import { renderPagina } from '../../test/render-pagina';

import { CartaoDoPlanoInicio } from './cartao-do-plano-inicio';

afterEach(cleanup);

const dois = (lancados: number) =>
  passoDoPlano(
    [
      itemDoPlano('A', { valorLancado: lancados > 0 ? '100.00' : null }),
      itemDoPlano('B', { valorLancado: lancados > 1 ? '100.00' : null }),
    ],
    '200.00',
  );

const planoMeioPronto = () =>
  planoDoMes({
    receitas: dois(2),
    contasFixas: dois(1),
    cofrinhos: dois(0),
    pessoas: [pessoaDoLazer('Ana', '300.00')],
  });

const mostrar = (props: Partial<Parameters<typeof CartaoDoPlanoInicio>[0]> = {}) =>
  renderPagina(
    <CartaoDoPlanoInicio
      mes="2026-11"
      plano={planoMeioPronto()}
      carregando={false}
      erro={null}
      somenteInformar={false}
      onTentarDeNovo={vi.fn()}
      {...props}
    />,
  );

describe('CartaoDoPlanoInicio', () => {
  it('título com o mês e quantos passos estão prontos', () => {
    mostrar();
    expect(screen.getByRole('heading', { name: 'Plano de novembro' })).toBeInTheDocument();
    expect(screen.getByText('1 de 4 prontos')).toBeInTheDocument();
  });

  it('uma linha por passo, sem a sobra nem o "Continuar"', () => {
    mostrar();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.queryByText('Sobra do plano')).not.toBeInTheDocument();
    expect(screen.queryByText(/Continuar/)).not.toBeInTheDocument();
    expect(screen.getByText('1 de 2 lançadas')).toBeInTheDocument();
  });

  it('cada linha leva à tela do passo no mês da pílula, e a em andamento é a destacada', () => {
    mostrar({ mes: '2026-10', plano: { ...planoMeioPronto(), mes: '2026-10' } });
    expect(screen.getByRole('link', { name: /Contas fixas/ })).toHaveAttribute(
      'href',
      '/planejar/passo/contas-fixas?mes=2026-10',
    );
    expect(screen.getByRole('link', { name: /Lazer de cada um/ })).toHaveAttribute(
      'href',
      '/planejar/passo/lazer?mes=2026-10',
    );
    const emAndamento = screen.getByRole('link', { name: /Contas fixas/ }).closest('li');
    expect(emAndamento).toHaveClass('bg-accent-soft');
    expect(screen.getByRole('link', { name: /Receitas/ }).closest('li')).not.toHaveClass(
      'bg-accent-soft',
    );
  });

  it('mês passado: sem destaque nem link', () => {
    mostrar({ somenteInformar: true });
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('listitem').some((li) => li.classList.contains('bg-accent-soft')),
    ).toBe(false);
  });

  it('carregando pela primeira vez mostra um esqueleto', () => {
    mostrar({ plano: null, carregando: true });
    expect(screen.getByRole('status', { name: 'Carregando o plano' })).toBeInTheDocument();
  });

  it('falha mostra a mensagem com "Tentar de novo", sem derrubar o título', () => {
    const onTentarDeNovo = vi.fn();
    mostrar({ plano: null, erro: 'Não foi possível carregar o plano do mês.', onTentarDeNovo });
    expect(screen.getByRole('heading', { name: 'Plano de novembro' })).toBeInTheDocument();
    expect(screen.getByText('Não foi possível carregar o plano')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onTentarDeNovo).toHaveBeenCalled();
  });
});
