import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RodapeDePasso } from './rodape-de-passo';

afterEach(cleanup);

const montar = (props: Partial<React.ComponentProps<typeof RodapeDePasso>> = {}) =>
  render(
    <RodapeDePasso
      resumo="2 contas preenchidas"
      total="R$ 300,00"
      rotuloDoBotao="Lançar"
      onLancar={vi.fn()}
      {...props}
    />,
  );

describe('RodapeDePasso', () => {
  it('mostra o resumo em 12px e o total em 18/800', () => {
    montar();
    expect(screen.getByText('2 contas preenchidas')).toHaveClass('text-xs');
    expect(screen.getByText('R$ 300,00')).toHaveClass('text-lg', 'font-extrabold');
  });

  it('o botão primário tem 54px, raio 16 e fundo success, e lança ao tocar', () => {
    const onLancar = vi.fn();
    montar({ onLancar });
    const botao = screen.getByRole('button', { name: 'Lançar' });
    expect(botao).toHaveClass('h-[54px]', 'rounded-2xl', 'bg-success');
    fireEvent.click(botao);
    expect(onLancar).toHaveBeenCalledOnce();
  });

  it('desabilitado não lança', () => {
    const onLancar = vi.fn();
    montar({ desabilitado: true, onLancar });
    const botao = screen.getByRole('button', { name: 'Lançar' });
    expect(botao).toBeDisabled();
    fireEvent.click(botao);
    expect(onLancar).not.toHaveBeenCalled();
  });

  it('fica colado no fim da tela, sobre a área segura', () => {
    const { container } = montar();
    expect(container.firstElementChild).toHaveClass('sticky', 'bottom-0', 'bg-panel', 'border-t');
    expect(container.firstElementChild?.className).toContain('env(safe-area-inset-bottom)');
  });
});
