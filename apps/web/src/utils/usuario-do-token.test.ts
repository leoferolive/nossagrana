import { describe, expect, it } from 'vitest';

import { usuarioIdDoToken } from './usuario-do-token';

const token = (payload: object) =>
  `cabecalho.${btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.assinatura`;

describe('usuarioIdDoToken', () => {
  it('lê o sub do JWT', () => {
    expect(usuarioIdDoToken(token({ sub: 'u-1', email: 'a@b.c' }))).toBe('u-1');
  });

  it('lê o payload em base64url, sem preenchimento', () => {
    expect(usuarioIdDoToken(token({ sub: 'u-2' }))).toBe('u-2');
  });

  it('devolve null sem token, malformado ou sem sub', () => {
    expect(usuarioIdDoToken(null)).toBeNull();
    expect(usuarioIdDoToken('lixo')).toBeNull();
    expect(usuarioIdDoToken('a.%%%.c')).toBeNull();
    expect(usuarioIdDoToken(token({ email: 'a@b.c' }))).toBeNull();
  });
});
