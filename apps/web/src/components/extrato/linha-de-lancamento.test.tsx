import type { TransacaoListResponse } from '@nossagrana/types';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ExtratoContexto, type DadosDoExtrato } from './extrato-contexto';
import { LinhaDeLancamento } from './linha-de-lancamento';

type Transacao = TransacaoListResponse['transacoes'][number];

afterEach(cleanup);

const T = (extra: Partial<Transacao> = {}): Transacao =>
  ({
    id: 't1',
    tipo: 'despesa',
    valor: '150.00',
    descricao: 'Mercado do mês',
    data: '2026-11-10',
    parcelado: false,
    parcelaAtual: null,
    numeroParcelas: null,
    recorrente: false,
    ...extra,
  }) as Transacao;

const montar = (
  t: Transacao,
  categoria = 'Alimentação',
  metodo: string | null = 'Pix',
  lazer: string | null = null,
) => {
  const onAbrir = vi.fn();
  const dados: DadosDoExtrato = {
    nomeDaCategoria: () => categoria,
    nomeDoMetodo: () => metodo,
    rotuloDoLazer: () => lazer,
    onAbrir,
  };
  render(
    <ExtratoContexto.Provider value={dados}>
      <ul>
        <LinhaDeLancamento transacao={t} />
      </ul>
    </ExtratoContexto.Provider>,
  );
  return onAbrir;
};

describe('LinhaDeLancamento', () => {
  it('é um botão de no mínimo 52px com nome que inclui descrição e valor', () => {
    montar(T());
    const linha = screen.getByRole('button', { name: /Mercado do mês.*R\$\s*150,00/ });
    expect(linha).toHaveClass('min-h-[52px]');
  });

  it('o nome acessível inclui categoria, forma de pagamento, parcela e recorrência', () => {
    montar(T({ parcelado: true, parcelaAtual: 3, numeroParcelas: 10, recorrente: true }));
    expect(
      screen.getByRole('button', {
        name: /Mercado do mês, Alimentação · Pix · 3\/10 · Recorrente, \u2212R\$\s*150,00/,
      }),
    ).toBeInTheDocument();
  });

  it('o título é a descrição; sem descrição, o nome da categoria', () => {
    montar(T({ descricao: null }), 'Saúde');
    expect(screen.getAllByText('Saúde').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /^Saúde/ })).toBeInTheDocument();
  });

  it('metadado "Categoria · Forma de pagamento"', () => {
    montar(T());
    expect(screen.getByText('Alimentação · Pix')).toBeInTheDocument();
  });

  it('sem forma de pagamento mostra só a categoria', () => {
    montar(T(), 'Alimentação', null);
    expect(screen.getByText('Alimentação')).toBeInTheDocument();
  });

  it('parcela acrescenta "· 3/10"', () => {
    montar(T({ parcelado: true, parcelaAtual: 3, numeroParcelas: 10 }));
    expect(screen.getByText('Alimentação · Pix · 3/10')).toBeInTheDocument();
  });

  it('recorrente acrescenta "· Recorrente"', () => {
    montar(T({ recorrente: true }));
    expect(screen.getByText('Alimentação · Pix · Recorrente')).toBeInTheDocument();
  });

  it('saída neutra com "−"; entrada verde com "+"', () => {
    montar(T());
    expect(screen.getByText(/−R\$\s*150,00/)).toHaveClass('text-text');
    cleanup();
    montar(T({ tipo: 'receita', valor: '5000.00' }));
    expect(screen.getByText(/\+R\$\s*5\.000,00/)).toHaveClass('text-success');
  });

  it('tocar na linha chama onAbrir com a transação', () => {
    const t = T();
    const onAbrir = montar(t);
    fireEvent.click(screen.getByRole('button'));
    expect(onAbrir).toHaveBeenCalledWith(t);
  });

  it('despesa de lazer acrescenta de quem é, logo depois da categoria', () => {
    montar(T(), 'Lazer', 'Nubank', 'Lazer de Leo');
    expect(screen.getByText('Lazer · Lazer de Leo · Nubank')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Lazer · Lazer de Leo · Nubank/ }),
    ).toBeInTheDocument();
  });

  it('não repete o rótulo de lazer quando o título já é ele (despesa da liberação)', () => {
    montar(T({ descricao: 'Lazer de Ana' }), 'Lazer', 'Pix', 'Lazer de Ana');
    expect(screen.getByText('Lazer · Pix')).toBeInTheDocument();
  });

  it('sem rótulo de lazer o metadado não muda', () => {
    montar(T());
    expect(screen.getByText('Alimentação · Pix')).toBeInTheDocument();
  });
});
