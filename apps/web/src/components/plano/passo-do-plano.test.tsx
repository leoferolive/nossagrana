import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';

import { PassoDoPlano } from './passo-do-plano';

afterEach(cleanup);

const montar = (props: Partial<React.ComponentProps<typeof PassoDoPlano>> = {}) =>
  render(
    <MemoryRouter>
      <ul>
        <PassoDoPlano
          numero={2}
          titulo="Contas fixas"
          estado="pendente"
          situacao="3 de 5 lançadas"
          valor="−R$ 800,00"
          {...props}
        />
      </ul>
    </MemoryRouter>,
  );

describe('PassoDoPlano', () => {
  it('mostra título, situação e valor', () => {
    montar();
    const linha = screen.getByRole('listitem');
    expect(within(linha).getByText('Contas fixas')).toBeInTheDocument();
    expect(within(linha).getByText('3 de 5 lançadas')).toBeInTheDocument();
    expect(within(linha).getByText('−R$ 800,00')).toBeInTheDocument();
  });

  it('pronto: círculo success com check, sem número', () => {
    montar({ estado: 'pronto' });
    const marcador = screen.getByRole('img', { name: 'Pronto' });
    expect(marcador).toHaveClass('h-[26px]', 'w-[26px]', 'bg-success');
    expect(marcador).not.toHaveTextContent('2');
  });

  it('em andamento: anel de 2px success com o número e fundo accent-soft', () => {
    montar({ estado: 'andamento' });
    const marcador = screen.getByRole('img', { name: 'Em andamento' });
    expect(marcador).toHaveClass('border-2', 'border-success');
    expect(marcador).toHaveTextContent('2');
    expect(screen.getByRole('listitem')).toHaveClass('bg-accent-soft');
  });

  it('pendente: anel de 2px cinza com o número, sem o fundo de andamento', () => {
    montar({ estado: 'pendente' });
    const marcador = screen.getByRole('img', { name: 'Pendente' });
    expect(marcador).toHaveClass('border-2', 'border-border-strong');
    expect(marcador).toHaveTextContent('2');
    expect(screen.getByRole('listitem')).not.toHaveClass('bg-accent-soft');
  });

  it('com destino, a linha é um link de pelo menos 48px', () => {
    montar({ destino: '/planejar/passo/contas-fixas?mes=2026-11' });
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/planejar/passo/contas-fixas?mes=2026-11');
    expect(link).toHaveClass('min-h-12', 'py-1.5');
  });

  it('sem destino, a linha não é link', () => {
    montar();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('o valor de receita fica em success e o de desconto em text', () => {
    montar({ valor: 'R$ 5.000,00', tom: 'receita' });
    expect(screen.getByText('R$ 5.000,00')).toHaveClass('text-success');
    cleanup();
    montar({ valor: '−R$ 10,00' });
    expect(screen.getByText('−R$ 10,00')).toHaveClass('text-text');
  });
});
