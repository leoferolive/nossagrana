import { describe, expect, it } from 'vitest';

import {
  centavosParaDecimal,
  decimalParaCentavos,
  decimalParaDigitado,
  valorComSinal,
  digitadoParaDecimal,
} from './valor-monetario';

describe('decimalParaCentavos', () => {
  it.each([
    ['1234.50', 123450],
    ['0.05', 5],
    ['10', 1000],
    ['7.5', 750],
    ['0.00', 0],
    ['-120.50', -12050],
    ['-0.05', -5],
  ])('converte %s em %i centavos', (decimal, centavos) => {
    expect(decimalParaCentavos(decimal)).toBe(centavos);
  });

  it('valor ausente ou ilegível vale zero', () => {
    expect(decimalParaCentavos(null)).toBe(0);
    expect(decimalParaCentavos('abc')).toBe(0);
  });
});

describe('centavosParaDecimal', () => {
  it.each([
    [123450, '1234.50'],
    [5, '0.05'],
    [0, '0.00'],
    [100, '1.00'],
    [-12050, '-120.50'],
    [-5, '-0.05'],
  ])('converte %i centavos em %s', (centavos, decimal) => {
    expect(centavosParaDecimal(centavos)).toBe(decimal);
  });
});

describe('digitadoParaDecimal', () => {
  it.each([
    ['1.234,56', '1234.56'],
    ['1234,5', '1234.50'],
    ['89,90', '89.90'],
    ['1234.56', '1234.56'],
    ['1.234', '1234.00'],
    ['300', '300.00'],
    [' 45 ', '45.00'],
  ])('lê "%s" como %s', (digitado, decimal) => {
    expect(digitadoParaDecimal(digitado)).toBe(decimal);
  });

  it.each(['', '   ', 'abc', '12,345', '-5', '1,2,3'])('texto "%s" não vira valor', (digitado) => {
    expect(digitadoParaDecimal(digitado)).toBeNull();
  });
});

describe('decimalParaDigitado', () => {
  it.each([
    ['1500.00', '1.500,00'],
    ['89.9', '89,90'],
    ['0.05', '0,05'],
    [null, '0,00'],
  ])('mostra %s como %s, sem moeda', (decimal, digitado) => {
    expect(decimalParaDigitado(decimal)).toBe(digitado);
  });
});

describe('valorComSinal', () => {
  it.each([
    ['1500.00', /^R\$\s1\.500,00$/],
    ['-120.50', /^−R\$\s120,50$/],
    ['0.00', /^R\$\s0,00$/],
    ['-0.00', /^R\$\s0,00$/],
  ])('mostra %s com o sinal "−" de verdade', (decimal, esperado) => {
    expect(valorComSinal(decimal)).toMatch(esperado);
  });
});
