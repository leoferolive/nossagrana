import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildAppComFamiliasInMemory } from '../../shared/familia-access/tests/verificador-acesso-familia.in-memory.js';

/** Lazer por pessoa e despesa liberada, pela rota real de transações (InMemory compartilhado). */
describe('/api/transacoes — dono do lazer e despesa liberada', () => {
  const app = buildAppComFamiliasInMemory();
  let headers: Record<string, string>;
  let familiaId: string;
  let categoriaId: string;
  let usuarioId: string;

  beforeAll(async () => {
    await app.ready();
    const email = 'lazer-http@example.com';
    await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { nome: 'Lazer', email, senha: 'password123' },
    });
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email, senha: 'password123' },
    });
    const { accessToken } = login.json<{ accessToken: string }>();
    const payload = accessToken.split('.')[1] ?? '';
    usuarioId = (JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string }).sub;
    const familia = await app.inject({
      method: 'POST',
      url: '/api/familias',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { nome: 'Familia Lazer' },
    });
    familiaId = familia.json<{ familia: { id: string } }>().familia.id;
    headers = { authorization: `Bearer ${accessToken}`, 'x-familia-id': familiaId };
    const categoria = await app.inject({
      method: 'POST',
      url: '/api/categorias',
      headers,
      payload: { nome: 'Diversão', tipo: 'despesa' },
    });
    categoriaId = categoria.json<{ categoria: { id: string } }>().categoria.id;
  });

  afterAll(() => app.close());

  const corpo = (extra: Record<string, unknown> = {}) => ({
    tipo: 'despesa',
    valor: '45.00',
    categoriaId,
    data: '2026-11-10',
    ...extra,
  });

  const criar = (extra: Record<string, unknown> = {}) =>
    app.inject({ method: 'POST', url: '/api/transacoes', headers, payload: corpo(extra) });

  it('responde os campos novos, com o padrão sem dono', async () => {
    const res = await criar();

    expect(res.statusCode).toBe(201);
    expect(res.json().transacao).toMatchObject({
      lazerDeUsuarioId: null,
      lazerDaFamilia: false,
      templateId: null,
    });
  });

  it('grava o dono quando ele é membro e devolve na listagem', async () => {
    const res = await criar({ lazerDeUsuarioId: usuarioId });

    expect(res.statusCode).toBe(201);
    expect(res.json().transacao.lazerDeUsuarioId).toBe(usuarioId);
    const lista = await app.inject({ method: 'GET', url: '/api/transacoes', headers });
    const ids = lista
      .json()
      .transacoes.map((t: { lazerDeUsuarioId: string | null }) => t.lazerDeUsuarioId);
    expect(ids).toContain(usuarioId);
  });

  it('dono e "da família" juntos: 400 sem gravar', async () => {
    const antes = (await app.inject({ method: 'GET', url: '/api/transacoes', headers })).json()
      .transacoes.length;

    const res = await criar({ lazerDeUsuarioId: usuarioId, lazerDaFamilia: true });

    expect(res.statusCode).toBe(400);
    const depois = (await app.inject({ method: 'GET', url: '/api/transacoes', headers })).json()
      .transacoes.length;
    expect(depois).toBe(antes);
  });

  it('dono que não é membro: 422 REFERENCIA_INVALIDA', async () => {
    const res = await criar({ lazerDeUsuarioId: '11111111-1111-4111-8111-111111111111' });

    expect(res.statusCode).toBe(422);
    expect(res.json().error.code).toBe('REFERENCIA_INVALIDA');
  });

  it('editar e excluir a despesa de uma liberação: 409 LANCAMENTO_DE_LIBERACAO_LAZER', async () => {
    const criada = (await criar()).json().transacao as { id: string };
    app.repositoriosInMemory?.liberacoesLazer.vincularTransacao({
      familiaId,
      transacaoId: criada.id,
    });

    const editar = await app.inject({
      method: 'PATCH',
      url: `/api/transacoes/${criada.id}`,
      headers,
      payload: corpo({ valor: '1.00' }),
    });
    const excluir = await app.inject({
      method: 'DELETE',
      url: `/api/transacoes/${criada.id}`,
      headers,
    });

    expect(editar.statusCode).toBe(409);
    expect(editar.json().error.code).toBe('LANCAMENTO_DE_LIBERACAO_LAZER');
    expect(excluir.statusCode).toBe(409);
    const detalhe = await app.inject({
      method: 'GET',
      url: `/api/transacoes/${criada.id}`,
      headers,
    });
    expect(detalhe.json().transacao.valor).toBe('45.00');
  });
});
