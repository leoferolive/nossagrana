import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { buildAppComFamiliasInMemory } from '../../shared/familia-access/tests/verificador-acesso-familia.in-memory.js';
import { InMemoryLiberacaoLazerRepository } from './plano-mes.liberacao.repository.js';
import { LiberacaoDuplicadaError } from './plano-mes.errors.js';
import { RelogioSaoPaulo } from './plano-mes.relogio.js';

/**
 * Direito e liberação do lazer pela app real (InMemory compartilhado): o POST
 * grava, o GET do plano enxerga a liberação e o PATCH da despesa é recusado, o
 * que só acontece se as três rotas leem as liberações da MESMA fonte.
 */
describe('/api/plano-mes — direito e liberação do lazer', () => {
  const app = buildAppComFamiliasInMemory();
  const mes = new RelogioSaoPaulo().mesCorrente();
  let admin: Record<string, string>;
  let membro: Record<string, string>;
  let familiaId: string;
  let adminId: string;
  let membroId: string;

  const sub = (token: string) =>
    (JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as { sub: string })
      .sub;

  async function login(email: string) {
    await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { nome: email.split('@')[0], email, senha: 'password123' },
    });
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email, senha: 'password123' },
    });
    return res.json<{ accessToken: string }>().accessToken;
  }

  beforeAll(async () => {
    await app.ready();
    const tokenAdmin = await login('lazer-admin@example.com');
    const tokenMembro = await login('lazer-membro@example.com');
    adminId = sub(tokenAdmin);
    membroId = sub(tokenMembro);
    const criada = await app.inject({
      method: 'POST',
      url: '/api/familias',
      headers: { authorization: `Bearer ${tokenAdmin}` },
      payload: { nome: 'Familia Lazer' },
    });
    familiaId = criada.json<{ familia: { id: string } }>().familia.id;
    const repos = app.repositoriosInMemory!;
    const convite = await repos.familias.createInvite({ familiaId, criadoPor: adminId });
    await repos.familias.joinByInvite({ codigo: convite!.codigo, usuarioId: membroId });
    const categoria = await repos.categorias.create({
      familiaId,
      nome: 'Lazer',
      tipo: 'despesa',
      criadoPor: adminId,
      papel: 'lazer',
    });
    repos.planoMes.semearCategoriaLazer(familiaId, categoria.id);
    repos.planoMes.semearMembro({
      familiaId,
      usuarioId: adminId,
      nome: 'Admin',
      direitoLazer: '0.00',
    });
    repos.planoMes.semearMembro({
      familiaId,
      usuarioId: membroId,
      nome: 'Membro',
      direitoLazer: '0.00',
    });
    admin = { authorization: `Bearer ${tokenAdmin}`, 'x-familia-id': familiaId };
    membro = { authorization: `Bearer ${tokenMembro}`, 'x-familia-id': familiaId };
  });

  afterAll(() => app.close());

  const definirDireito = (headers: Record<string, string>, usuarioId: string, valor: string) =>
    app.inject({
      method: 'PUT',
      url: `/api/plano-mes/direito-lazer/${usuarioId}`,
      headers,
      payload: { valor },
    });
  const liberar = (extra: Record<string, string> = {}, usuarioIds = [membroId]) =>
    app.inject({
      method: 'POST',
      url: '/api/plano-mes/lazer',
      headers: { ...admin, ...extra },
      payload: { mes, usuarioIds },
    });
  const plano = async () =>
    (await app.inject({ method: 'GET', url: `/api/plano-mes?mes=${mes}`, headers: admin })).json()
      .data;

  it('admin define o direito e o resumo mostra; membro comum recebe 403', async () => {
    const ok = await definirDireito(admin, membroId, '200.00');
    const negado = await definirDireito(membro, membroId, '9999.00');

    expect(ok.statusCode).toBe(200);
    expect(ok.json().data).toEqual({ usuarioId: membroId, direito: '200.00' });
    expect(negado.statusCode).toBe(403);
    expect(negado.json().error.code).toBe('APENAS_ADMIN');
    const pessoa = (await plano()).lazer.pessoas.find(
      (p: { usuarioId: string }) => p.usuarioId === membroId,
    );
    expect(pessoa.direito).toBe('200.00');
  });

  it('o limite de dígitos é o do conversor: 11 dígitos inteiros dão 400, 10 são aceitos', async () => {
    const recusado = await definirDireito(admin, membroId, '10000000000.00');
    const aceito = await definirDireito(admin, membroId, '9999999999.99');

    expect(recusado.statusCode).toBe(400);
    expect(recusado.body).toContain('10000000000.00');
    expect(aceito.statusCode).toBe(200);
    expect(aceito.json().data.direito).toBe('9999999999.99');
    await definirDireito(admin, membroId, '200.00');
  });

  it('transação e modelo recusam mais dígitos do que o conversor do plano suporta', async () => {
    const payload = {
      tipo: 'despesa',
      valor: '10000000000.00',
      categoriaId: await categoriaLazer(),
      data: `${mes}-10`,
    };
    const transacao = await app.inject({
      method: 'POST',
      url: '/api/transacoes',
      headers: admin,
      payload,
    });
    const modelo = await app.inject({
      method: 'POST',
      url: '/api/templates-transacao',
      headers: admin,
      payload: { nome: 'Enorme', tipo: 'despesa', valorPadrao: '10000000000.00' },
    });

    expect([transacao.statusCode, modelo.statusCode]).toEqual([400, 400]);
  });

  it.each(['-1', 'abc', '1.234', ''])('valor inválido "%s": 400', async (valor) => {
    expect((await definirDireito(admin, membroId, valor)).statusCode).toBe(400);
  });

  it('pessoa de outra família: 422', async () => {
    const res = await definirDireito(admin, '11111111-1111-4111-8111-111111111111', '1.00');

    expect(res.statusCode).toBe(422);
    expect(res.json().error.code).toBe('REFERENCIA_INVALIDA');
  });

  it('liberar: o plano enxerga a liberação e a despesa fica protegida contra editar e excluir', async () => {
    const res = await liberar();

    expect(res.statusCode).toBe(200);
    const [resultado] = res.json().data.liberacoes;
    expect(resultado).toMatchObject({ usuarioId: membroId, acao: 'liberada', valor: '200.00' });
    const pessoa = (await plano()).lazer.pessoas.find(
      (p: { usuarioId: string }) => p.usuarioId === membroId,
    );
    expect(pessoa.liberacao).toMatchObject({ valor: '200.00', transacaoId: resultado.transacaoId });

    const editar = await app.inject({
      method: 'PATCH',
      url: `/api/transacoes/${resultado.transacaoId}`,
      headers: admin,
      payload: {
        tipo: 'despesa',
        valor: '1.00',
        categoriaId: pessoa.liberacao && (await categoriaLazer()),
        data: `${mes}-10`,
      },
    });
    const excluir = await app.inject({
      method: 'DELETE',
      url: `/api/transacoes/${resultado.transacaoId}`,
      headers: admin,
    });
    expect(editar.statusCode).toBe(409);
    expect(editar.json().error.code).toBe('LANCAMENTO_DE_LIBERACAO_LAZER');
    expect(excluir.statusCode).toBe(409);
  });

  it('liberar de novo refaz sem duplicar a despesa', async () => {
    await definirDireito(admin, membroId, '250.00');

    const res = await liberar();

    expect(res.json().data.liberacoes[0]).toMatchObject({ acao: 'refeita', valor: '250.00' });
    const lista = await app.inject({
      method: 'GET',
      url: `/api/transacoes?mesReferencia=${mes}`,
      headers: admin,
    });
    expect(lista.json().transacoes).toHaveLength(1);
  });

  it('Idempotency-Key: o reenvio devolve a mesma resposta com o header de replay', async () => {
    const chave = { 'idempotency-key': 'liberar-http-0001' };
    const primeira = await liberar(chave, [adminId]);
    const segunda = await liberar(chave, [adminId]);

    expect(segunda.statusCode).toBe(200);
    expect(segunda.headers['idempotent-replayed']).toBe('true');
    expect(segunda.json()).toEqual(primeira.json());
  });

  it('mês passado: 409 MES_FECHADO_PARA_LAZER na liberação e no desfazer', async () => {
    const liberarPassado = await app.inject({
      method: 'POST',
      url: '/api/plano-mes/lazer',
      headers: admin,
      payload: { mes: '2020-01', usuarioIds: [membroId] },
    });
    const desfazerPassado = await app.inject({
      method: 'DELETE',
      url: `/api/plano-mes/lazer/${membroId}?mes=2020-01`,
      headers: admin,
    });

    expect(liberarPassado.statusCode).toBe(409);
    expect(desfazerPassado.statusCode).toBe(409);
    expect(desfazerPassado.json().error.code).toBe('MES_FECHADO_PARA_LAZER');
  });

  it('liberação duplicada (disputa pelo índice único): 409 com o código, não 500', async () => {
    // A unidade de trabalho trabalha sobre cópias dos repositórios: o espião vai no protótipo.
    const buscar = vi
      .spyOn(InMemoryLiberacaoLazerRepository.prototype, 'buscar')
      .mockResolvedValue(null);
    const criar = vi
      .spyOn(InMemoryLiberacaoLazerRepository.prototype, 'criar')
      .mockRejectedValue(new LiberacaoDuplicadaError(membroId, mes));

    const res = await liberar({}, [membroId]);
    buscar.mockRestore();
    criar.mockRestore();

    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe('LIBERACAO_DUPLICADA');
  });

  it('corpo inválido: 400 (mês, lista vazia e id mal formado)', async () => {
    for (const payload of [
      { mes: '2026-13', usuarioIds: [membroId] },
      { mes, usuarioIds: [] },
      { mes, usuarioIds: ['nao-e-uuid'] },
    ]) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/plano-mes/lazer',
        headers: admin,
        payload,
      });
      expect(res.statusCode, res.body).toBe(400);
    }
  });

  it('desfazer remove a liberação e a despesa; desfazer de novo dá 404', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: `/api/plano-mes/lazer/${membroId}?mes=${mes}`,
      headers: admin,
    });
    const outra = await app.inject({
      method: 'DELETE',
      url: `/api/plano-mes/lazer/${membroId}?mes=${mes}`,
      headers: admin,
    });

    expect(res.statusCode).toBe(204);
    expect(outra.statusCode).toBe(404);
    const pessoa = (await plano()).lazer.pessoas.find(
      (p: { usuarioId: string }) => p.usuarioId === membroId,
    );
    expect(pessoa.liberacao).toBeNull();
  });

  it('sem login: 401; forjar a família de outro: 403', async () => {
    const semLogin = await app.inject({
      method: 'POST',
      url: '/api/plano-mes/lazer',
      payload: { mes, usuarioIds: [membroId] },
    });
    const forjado = await app.inject({
      method: 'DELETE',
      url: `/api/plano-mes/lazer/${membroId}?mes=${mes}`,
      headers: { ...admin, 'x-familia-id': '22222222-2222-4222-8222-222222222222' },
    });

    expect(semLogin.statusCode).toBe(401);
    expect(forjado.statusCode).toBe(403);
  });

  async function categoriaLazer(): Promise<string> {
    const lista = await app.repositoriosInMemory!.categorias.listByFamiliaId({ familiaId });
    return lista.find((c) => c.papel === 'lazer')!.id;
  }
});
