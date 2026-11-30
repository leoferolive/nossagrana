import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderPagina } from '../../test/render-pagina';

import { AvisoDeLimite } from './aviso-de-limite';

afterEach(cleanup);

type Limite = Parameters<typeof AvisoDeLimite>[0]['limites'][number];

const limite = (
  nome: string,
  valorLimite: string,
  totalGasto: string,
  status: Limite['status'],
) => ({
  categoriaId: `c-${nome}`,
  categoriaNome: nome,
  valorLimite,
  totalGasto,
  percentual: 0,
  status,
});

const mostrar = (limites: Limite[], falhou = false, onTentarDeNovo = vi.fn(), mes = '2026-11') =>
  renderPagina(
    <AvisoDeLimite mes={mes} limites={limites} falhou={falhou} onTentarDeNovo={onTentarDeNovo} />,
  );

describe('AvisoDeLimite', () => {
  it('não aparece sem limite estourado', () => {
    mostrar([
      limite('Lazer', '300.00', '100.00', 'ok'),
      limite('Casa', '500.00', '450.00', 'warning'),
    ]);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('com um estourado diz a categoria e o excesso e leva a Limites por categoria', () => {
    mostrar([limite('Alimentação', '800.00', '1084.55', 'exceeded')]);
    const aviso = screen.getByRole('link', {
      name: /Alimentação passou do limite em R\$\s*284,55/,
    });
    expect(aviso).toHaveAttribute('href', '/planejar/limites?mes=2026-11');
  });

  it('com vários, abre pelo de maior excesso e conta os outros', () => {
    mostrar([
      limite('Lazer', '100.00', '150.00', 'exceeded'),
      limite('Alimentação', '800.00', '1084.55', 'exceeded'),
      limite('Casa', '100.00', '120.00', 'exceeded'),
      limite('Saúde', '100.00', '50.00', 'ok'),
    ]);
    expect(
      screen.getByRole('link', { name: 'Alimentação e mais 2 passaram do limite' }),
    ).toBeInTheDocument();
  });

  it('com dois, "e mais 1 passaram do limite"', () => {
    mostrar([
      limite('Lazer', '100.00', '150.00', 'exceeded'),
      limite('Casa', '100.00', '120.00', 'exceeded'),
    ]);
    expect(
      screen.getByRole('link', { name: 'Lazer e mais 1 passaram do limite' }),
    ).toBeInTheDocument();
  });

  it('tem altura de 48px', () => {
    mostrar([limite('Lazer', '100.00', '150.00', 'exceeded')]);
    expect(screen.getByRole('link')).toHaveClass('min-h-12');
  });

  it('falha ao carregar os limites mostra uma linha discreta com "Tentar de novo"', () => {
    const onTentarDeNovo = vi.fn();
    mostrar([], true, onTentarDeNovo);
    expect(screen.getByText('Não foi possível conferir os limites')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onTentarDeNovo).toHaveBeenCalled();
  });

  it('o link leva os limites ao mês da pílula', () => {
    mostrar([limite('Lazer', '100.00', '150.00', 'exceeded')], false, vi.fn(), '2026-09');
    expect(screen.getByRole('link')).toHaveAttribute('href', '/planejar/limites?mes=2026-09');
  });

  it('só conta excesso real em centavos, ignorando o status arredondado da API', () => {
    mostrar([
      limite('Quase', '1000.00', '999.60', 'exceeded'),
      limite('Igual', '1000.00', '1000.00', 'exceeded'),
    ]);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('um centavo acima do limite já é aviso, mesmo com outro status', () => {
    mostrar([limite('Casa', '1000.00', '1000.01', 'warning')]);
    expect(
      screen.getByRole('link', { name: /Casa passou do limite em R\$\s*0,01/ }),
    ).toBeInTheDocument();
  });

  it('os que não excedem de verdade não entram na contagem de "e mais N"', () => {
    mostrar([
      limite('Casa', '100.00', '150.00', 'exceeded'),
      limite('Igual', '100.00', '100.00', 'exceeded'),
    ]);
    expect(screen.getByRole('link', { name: /^Casa passou do limite em/ })).toBeInTheDocument();
  });
});
