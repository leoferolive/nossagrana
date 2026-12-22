import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SaldoDoMes } from './saldo-do-mes';

afterEach(cleanup);

const resumo = (saldo: string, totalReceitas = '5000.00', totalDespesas = '3000.00') => ({
  mesReferencia: '2026-11',
  totalReceitas,
  totalDespesas,
  saldo,
  mesAnterior: null,
});

const mostrar = (props: Partial<Parameters<typeof SaldoDoMes>[0]> = {}) =>
  render(
    <SaldoDoMes
      mes="2026-11"
      resumo={resumo('2000.00')}
      erro={null}
      onTentarDeNovo={vi.fn()}
      {...props}
    />,
  );

describe('SaldoDoMes', () => {
  it('mostra o rótulo, o saldo e a linha de apoio', () => {
    mostrar();
    expect(screen.getByText('Saldo de novembro')).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s*2\.000,00$/)).toHaveClass('text-text');
    expect(screen.getByText(/Entrou R\$\s*5\.000,00/)).toHaveClass('text-success');
    expect(screen.getByText(/saiu R\$\s*3\.000,00/)).toHaveClass('text-text');
  });

  it('saldo negativo usa o "−" (U+2212) e a cor de alerta', () => {
    mostrar({ resumo: resumo('-350.50', '1000.00', '1350.50') });
    const saldo = screen.getByText(/^−R\$\s*350,50$/);
    expect(saldo).toHaveClass('text-danger');
  });

  it('saldo zero não leva sinal', () => {
    mostrar({ resumo: resumo('0.00', '0.00', '0.00') });
    expect(screen.getByText(/^R\$\s*0,00$/)).toBeInTheDocument();
  });

  it('enquanto o resumo não chega mostra um esqueleto, sem valores', () => {
    mostrar({ resumo: null });
    expect(screen.getByRole('status', { name: 'Carregando o saldo' })).toBeInTheDocument();
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument();
  });

  it('com erro mostra a mensagem e "Tentar de novo"', () => {
    const onTentarDeNovo = vi.fn();
    mostrar({ resumo: null, erro: 'Não foi possível carregar o saldo', onTentarDeNovo });
    expect(screen.getByText('Não foi possível carregar o saldo')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onTentarDeNovo).toHaveBeenCalled();
  });

  it('o erro vale mesmo com um resumo antigo na mão', () => {
    mostrar({ erro: 'Não foi possível carregar o saldo' });
    expect(screen.queryByText(/2\.000,00/)).not.toBeInTheDocument();
  });
});
