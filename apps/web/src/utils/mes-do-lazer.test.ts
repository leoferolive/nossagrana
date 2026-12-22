import { describe, expect, it } from 'vitest';

import { mesDoLazer } from './mes-do-lazer';

const NUBANK = { dataFechamento: 25, dataVencimento: 5 };

describe('mesDoLazer', () => {
  it('compra depois do fechamento entra na fatura do mês seguinte e desconta dois meses à frente', () => {
    // Fecha 25, vence 5: compra em 26/11 vai para a fatura de dezembro, que vence em 05/01.
    expect(mesDoLazer('2026-11-26', NUBANK)).toEqual({
      vencimento: '05/01',
      mesDoDesconto: '2027-01',
      semDias: false,
    });
  });

  it('compra até o fechamento desconta no mês do vencimento seguinte', () => {
    expect(mesDoLazer('2026-11-20', NUBANK)).toEqual({
      vencimento: '05/12',
      mesDoDesconto: '2026-12',
      semDias: false,
    });
  });

  it('fechamento no dia da compra ainda é a fatura do mês', () => {
    expect(mesDoLazer('2026-11-25', NUBANK).mesDoDesconto).toBe('2026-12');
  });

  it('vencimento depois do fechamento: a fatura vence no próprio mês de referência', () => {
    const itau = { dataFechamento: 5, dataVencimento: 15 };
    expect(mesDoLazer('2026-11-03', itau)).toEqual({
      vencimento: '15/11',
      mesDoDesconto: '2026-11',
      semDias: false,
    });
    expect(mesDoLazer('2026-11-10', itau).mesDoDesconto).toBe('2026-12');
  });

  it('vira o ano em dezembro', () => {
    expect(mesDoLazer('2026-12-26', NUBANK)).toMatchObject({
      vencimento: '05/02',
      mesDoDesconto: '2027-02',
    });
    expect(mesDoLazer('2026-12-20', NUBANK)).toMatchObject({
      vencimento: '05/01',
      mesDoDesconto: '2027-01',
    });
  });

  it('o resultado não depende do fuso do aparelho (a data AAAA-MM-DD é lida em UTC)', () => {
    expect(mesDoLazer('2026-03-01', NUBANK).mesDoDesconto).toBe('2026-04');
    expect(mesDoLazer('2026-02-28', NUBANK).mesDoDesconto).toBe('2026-04');
  });

  it('cartão sem os dois dias: desconta no mês de referência e não diz o dia do vencimento', () => {
    expect(mesDoLazer('2026-11-26', { dataFechamento: null, dataVencimento: null })).toEqual({
      vencimento: null,
      mesDoDesconto: '2026-11',
      semDias: true,
    });
    expect(mesDoLazer('2026-11-26', { dataFechamento: 25, dataVencimento: null })).toMatchObject({
      vencimento: null,
      semDias: true,
    });
  });

  it('vencimento 31 em mês curto cai no último dia do mês', () => {
    expect(mesDoLazer('2026-01-10', { dataFechamento: 25, dataVencimento: 31 })).toMatchObject({
      vencimento: '31/01',
    });
    expect(mesDoLazer('2026-01-26', { dataFechamento: 25, dataVencimento: 31 })).toMatchObject({
      vencimento: '28/02',
    });
  });
});
