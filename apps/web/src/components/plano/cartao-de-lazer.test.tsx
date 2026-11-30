import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { compraDeLazer, pessoaDoLazer } from '../../test/fabricas-plano';

import { CartaoDeLazer } from './cartao-de-lazer';

afterEach(cleanup);

const montar = (
  pessoa = pessoaDoLazer('Leo', '100.00'),
  extra: Partial<React.ComponentProps<typeof CartaoDeLazer>> = {},
) => {
  const props = {
    pessoa,
    mes: '2026-11',
    rotuloDaFatura: 'Lazer na fatura que vence em 05/11',
    somenteLeitura: false,
    podeEditarDireito: true,
    enviando: false,
    onEditarDireito: vi.fn(),
    onRefazer: vi.fn(),
    onDesfazer: vi.fn(),
    ...extra,
  };
  render(<CartaoDeLazer {...props} />);
  return props;
};

describe('CartaoDeLazer > o cálculo', () => {
  it('mostra avatar com a inicial, o nome, o disponível e o direito', () => {
    montar(pessoaDoLazer('Leo', '100.00', false, { disponivel: '40.00', desconto: '60.00' }));
    expect(screen.getByRole('heading', { name: 'Leo' })).toBeInTheDocument();
    expect(screen.getByText('L')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Disponível em novembro')).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s40,00$/)).toHaveClass('text-[26px]', 'font-extrabold');
    expect(screen.getByText('Direito do mês')).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s100,00$/)).toBeInTheDocument();
  });

  it('mostra o rótulo da fatura com o desconto e uma sublinha por compra', () => {
    montar(
      pessoaDoLazer('Leo', '100.00', false, {
        desconto: '60.00',
        disponivel: '40.00',
        compras: [compraDeLazer({ descricao: 'Cinema', data: '2026-11-10', valor: '60.00' })],
      }),
    );
    expect(screen.getByText('Lazer na fatura que vence em 05/11')).toBeInTheDocument();
    expect(screen.getByText(/^−R\$\s60,00$/)).toBeInTheDocument();
    const compra = screen.getByText(/Cinema/).closest('li') as HTMLElement;
    expect(compra).toHaveTextContent('Cinema · 10/11 · Nubank');
    expect(within(compra).getByText(/R\$\s60,00/)).toHaveClass('tabular-nums');
  });

  it('compra sem descrição usa "Lazer"', () => {
    montar(
      pessoaDoLazer('Leo', '100.00', false, {
        compras: [compraDeLazer({ descricao: null })],
      }),
    );
    expect(screen.getByText(/^Lazer · 10\/11 · Nubank$/)).toBeInTheDocument();
  });

  it('sem compras, o desconto diz "nenhum"', () => {
    montar();
    expect(screen.getByText('nenhum')).toBeInTheDocument();
  });

  it('excedente avisa em warning e o disponível fica em zero', () => {
    montar(
      pessoaDoLazer('Leo', '100.00', false, {
        desconto: '130.00',
        disponivel: '0.00',
        excedente: '30.00',
      }),
    );
    const aviso = screen.getByText(/O cartão passou/);
    expect(aviso).toHaveTextContent(/R\$\s30,00 do direito/);
    expect(aviso).toHaveClass('text-warning');
    expect(screen.getByText(/^R\$\s0,00$/)).toBeInTheDocument();
  });
});

describe('CartaoDeLazer > direito', () => {
  it('o botão de editar tem 44px e o nome da pessoa', () => {
    const props = montar();
    const botao = screen.getByRole('button', { name: 'Editar direito de Leo' });
    expect(botao).toHaveClass('min-h-11', 'min-w-11');
    fireEvent.click(botao);
    expect(props.onEditarDireito).toHaveBeenCalled();
  });

  it('sem permissão (não admin) ou em mês só de leitura, não há botão de editar', () => {
    montar(pessoaDoLazer('Leo', '100.00'), { podeEditarDireito: false });
    expect(screen.queryByRole('button', { name: /Editar direito/ })).not.toBeInTheDocument();
  });
});

describe('CartaoDeLazer > liberado', () => {
  const liberada = (extra = {}) =>
    pessoaDoLazer('Leo', '100.00', true, {
      liberacao: {
        id: 'l1',
        direito: '100.00',
        desconto: '60.00',
        valor: '40.00',
        transacaoId: 't1',
        liberadoEm: '2026-11-17T15:00:00.000Z',
      },
      desconto: '60.00',
      disponivel: '40.00',
      ...extra,
    });

  it('mostra quando foi liberado e quanto, com Refazer e Desfazer', () => {
    const props = montar(liberada());
    expect(screen.getByText('Liberado em 17/11')).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s40,00 liberados$/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Refazer o lazer de Leo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer o lazer de Leo' }));
    expect(props.onRefazer).toHaveBeenCalled();
    expect(props.onDesfazer).toHaveBeenCalled();
  });

  it('avisa em warning quando o valor mudou desde a liberação', () => {
    montar(liberada({ desconto: '70.00', disponivel: '30.00' }));
    const aviso = screen.getByText(/O valor mudou desde a liberação/);
    expect(aviso).toHaveTextContent(/agora R\$\s30,00/);
    expect(aviso).toHaveClass('text-warning');
  });

  it('sem mudança não avisa', () => {
    montar(liberada());
    expect(screen.queryByText(/O valor mudou/)).not.toBeInTheDocument();
  });

  it('mês só de leitura mostra a liberação sem Refazer nem Desfazer', () => {
    montar(liberada(), { somenteLeitura: true });
    expect(screen.getByText('Liberado em 17/11')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Refazer/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Desfazer/ })).not.toBeInTheDocument();
  });

  it('durante uma gravação os botões ficam travados', () => {
    montar(liberada(), { enviando: true });
    expect(screen.getByRole('button', { name: 'Refazer o lazer de Leo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Desfazer o lazer de Leo' })).toBeDisabled();
  });
});
