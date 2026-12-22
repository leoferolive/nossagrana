import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { NotaDoLazer, textoDaNotaDoLazer } from './nota-do-lazer';

afterEach(cleanup);

const NUBANK = { dataFechamento: 25, dataVencimento: 5 };
const BASE = {
  data: '2026-11-20',
  valor: '60.00',
  cartao: NUBANK,
  nomeDoDono: 'Leo',
  daFamilia: false,
  numeroParcelas: null,
};

describe('textoDaNotaDoLazer', () => {
  it('compra antes do fechamento: fatura de dezembro, desconta em dezembro', () => {
    expect(textoDaNotaDoLazer(BASE)).toMatch(
      /^Entra na fatura que vence em 05\/12 e desconta R\$\s60,00 do lazer de Leo em dezembro$/,
    );
  });

  it('compra depois do fechamento: fatura de janeiro, desconta em janeiro', () => {
    expect(textoDaNotaDoLazer({ ...BASE, data: '2026-11-26' })).toMatch(
      /^Entra na fatura que vence em 05\/01 e desconta R\$\s60,00 do lazer de Leo em janeiro$/,
    );
  });

  it('"Da família" não desconta de ninguém', () => {
    expect(textoDaNotaDoLazer({ ...BASE, daFamilia: true })).toBe(
      'Entra na fatura que vence em 05/12 e não desconta do lazer de ninguém',
    );
  });

  it('parcelado: a primeira parcela, com o valor dela', () => {
    expect(textoDaNotaDoLazer({ ...BASE, valor: '300.00', numeroParcelas: 3 })).toMatch(
      /^A primeira parcela entra na fatura que vence em 05\/12 e desconta R\$\s100,00 do lazer de Leo em dezembro$/,
    );
    expect(textoDaNotaDoLazer({ ...BASE, daFamilia: true, numeroParcelas: 3 })).toBe(
      'A primeira parcela entra na fatura que vence em 05/12 e não desconta do lazer de ninguém',
    );
  });

  it('sem valor ainda, não inventa o valor', () => {
    expect(textoDaNotaDoLazer({ ...BASE, valor: '' })).toBe(
      'Entra na fatura que vence em 05/12 e desconta do lazer de Leo em dezembro',
    );
  });

  it('sem o nome do dono (membros ainda carregando), fala só do lazer', () => {
    expect(textoDaNotaDoLazer({ ...BASE, nomeDoDono: null })).toMatch(
      /^Entra na fatura que vence em 05\/12 e desconta R\$\s60,00 do lazer em dezembro$/,
    );
  });

  it('cartão sem dias: desconta no mês de referência', () => {
    const semDias = { dataFechamento: null, dataVencimento: null };
    expect(textoDaNotaDoLazer({ ...BASE, cartao: semDias })).toMatch(
      /^O cartão está sem dia de fechamento ou de vencimento: desconta R\$\s60,00 do lazer de Leo no mês de referência \(novembro\)$/,
    );
    expect(textoDaNotaDoLazer({ ...BASE, cartao: semDias, daFamilia: true })).toBe(
      'O cartão está sem dia de fechamento ou de vencimento: não desconta do lazer de ninguém',
    );
  });

  it('fora do cartão: sai da conta de lazer de cada um', () => {
    expect(textoDaNotaDoLazer({ ...BASE, cartao: null })).toBe(
      'Lazer fora do cartão sai da conta de lazer de cada um e não precisa ser lançado',
    );
  });
});

describe('NotaDoLazer', () => {
  it('mostra o texto como nota de 13px', () => {
    render(<NotaDoLazer {...BASE} />);
    expect(screen.getByText(/Entra na fatura que vence em 05\/12/)).toHaveClass('text-[13px]');
  });
});
