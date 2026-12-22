import { describe, expect, it } from 'vitest';

import { valorDeDesconto } from './textos-do-plano';

describe('valorDeDesconto', () => {
  it('põe o sinal "−" na frente do valor', () => {
    expect(valorDeDesconto('1950.00')).toMatch(/^−R\$\s1\.950,00$/);
  });

  it('zero nunca leva sinal', () => {
    expect(valorDeDesconto('0.00')).toMatch(/^R\$\s0,00$/);
  });
});
