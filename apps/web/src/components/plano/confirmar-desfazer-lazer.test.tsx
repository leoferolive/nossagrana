import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ConfirmarDesfazerLazer } from './confirmar-desfazer-lazer';

afterEach(cleanup);

const montar = (extra: Partial<React.ComponentProps<typeof ConfirmarDesfazerLazer>> = {}) => {
  const props = {
    nome: 'Leo',
    valor: '40.00',
    desfazendo: false,
    onCancelar: vi.fn(),
    onConfirmar: vi.fn(),
    ...extra,
  };
  render(<ConfirmarDesfazerLazer {...props} />);
  return props;
};

describe('ConfirmarDesfazerLazer', () => {
  it('pergunta pelo nome, mostra o valor e põe o foco inicial em Cancelar', () => {
    montar();
    expect(screen.getByRole('dialog', { name: 'Desfazer o lazer de Leo?' })).toBeInTheDocument();
    expect(screen.getByText(/R\$\s40,00/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('Desfazer confirma; Cancelar e Escape cancelam', () => {
    const { onConfirmar, onCancelar } = montar();
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(onCancelar).toHaveBeenCalledTimes(2);
  });

  it('diz o efeito real: a despesa de lazer da pessoa é apagada do mês, sem falar da sobra', () => {
    montar();
    const painel = screen.getByRole('dialog');
    expect(painel).toHaveTextContent(/A despesa de lazer de Leo, de R\$\s40,00, é apagada do mês/);
    expect(painel).not.toHaveTextContent(/sobra/);
  });

  it('liberação de R$ 0,00 não tem despesa: diz que a liberação é desfeita, sem falar de despesa', () => {
    montar({ valor: '0.00' });
    const painel = screen.getByRole('dialog');
    expect(painel).toHaveTextContent('A liberação de Leo é desfeita.');
    expect(painel).not.toHaveTextContent(/despesa/);
  });

  it('o botão Desfazer é o perigo (vermelho)', () => {
    montar();
    expect(screen.getByRole('button', { name: 'Desfazer' })).toHaveClass('bg-danger');
  });

  it('enquanto desfaz, trava os botões e Escape não cancela', () => {
    const { onCancelar } = montar({ desfazendo: true });
    expect(screen.getByRole('button', { name: 'Desfazendo...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onCancelar).not.toHaveBeenCalled();
  });

  it('mostra o erro', () => {
    montar({ erro: 'Falhou' });
    expect(screen.getByRole('alert')).toHaveTextContent('Falhou');
  });
});
