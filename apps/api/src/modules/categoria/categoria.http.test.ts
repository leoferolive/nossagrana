import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildAppComFamiliasInMemory } from '../../shared/familia-access/tests/verificador-acesso-familia.in-memory.js';

/** `papel` da categoria na resposta das rotas: o Web acha a categoria de lazer por ele, não pelo nome. */
describe('/api/categorias — papel na resposta', () => {
  const app = buildAppComFamiliasInMemory();
  let headers: Record<string, string>;
  let familiaId: string;
  let usuarioId: string;

  beforeAll(async () => {
    await app.ready();
    const email = 'categoria-papel@example.com';
    await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { nome: 'Papel', email, senha: 'password123' },
    });
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email, senha: 'password123' },
    });
    const { accessToken } = login.json<{ accessToken: string }>();
    const corpo = accessToken.split('.')[1] ?? '';
    usuarioId = (JSON.parse(Buffer.from(corpo, 'base64url').toString()) as { sub: string }).sub;
    const familia = await app.inject({
      method: 'POST',
      url: '/api/familias',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { nome: 'Familia Papel' },
    });
    familiaId = familia.json<{ familia: { id: string } }>().familia.id;
    headers = { authorization: `Bearer ${accessToken}`, 'x-familia-id': familiaId };
  });

  afterAll(() => app.close());

  it('lista a categoria de lazer com papel "lazer" e as demais com null', async () => {
    await app.repositoriosInMemory!.categorias.create({
      familiaId,
      nome: 'Lazer',
      tipo: 'despesa',
      criadoPor: usuarioId,
      papel: 'lazer',
    });
    await app.inject({
      method: 'POST',
      url: '/api/categorias',
      headers,
      payload: { nome: 'Mercado', tipo: 'despesa' },
    });

    const res = await app.inject({ method: 'GET', url: '/api/categorias', headers });

    const porNome = Object.fromEntries(
      res
        .json<{ categorias: { nome: string; papel: string | null }[] }>()
        .categorias.map((c) => [c.nome, c.papel]),
    );
    expect(res.statusCode).toBe(200);
    expect(porNome).toEqual({ Lazer: 'lazer', Mercado: null });
  });

  it('devolve papel null ao criar, atualizar e desativar', async () => {
    const criada = await app.inject({
      method: 'POST',
      url: '/api/categorias',
      headers,
      payload: { nome: 'Escola', tipo: 'despesa' },
    });
    const id = criada.json<{ categoria: { id: string } }>().categoria.id;
    const atualizada = await app.inject({
      method: 'PATCH',
      url: `/api/categorias/${id}`,
      headers,
      payload: { nome: 'Escola 2', tipo: 'despesa' },
    });
    const removida = await app.inject({ method: 'DELETE', url: `/api/categorias/${id}`, headers });

    expect(criada.json().categoria.papel).toBeNull();
    expect(atualizada.json().categoria.papel).toBeNull();
    expect(removida.json().categoria.papel).toBeNull();
  });
});
