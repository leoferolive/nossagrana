import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';

import { SondaDeRota } from '../../test/sonda-de-rota';

import type { EstadoDoPasso } from '../../utils/plano-mes';

import { CabecalhoDePasso } from './cabecalho-de-passo';

afterEach(cleanup);

const montar = (numero: 1 | 2 | 3 | 4 = 2, acao?: React.ReactNode, estados?: EstadoDoPasso[]) =>
  render(
    <MemoryRouter initialEntries={['/planejar/passo/contas-fixas']}>
      <CabecalhoDePasso
        titulo="Contas fixas"
        numero={numero}
        origem="/planejar"
        acao={acao}
        estados={estados}
      />
      <SondaDeRota />
    </MemoryRouter>,
  );

const segmentos = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-segmento]')).map((s) => s.className);

describe('CabecalhoDePasso', () => {
  it('mostra o título em 20/800 e "Passo N de 4" em 13/600 text-dim', () => {
    montar();
    expect(screen.getByRole('heading', { level: 1, name: 'Contas fixas' })).toHaveClass(
      'text-xl',
      'font-extrabold',
    );
    expect(screen.getByText('Passo 2 de 4')).toHaveClass(
      'text-[13px]',
      'font-semibold',
      'text-text-dim',
    );
  });

  it('voltar de 44x44 sem entrada anterior vai à origem do mapa', () => {
    montar();
    const voltar = screen.getByRole('button', { name: 'Voltar' });
    expect(voltar).toHaveClass('min-h-11', 'min-w-11');
    fireEvent.click(voltar);
    expect(screen.getByTestId('sonda-local')).toHaveTextContent(/^\/planejar$/);
  });

  it('quatro segmentos de 4px: pronto success, atual text, pendente border-strong', () => {
    const { container } = montar(3);
    const classes = segmentos(container);
    expect(classes).toHaveLength(4);
    expect(classes[0]).toMatch(/bg-success/);
    expect(classes[1]).toMatch(/bg-success/);
    expect(classes[2]).toMatch(/\bbg-text\b/);
    expect(classes[3]).toMatch(/bg-border-strong/);
    for (const classe of classes) expect(classe).toMatch(/\bh-1\b/);
  });

  it('mostra a ação à direita', () => {
    montar(1, <button type="button">Gerenciar modelos</button>);
    expect(screen.getByRole('button', { name: 'Gerenciar modelos' })).toBeInTheDocument();
  });

  it('com os estados do plano, o segmento segue o estado do passo, não a posição', () => {
    // Vendo o passo 1, já pronto, com o 2 em andamento e os demais pendentes.
    const { container } = montar(1, undefined, ['pronto', 'andamento', 'pendente', 'pendente']);
    const classes = segmentos(container);
    expect(classes[0]).toMatch(/bg-success/);
    expect(classes[1]).toMatch(/\bbg-text\b/);
    expect(classes[2]).toMatch(/bg-border-strong/);
    expect(classes[3]).toMatch(/bg-border-strong/);
  });
});
