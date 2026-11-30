import { describe, expect, it } from 'vitest';

import { calcularMesReferencia, mesAnterior, mesDeVencimento, proximoMes } from '@nossagrana/types';

describe('calcularMesReferencia', () => {
  it('retorna mês da data para métodos não-crédito', () => {
    expect(calcularMesReferencia({ data: new Date('2026-03-10'), tipo: 'pix' })).toBe('2026-03');
    expect(calcularMesReferencia({ data: new Date('2026-03-10'), tipo: 'debito' })).toBe('2026-03');
    expect(calcularMesReferencia({ data: new Date('2026-03-10'), tipo: 'dinheiro' })).toBe(
      '2026-03',
    );
    expect(calcularMesReferencia({ data: new Date('2026-03-10') })).toBe('2026-03');
  });

  it('retorna mês atual quando transação é antes do fechamento (crédito)', () => {
    // Data 10, fechamento dia 15 → ainda está no mês atual
    expect(
      calcularMesReferencia({ data: new Date('2026-03-10'), tipo: 'credito', dataFechamento: 15 }),
    ).toBe('2026-03');
  });

  it('retorna mês atual quando transação é exatamente no dia do fechamento (crédito)', () => {
    // Data 15, fechamento dia 15 → ainda está no mês atual
    expect(
      calcularMesReferencia({ data: new Date('2026-03-15'), tipo: 'credito', dataFechamento: 15 }),
    ).toBe('2026-03');
  });

  it('retorna próximo mês quando transação é após o fechamento (crédito)', () => {
    // Data 16, fechamento dia 15 → já fechou, vai para abril
    expect(
      calcularMesReferencia({ data: new Date('2026-03-16'), tipo: 'credito', dataFechamento: 15 }),
    ).toBe('2026-04');
  });

  it('trata virada de ano corretamente (dezembro → janeiro)', () => {
    expect(
      calcularMesReferencia({ data: new Date('2026-12-20'), tipo: 'credito', dataFechamento: 15 }),
    ).toBe('2027-01');
  });

  it('retorna mês da data quando crédito sem dataFechamento', () => {
    expect(
      calcularMesReferencia({
        data: new Date('2026-03-20'),
        tipo: 'credito',
        dataFechamento: null,
      }),
    ).toBe('2026-03');
  });
});

describe('mesDeVencimento', () => {
  it.each([
    ['fecha 25, vence 5: vence no mês seguinte', '2026-10', 25, 5, '2026-11'],
    ['fecha 5, vence 15: vence no próprio mês', '2026-11', 5, 15, '2026-11'],
    ['fecha 10, vence 10: vence no mês seguinte', '2026-11', 10, 10, '2026-12'],
    ['virada de ano', '2026-12', 25, 5, '2027-01'],
    ['sem fechamento: o próprio mês', '2026-11', null, 5, '2026-11'],
    ['sem vencimento: o próprio mês', '2026-11', 25, null, '2026-11'],
  ])('%s', (_nome, mesReferencia, dataFechamento, dataVencimento, esperado) => {
    expect(mesDeVencimento({ mesReferencia, dataFechamento, dataVencimento })).toBe(esperado);
  });
});

describe('virada de ano', () => {
  it('compra depois do fechamento em dezembro cai em janeiro do ano seguinte', () => {
    expect(
      calcularMesReferencia({ data: new Date('2026-12-26'), tipo: 'credito', dataFechamento: 25 }),
    ).toBe('2027-01');
  });

  it('fatura de dezembro com vencimento antes do fechamento vence em janeiro', () => {
    expect(
      mesDeVencimento({ mesReferencia: '2026-12', dataFechamento: 25, dataVencimento: 5 }),
    ).toBe('2027-01');
    expect(proximoMes('2026-12')).toBe('2027-01');
    expect(mesAnterior('2027-01')).toBe('2026-12');
  });
});
