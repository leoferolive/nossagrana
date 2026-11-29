import { drizzle } from 'drizzle-orm/postgres-js';
import type postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { BarreiraDeTeste } from '../../modules/cofrinho/cofrinho.fakes.js';
import { AdminsFake, RelogioFixo } from '../../modules/plano-mes/plano-mes.fakes.js';
import { LiberacaoDuplicadaError } from '../../modules/plano-mes/plano-mes.errors.js';
import { DrizzleLiberacaoLazerRepository } from '../../modules/plano-mes/plano-mes.liberacao.repository.js';
import { LiberacaoLazerService } from '../../modules/plano-mes/plano-mes.liberacao.service.js';
import { DrizzlePlanoMesRepository } from '../../modules/plano-mes/plano-mes.repository.js';
import { PlanoMesService } from '../../modules/plano-mes/plano-mes.service.js';
import {
  criarRepositoriosLiberacaoDrizzle,
  criarUnitOfWorkLiberacaoDrizzle,
} from '../../modules/plano-mes/plano-mes.unit-of-work.js';
import type { LiberacaoRepositorios } from '../../modules/plano-mes/plano-mes.types.js';
import { ReferenciasSempreValidasFake } from '../../shared/referencia-ownership/referencia-ownership.fakes.js';
import type {
  ContextoUnidadeDeTrabalho,
  UnitOfWork,
} from '../../shared/unit-of-work/unit-of-work.types.js';
import { esperandoLock } from './pg-cofrinho.js';
import { inserirId } from './pg-fixtures.js';
import {
  aplicarMigrations,
  conectar,
  criarBancoDescartavel,
  type BancoDescartavel,
} from './pg-harness.js';

// Nova UI, Entrega 4 (PR 1): liberação do lazer no PostgreSQL real. Prova a
// ordem das escritas pelas FKs (liberação aponta para a despesa), a corrida de
// duas liberações da mesma pessoa e que a despesa liberada fica protegida.
const MES = '2026-11';

/**
 * Fake nomeada: decora a unidade de trabalho e, na PRIMEIRA vez que
 * `planoMes.travarMembro` conclui (linha do vínculo já travada), segura a
 * unidade até a barreira ser liberada — dá ao teste uma janela determinística
 * para a segunda requisição tentar o mesmo lock.
 */
class UnidadeQuePausaAposTravar implements UnitOfWork<LiberacaoRepositorios> {
  private pausou = false;

  constructor(
    private readonly interna: UnitOfWork<LiberacaoRepositorios>,
    private readonly barreira: BarreiraDeTeste,
  ) {}

  executar<T>(
    trabalho: (contexto: ContextoUnidadeDeTrabalho<LiberacaoRepositorios>) => Promise<T>,
  ): Promise<T> {
    return this.interna.executar((contexto) =>
      trabalho({ ...contexto, repos: this.pausar(contexto.repos) }),
    );
  }

  private pausar(repos: LiberacaoRepositorios): LiberacaoRepositorios {
    const travar = repos.planoMes.travarMembro.bind(repos.planoMes);
    const planoMes = Object.create(repos.planoMes) as LiberacaoRepositorios['planoMes'];
    planoMes.travarMembro = async (input) => {
      const membro = await travar(input);
      if (!this.pausou) {
        this.pausou = true;
        await this.barreira.alcancar();
      }
      return membro;
    };
    return { ...repos, planoMes };
  }
}

