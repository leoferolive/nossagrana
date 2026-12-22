import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderPagina } from '../../test/render-pagina';

import { TopoDoInicio } from './topo-do-inicio';

afterEach(cleanup);

const topo = (nome: string | null, onMesChange = vi.fn()) =>
  renderPagina(<TopoDoInicio nomeDaFamilia={nome} mes="2026-10" onMesChange={onMesChange} />);

describe('TopoDoInicio', () => {
  it('mostra o nome da família com as iniciais e leva ao seletor de famílias', () => {
    topo('Família Silva');
    const botao = screen.getByRole('link', { name: 'Família Silva, trocar de família' });
    expect(botao).toHaveAttribute('href', '/familias');
    expect(screen.getByText('FS')).toBeInTheDocument();
    expect(screen.getByText('Família Silva')).toBeInTheDocument();
  });

  it('nome de uma palavra só gera uma inicial', () => {
    topo('silva');
    expect(screen.getByText('S')).toBeInTheDocument();
  });

  it('sem nome ainda, só o avatar genérico e o link continua', () => {
    topo(null);
    const link = screen.getByRole('link', { name: 'Trocar de família' });
    expect(link).toHaveAttribute('href', '/familias');
    expect(link).not.toHaveTextContent(/\S/);
  });

  it('a pílula de mês troca o mês', () => {
    const onMesChange = vi.fn();
    topo('Silva', onMesChange);
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(onMesChange).toHaveBeenCalledWith('2026-09');
  });

  it('traz o título "Início" só para leitor de tela', () => {
    topo('Silva');
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toHaveClass('sr-only');
  });

  it('a pílula usa o mês curto e não quebra linha; o botão da família ocupa o que sobra', () => {
    topo('Casa Verde');
    const rotulo = screen.getByText('out. 2026');
    expect(rotulo).toHaveClass('whitespace-nowrap');
    expect(screen.getByRole('link', { name: /trocar de família/ })).toHaveClass('flex-1');
  });
});
