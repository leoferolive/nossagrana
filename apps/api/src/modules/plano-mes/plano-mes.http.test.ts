import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildAppComFamiliasInMemory } from '../../shared/familia-access/tests/verificador-acesso-familia.in-memory.js';

/** GET /api/plano-mes pela app real com posse InMemory: validação, guarda de família e isolamento. */
describe('GET /api/plano-mes', () => {
  const app = buildAppComFamiliasInMemory();
  let headers: Record<string, string>;
  let familiaId: string;
  let outraFamiliaId: string;
  let usuarioId: string;

  async function registrarELogar(email: string) {
    await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { nome: 'Plano', email, senha: 'password123' },
    });
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email, senha: 'password123' },
    });
    return login.json<{ accessToken: string }>().accessToken;
  }

  async function criarFamilia(token: string, nome: string) {
    const res = await app.inject({
      method: 'POST',
      url: '/api/familias',
      headers: { authorization: `Bearer ${token}` },
      payload: { nome },
    });
    return res.json<{ familia: { id: string } }>().familia.id;
  }

  beforeAll(async () => {
    await app.ready();
    const token = await registrarELogar('plano-mes@example.com');
    const payload = token.split('.')[1] ?? '';
    usuarioId = (JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string }).sub;
    familiaId = await criarFamilia(token, 'Plano A');
    const tokenOutra = await registrarELogar('plano-mes-b@example.com');
    outraFamiliaId = await criarFamilia(tokenOutra, 'Plano B');
    headers = { authorization: `Bearer ${token}`, 'x-familia-id': familiaId };
    const planoMes = app.repositoriosInMemory?.planoMes;
    planoMes?.semearMembro({ familiaId, usuarioId, nome: 'Ana', direitoLazer: '250.00' });
    planoMes?.semearMembro({
      familiaId: outraFamiliaId,
      usuarioId: 'outra-pessoa',
      nome: 'Intrusa',
      direitoLazer: '9999.00',
    });
  });

  afterAll(() => app.close());

  const pedir = (mes: string, cabecalhos: Record<string, string> = headers) =>
    app.inject({ method: 'GET', url: `/api/plano-mes?mes=${mes}`, headers: cabecalhos });

  it('devolve o resumo do mês no envelope { data } só com os dados da família ativa', async () => {
    const res = await pedir('2026-11');

    expect(res.statusCode).toBe(200);
    const { data } = res.json();
    expect(data.mes).toBe('2026-11');
    expect(data.lazer.pessoas.map((p: { nome: string }) => p.nome)).toEqual(['Ana']);
    expect(data.sobra).toBe('-250.00');
  });

  it.each(['2026-13', '2026-1', 'novembro', ''])('mês inválido "%s": 400', async (mes) => {
    expect((await pedir(mes)).statusCode).toBe(400);
  });

  it('sem o mês: 400', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/plano-mes', headers });
    expect(res.statusCode).toBe(400);
  });

  it('sem login: 401', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/plano-mes?mes=2026-11' });
    expect(res.statusCode).toBe(401);
  });

  it('quem forja o x-familia-id de outra família recebe 403 e nada vaza', async () => {
    const res = await pedir('2026-11', { ...headers, 'x-familia-id': outraFamiliaId });

    expect(res.statusCode).toBe(403);
    expect(JSON.stringify(res.json())).not.toContain('Intrusa');
  });
});
