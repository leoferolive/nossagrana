import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ReguaDoMes } from './regua-do-mes';

afterEach(cleanup);

const base = {
  mes: '2026-11',
  hoje: '2026-11-14',
  receitas: '5000.00',
  despesas: '3100.00',
  cartoes: [{ id: 'c1', nome: 'Nubank', dataFechamento: 25, dataVencimento: 5 }],
};

describe('ReguaDoMes', () => {
  it('expõe o resumo no nome da régua e esconde as marcas', () => {
    render(<ReguaDoMes {...base} />);
    const regua = screen.getByRole('img', {
      name: 'Saiu 62% do que entrou; hoje é o dia 14 de 30 do mês; Dia 25 fecha o Nubank',
    });
    expect(regua.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it('mostra a legenda do dia, do gasto e do próximo fechamento', () => {
    render(<ReguaDoMes {...base} />);
    expect(screen.getByText('Hoje, dia 14 de 30')).toBeInTheDocument();
    expect(screen.getByText('Saiu 62% do que entrou')).toBeInTheDocument();
    expect(screen.getByText('Dia 25 fecha o Nubank')).toBeInTheDocument();
  });

  it('desenha uma marca por dia e preenche a barra pela porcentagem', () => {
    const { container } = render(<ReguaDoMes {...base} />);
    expect(container.querySelectorAll('.flex-1.rounded-full')).toHaveLength(30);
    expect(container.querySelector<HTMLElement>('.bg-warning-fill')?.style.width).toBe('62%');
  });

  it('sem receitas mostra a barra vazia e o aviso na legenda', () => {
    const { container } = render(<ReguaDoMes {...base} receitas="0.00" />);
    expect(screen.getByText('Sem receitas lançadas')).toBeInTheDocument();
    expect(container.querySelector<HTMLElement>('.bg-warning-fill')?.style.width).toBe('0%');
  });

  it('mês passado diz que fechou, sem "hoje" nem fechamento', () => {
    const { container } = render(<ReguaDoMes {...base} hoje="2026-12-05" />);
    expect(screen.getByText('Novembro fechado')).toBeInTheDocument();
    expect(screen.queryByText(/fecha o/)).not.toBeInTheDocument();
    expect(container.querySelector('.bg-success')).toBeNull();
  });

  it('fechamento hoje: a marca de hoje ganha o anel azul e a legenda diz "Hoje fecha"', () => {
    const { container } = render(
      <ReguaDoMes
        {...base}
        cartoes={[{ id: 'c1', nome: 'Nubank', dataFechamento: 14, dataVencimento: 5 }]}
      />,
    );
    const hoje = container.querySelector('.bg-success');
    expect(hoje).toHaveClass('ring-2', 'ring-info');
    expect(screen.getByText('Hoje fecha o Nubank')).toBeInTheDocument();
  });

  it('com o resumo em erro: sem barra nem porcentagem, mas com marcas, dia e fechamento', () => {
    const { container } = render(<ReguaDoMes {...base} receitas={null} despesas={null} />);
    expect(container.querySelector('.bg-regua-trilho')).toBeNull();
    expect(container.querySelectorAll('.flex-1.rounded-full')).toHaveLength(30);
    expect(screen.getByText('Hoje, dia 14 de 30')).toBeInTheDocument();
    expect(screen.getByText('Dia 25 fecha o Nubank')).toBeInTheDocument();
    expect(screen.queryByText(/Saiu/)).not.toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Hoje é o dia 14 de 30 do mês; Dia 25 fecha o Nubank' }),
    ).toBeInTheDocument();
  });
});
