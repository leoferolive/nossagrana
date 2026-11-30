import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ChipsDeLazer } from './chips-de-lazer';

afterEach(cleanup);

const MEMBROS = [
  { usuarioId: 'u-ana', nome: 'Ana' },
  { usuarioId: 'u-leo', nome: 'Leo' },
  { usuarioId: 'u-bia', nome: 'Bia' },
];

const montar = (props: Partial<React.ComponentProps<typeof ChipsDeLazer>> = {}) => {
  const onEscolher = vi.fn();
  render(
    <ChipsDeLazer
      membros={MEMBROS}
      usuarioId="u-leo"
      selecionadoId="u-leo"
      onEscolher={onEscolher}
      {...props}
    />,
  );
  return onEscolher;
};

const nomes = () =>
  within(screen.getByRole('group', { name: 'Lazer de quem' }))
    .getAllByRole('button')
    .map((b) => b.textContent);

describe('ChipsDeLazer', () => {
  it('põe quem está logado primeiro, como "Eu", depois os outros membros e "Da família"', () => {
    montar();
    expect(nomes()).toEqual(['Eu', 'Ana', 'Bia', 'Da família']);
  });

  it('marca o escolhido com aria-pressed', () => {
    montar({ selecionadoId: 'u-ana' });
    expect(screen.getByRole('button', { name: 'Ana' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Eu' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('"Da família" é o chip de quem não desconta de ninguém', () => {
    const onEscolher = montar({ selecionadoId: 'familia' });
    expect(screen.getByRole('button', { name: 'Da família' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ana' }));
    expect(onEscolher).toHaveBeenCalledWith('u-ana');
  });

  it('escolher "Eu" envia o id de quem está logado; "Da família", a marca da família', () => {
    const onEscolher = montar({ selecionadoId: 'u-ana' });
    fireEvent.click(screen.getByRole('button', { name: 'Eu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Da família' }));
    expect(onEscolher).toHaveBeenNthCalledWith(1, 'u-leo');
    expect(onEscolher).toHaveBeenNthCalledWith(2, 'familia');
  });

  it('sem a lista de membros ainda, oferece "Eu" e "Da família"', () => {
    montar({ membros: [] });
    expect(nomes()).toEqual(['Eu', 'Da família']);
  });

  it('com falha ao carregar os membros, avisa e oferece "Tentar de novo"', () => {
    const onTentarDeNovo = vi.fn();
    montar({
      membros: [],
      erro: 'Não foi possível carregar os membros da família.',
      onTentarDeNovo,
    });
    expect(screen.getByRole('alert')).toHaveTextContent('lista de pessoas');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onTentarDeNovo).toHaveBeenCalled();
  });

  it('sem falha não mostra aviso', () => {
    montar();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('dono gravado que saiu da família: nenhum chip marcado', () => {
    montar({ selecionadoId: 'u-ex' });
    for (const chip of within(screen.getByRole('group')).getAllByRole('button')) {
      expect(chip).toHaveAttribute('aria-pressed', 'false');
    }
  });
});
