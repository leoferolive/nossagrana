import { describe, expect, it } from 'vitest';

import { disponivelDoLazer, donoDoLazer, sobraDoPlano } from './plano-mes.regras.js';

describe('donoDoLazer', () => {
  it('"da família" não desconta de ninguém', () => {
    expect(
      donoDoLazer({ lazerDaFamilia: true, lazerDeUsuarioId: 'u1', usuarioRegistrouId: 'u2' }),
    ).toBe('familia');
  });

  it('usa o dono explícito quando há um', () => {
    expect(
      donoDoLazer({ lazerDaFamilia: false, lazerDeUsuarioId: 'u1', usuarioRegistrouId: 'u2' }),
    ).toBe('u1');
  });

  it('sem dono explícito, vale quem lançou (lançamentos antigos)', () => {
    expect(
      donoDoLazer({ lazerDaFamilia: false, lazerDeUsuarioId: null, usuarioRegistrouId: 'u2' }),
    ).toBe('u2');
  });
});

describe('disponivelDoLazer', () => {
  it.each([
    ['direito maior que o desconto', 50000, 12050, 37950, 0],
    ['direito igual ao desconto', 50000, 50000, 0, 0],
    ['desconto passa do direito', 50000, 56000, 0, 6000],
  ])('%s', (_nome, direito, desconto, disponivel, excedente) => {
    expect(disponivelDoLazer(direito, desconto)).toEqual({
      disponivelCentavos: disponivel,
      excedenteCentavos: excedente,
    });
  });
});

describe('sobraDoPlano', () => {
  it('é receitas menos fixas, cofrinhos e direitos de lazer', () => {
    expect(
      sobraDoPlano({
        receitas: 800000,
        contasFixas: 300000,
        cofrinhos: 100000,
        direitosLazer: 100000,
      }),
    ).toBe(300000);
  });

  it('pode ser negativa', () => {
    expect(
      sobraDoPlano({ receitas: 100000, contasFixas: 300000, cofrinhos: 0, direitosLazer: 50000 }),
    ).toBe(-250000);
  });
});
