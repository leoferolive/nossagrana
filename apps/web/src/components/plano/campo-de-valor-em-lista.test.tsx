import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CampoDeValorEmLista } from './campo-de-valor-em-lista';

afterEach(cleanup);

describe('CampoDeValorEmLista', () => {
  it('o nome é o rótulo do campo e o valor padrão é o placeholder', () => {
    render(
      <CampoDeValorEmLista nome="Aluguel" valor="" placeholder="1.500,00" onChange={vi.fn()} />,
    );
    const campo = screen.getByLabelText('Aluguel');
    expect(campo).toHaveAttribute('placeholder', '1.500,00');
    expect(campo).toHaveValue('');
  });

  it('campo de 124 por 44, fonte de 16px, 700 e à direita', () => {
    render(<CampoDeValorEmLista nome="Luz" valor="" placeholder="" onChange={vi.fn()} />);
    const campo = screen.getByLabelText('Luz');
    expect(campo).toHaveClass('!w-[124px]', 'text-right', 'font-bold', 'text-base', 'min-h-11');
    expect(campo).toHaveAttribute('inputmode', 'decimal');
  });

  it('digitar avisa o novo texto', () => {
    const onChange = vi.fn();
    render(<CampoDeValorEmLista nome="Luz" valor="" placeholder="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Luz'), { target: { value: '89,90' } });
    expect(onChange).toHaveBeenCalledWith('89,90');
  });

  it('mostra o "R$" ao lado, escondido dos leitores de tela', () => {
    render(<CampoDeValorEmLista nome="Luz" valor="" placeholder="" onChange={vi.fn()} />);
    expect(screen.getByText('R$')).toHaveAttribute('aria-hidden', 'true');
  });

  it('texto que não é valor marca o campo como inválido', () => {
    render(
      <CampoDeValorEmLista nome="Luz" valor="abc" placeholder="" onChange={vi.fn()} invalido />,
    );
    expect(screen.getByLabelText('Luz')).toHaveAttribute('aria-invalid', 'true');
  });
});