describe('liberação do lazer no PostgreSQL', () => {
  let banco: BancoDescartavel;
  let sql: postgres.Sql;
  let observador: postgres.Sql;
  let conexaoA: postgres.Sql;
  let conexaoB: postgres.Sql;
  let familiaId: string;
  let ana: string;
  let bia: string;
  let categoriaLazerId: string;
  let cartaoId: string;
  const relogio = new RelogioFixo('2026-11-17');

  const servicoCom = (conexao: postgres.Sql, barreira?: BarreiraDeTeste) => {
    const db = drizzle(conexao);
    const uow = criarUnitOfWorkLiberacaoDrizzle(db);
    return new LiberacaoLazerService({
      unitOfWork: barreira ? new UnidadeQuePausaAposTravar(uow, barreira) : uow,
      planoMes: new DrizzlePlanoMesRepository(db),
      referencias: new ReferenciasSempreValidasFake(),
      admins: new AdminsFake([{ familiaId, usuarioId: ana }]),
      relogio,
    });
  };

  const liberar = (servico: LiberacaoLazerService, usuarioIds: string[]) =>
    servico.liberar({ familiaId, atorId: ana, mes: MES, usuarioIds }, null);

  async function estado(usuarioId: string) {
    const [lib] = await sql`SELECT direito, desconto, valor, transacao_id FROM liberacoes_lazer
      WHERE familia_id = ${familiaId} AND usuario_id = ${usuarioId} AND mes_referencia = ${MES}`;
    const despesas = await sql`SELECT valor FROM transacoes
      WHERE familia_id = ${familiaId} AND lazer_de_usuario_id = ${usuarioId}
        AND categoria_id = ${categoriaLazerId} AND mes_referencia = ${MES}`;
    return { lib, despesas: despesas.map((d) => d.valor as string) };
  }

  const definirDireito = (usuarioId: string, valor: string) =>
    sql`UPDATE usuario_familia SET direito_lazer = ${valor}
      WHERE familia_id = ${familiaId} AND usuario_id = ${usuarioId}`;

  const comprarNoCartao = (valor: string, usuarioId: string) =>
    sql`INSERT INTO transacoes (familia_id, tipo, valor, categoria_id, data, mes_referencia,
        metodo_pagamento_id, usuario_registrou_id)
      VALUES (${familiaId}, 'despesa', ${valor}, ${categoriaLazerId}, '2026-11-10', ${MES},
        ${cartaoId}, ${usuarioId})`;

  beforeAll(async () => {
    banco = await criarBancoDescartavel();
    await aplicarMigrations(banco.url);
    sql = banco.sql;
    observador = conectar(banco.url);
    conexaoA = conectar(banco.url);
    conexaoB = conectar(banco.url);
    const usuario = (nome: string) =>
      inserirId(
        sql`INSERT INTO users (nome, email, senha_hash)
          VALUES (${nome}, ${`${nome}@example.com`}, 'hash') RETURNING id`,
      );
    [ana, bia] = [await usuario('ana'), await usuario('bia')];
    familiaId = await inserirId(sql`INSERT INTO familias (nome) VALUES ('Lazer') RETURNING id`);
    await sql`INSERT INTO usuario_familia (usuario_id, familia_id, role, direito_lazer)
      VALUES (${ana}, ${familiaId}, 'admin', '500.00'), (${bia}, ${familiaId}, 'membro', '300.00')`;
    categoriaLazerId = await inserirId(
      sql`INSERT INTO categorias (familia_id, nome, tipo, papel, criado_por)
        VALUES (${familiaId}, 'Lazer', 'despesa', 'lazer', ${ana}) RETURNING id`,
    );
    cartaoId = await inserirId(
      sql`INSERT INTO metodos_pagamento (familia_id, nome, tipo, data_fechamento, data_vencimento,
            usuario_dono_id)
        VALUES (${familiaId}, 'Azul', 'credito', 5, 15, ${ana}) RETURNING id`,
    );
  });

  afterAll(async () => {
    await Promise.all([observador?.end(), conexaoA?.end(), conexaoB?.end()]);
    await banco?.descartar();
  });

  it('liberar, refazer (X para Y, X para 0, 0 para X) e desfazer respeitam as FKs', async () => {
    const servico = servicoCom(conexaoA);
    await comprarNoCartao('100.00', ana);

    await liberar(servico, [ana]);
    expect(await estado(ana)).toMatchObject({
      lib: { direito: '500.00', desconto: '100.00', valor: '400.00' },
      despesas: ['400.00'],
    });

    await definirDireito(ana, '600.00'); // X para Y
    await liberar(servico, [ana]);
    expect((await estado(ana)).despesas).toEqual(['500.00']);

    await comprarNoCartao('900.00', ana); // X para 0 (desconto passa do direito)
    await liberar(servico, [ana]);
    expect(await estado(ana)).toMatchObject({
      lib: { valor: '0.00', transacao_id: null },
      despesas: [],
    });

    await definirDireito(ana, '2000.00'); // 0 para X
    await liberar(servico, [ana]);
    const refeita = await estado(ana);
    expect(refeita.despesas).toEqual(['1000.00']);
    expect(refeita.lib?.transacao_id).not.toBeNull();

    await servico.desfazer({ familiaId, mes: MES, usuarioId: ana });
    expect(await estado(ana)).toEqual({ lib: undefined, despesas: [] });
  });

  it('o resumo do plano enxerga a liberação gravada', async () => {
    const servico = servicoCom(conexaoA);
    await liberar(servico, [bia]);

    const plano = await new PlanoMesService(new DrizzlePlanoMesRepository(drizzle(sql))).resumo({
      familiaId,
      mes: MES,
    });

    const pessoa = plano.lazer.pessoas.find((p) => p.usuarioId === bia);
    expect(pessoa?.liberacao).toMatchObject({ direito: '300.00', valor: '300.00' });
  });

  it('a despesa liberada não pode ser apagada direto: a FK da liberação a protege', async () => {
    const { lib } = await estado(bia);

    await expect(
      sql`DELETE FROM transacoes WHERE id = ${lib!.transacao_id as string}`,
    ).rejects.toMatchObject({
      code: '23503',
    });
  });

  it('duas liberações ao mesmo tempo da mesma pessoa deixam uma liberação e uma despesa', async () => {
    const familiaCorrida = await inserirId(
      sql`INSERT INTO familias (nome) VALUES ('Corrida') RETURNING id`,
    );
    const dona = await inserirId(
      sql`INSERT INTO users (nome, email, senha_hash)
        VALUES ('dona', 'dona-corrida@example.com', 'hash') RETURNING id`,
    );
    await sql`INSERT INTO usuario_familia (usuario_id, familia_id, role, direito_lazer)
      VALUES (${dona}, ${familiaCorrida}, 'admin', '800.00')`;
    await sql`INSERT INTO categorias (familia_id, nome, tipo, papel, criado_por)
      VALUES (${familiaCorrida}, 'Lazer', 'despesa', 'lazer', ${dona})`;
    const montar = (conexao: postgres.Sql, barreira?: BarreiraDeTeste) => {
      const db = drizzle(conexao);
      const uow = criarUnitOfWorkLiberacaoDrizzle(db);
      return new LiberacaoLazerService({
        unitOfWork: barreira ? new UnidadeQuePausaAposTravar(uow, barreira) : uow,
        planoMes: new DrizzlePlanoMesRepository(db),
        referencias: new ReferenciasSempreValidasFake(),
        admins: new AdminsFake([]),
        relogio,
      });
    };
    const entrada = { familiaId: familiaCorrida, atorId: dona, mes: MES, usuarioIds: [dona] };
    const barreira = new BarreiraDeTeste();

    const primeira = Promise.allSettled([montar(conexaoA, barreira).liberar(entrada, null)]);
    await barreira.alcancada;
    const segunda = Promise.allSettled([montar(conexaoB).liberar(entrada, null)]);
    await expect.poll(() => esperandoLock(observador), { timeout: 5_000 }).toBe(1);
    barreira.liberar();
    const [[a], [b]] = await Promise.all([primeira, segunda]);

    expect([a.status, b.status]).toEqual(['fulfilled', 'fulfilled']);
    const acoes = [a, b].map((r) =>
      r.status === 'fulfilled' && r.value.tipo === 'executada'
        ? r.value.valor.liberacoes[0]?.acao
        : null,
    );
    expect(acoes.sort()).toEqual(['liberada', 'refeita']);
    const [liberacoes] = await sql`SELECT count(*)::int AS n FROM liberacoes_lazer
      WHERE familia_id = ${familiaCorrida}`;
    const [despesas] = await sql`SELECT count(*)::int AS n FROM transacoes
      WHERE familia_id = ${familiaCorrida}`;
    expect([liberacoes?.n, despesas?.n]).toEqual([1, 1]);
  });

  it('quem saiu da família continua com a liberação e ela pode ser desfeita', async () => {
    const [semMembro] = await sql`SELECT usuario_id FROM liberacoes_lazer
      WHERE familia_id = ${familiaId} AND usuario_id = ${bia}`;
    expect(semMembro).toBeDefined();
    await sql`DELETE FROM usuario_familia WHERE usuario_id = ${bia} AND familia_id = ${familiaId}`;

    await servicoCom(conexaoA).desfazer({ familiaId, mes: MES, usuarioId: bia });

    expect(await estado(bia)).toEqual({ lib: undefined, despesas: [] });
  });

  it('sem o lock, a segunda criação bate no índice único e vira LiberacaoDuplicadaError (409)', async () => {
    const repo = new DrizzleLiberacaoLazerRepository(drizzle(sql));
    const nova = {
      familiaId,
      usuarioId: ana,
      mesReferencia: '2027-03',
      direito: '1.00',
      desconto: '0.00',
      valor: '1.00',
      transacaoId: null,
      liberadoPor: ana,
    };
    await repo.criar(nova);

    const erro = await repo.criar(nova).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(LiberacaoDuplicadaError);
    expect(erro).toMatchObject({ statusHttp: 409, code: 'LIBERACAO_DUPLICADA' });
    const [linhas] = await sql`SELECT count(*)::int AS n FROM liberacoes_lazer
      WHERE familia_id = ${familiaId} AND mes_referencia = '2027-03'`;
    expect(linhas?.n).toBe(1);
  });

  it('criarRepositoriosLiberacaoDrizzle monta os quatro repositórios sobre o mesmo executor', () => {
    const repos = criarRepositoriosLiberacaoDrizzle(drizzle(sql));

    expect(Object.keys(repos).sort()).toEqual([
      'idempotencia',
      'liberacoes',
      'planoMes',
      'transacoes',
    ]);
  });
});
