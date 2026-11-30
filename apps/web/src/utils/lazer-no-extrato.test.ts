import type { TransacaoListResponse } from '@nossagrana/types';
import { describe, expect, it } from 'vitest';

import { rotuloDoLazer } from './lazer-no-extrato';

type Transacao = TransacaoListResponse['transacoes'][number];

const T = (extra: Partial<Transacao> = {}): Transacao =>
  ({
    tipo: 'despesa',
    lazerDeUsuarioId: null,
    lazerDaFamilia: false,
    usuarioRegistrouId: 'u-leo',
    ...extra,
  }) as Transacao;

const NOMES = new Map([
  ['u-leo', 'Leo'],
  ['u-ana', 'Ana'],
]);

describe('rotuloDoLazer', () => {
  it('é do dono gravado', () => {
    expect(rotuloDoLazer(T({ lazerDeUsuarioId: 'u-ana' }), true, NOMES)).toBe('Lazer de Ana');
  });

  it('sem dono e não da família, vale quem registrou', () => {
    expect(rotuloDoLazer(T(), true, NOMES)).toBe('Lazer de Leo');
  });

  it('da família', () => {
    expect(rotuloDoLazer(T({ lazerDaFamilia: true }), true, NOMES)).toBe('Lazer da família');
  });

  it('quem saiu da família vira "ex-membro"', () => {
    expect(rotuloDoLazer(T({ lazerDeUsuarioId: 'u-saiu' }), true, NOMES)).toBe(
      'Lazer de ex-membro',
    );
  });

  it('despesa fora da categoria de lazer e receita não têm rótulo', () => {
    expect(rotuloDoLazer(T(), false, NOMES)).toBeNull();
    expect(rotuloDoLazer(T({ tipo: 'receita' }), true, NOMES)).toBeNull();
  });

  it('com a lista de membros ainda vazia, não chuta um nome', () => {
    expect(rotuloDoLazer(T(), true, new Map())).toBeNull();
    expect(rotuloDoLazer(T({ lazerDaFamilia: true }), true, new Map())).toBe('Lazer da família');
  });
});
