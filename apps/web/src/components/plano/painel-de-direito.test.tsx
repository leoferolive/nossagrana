import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PainelDeDireito } from './painel-de-direito';

afterEach(cleanup);

const montar = (extra: Partial<React.ComponentProps<typeof PainelDeDireito>> = {}) => {
  const props = {
    nome: 'Leo',
    direito: '1500.00',
    salvando: false,
    onSalvar: vi.fn(),
    onCancelar: vi.fn(),
    ...extra,
  };
  render(<PainelDeDireito {...props} />);
  return props;
};

describe('PainelDeDireito', () => {
  it('é um diálogo com o nome da pessoa e o campo já com o direito atual, em foco', () => {
    montar();
    expect(screen.getByRole('dialog', { name: 'Direito de lazer de Leo' })).toBeInTheDocument();
    const campo = screen.getByLabelText('Direito do mês');
    expect(campo).toHaveValue('1.500,00');
    expect(campo).toHaveFocus();
  });

  it('salva o valor digitado como decimal da API', () => {
    const { onSalvar } = montar();
    fireEvent.change(screen.getByLabelText('Direito do mês'), { target: { value: '1.234,5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(onSalvar).toHaveBeenCalledWith('1234.50');
  });

  it('valor inválido trava o salvar e liga a mensagem ao campo', () => {
    const { onSalvar } = montar();
    const campo = screen.getByLabelText('Direito do mês');
    fireEvent.change(campo, { target: { value: '12,345' } });
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    expect(campo).toHaveAccessibleDescription(/Valor inválido/);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(onSalvar).not.toHaveBeenCalled();
  });

  it('o campo usa 16px (sem zoom no iPhone)', () => {
    montar();
    expect(screen.getByLabelText('Direito do mês')).toHaveClass('text-base');
  });

  it('Escape e Cancelar cancelam; salvando, o salvar fica travado', () => {
    const { onCancelar } = montar();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelar).toHaveBeenCalledTimes(2);
  });

  it('mostra o erro da gravação e trava o salvar enquanto grava', () => {
    montar({ salvando: true, erro: 'Falhou' });
    expect(screen.getByRole('alert')).toHaveTextContent('Falhou');
    expect(screen.getByRole('button', { name: 'Salvando...' })).toBeDisabled();
  });
});
