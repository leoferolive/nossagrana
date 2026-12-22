import { drizzle } from 'drizzle-orm/postgres-js';
import type postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DrizzlePlanoMesRepository } from '../../modules/plano-mes/plano-mes.repository.js';
import { PlanoMesService } from '../../modules/plano-mes/plano-mes.service.js';
import { inserirId } from './pg-fixtures.js';
import { aplicarMigrations, criarBancoDescartavel, type BancoDescartavel } from './pg-harness.js';

// Nova UI, Entrega 4 (PR 1): o resumo do plano do mês lido do PostgreSQL real,
// com dois cartões (um que vence no mesmo mês e outro no mês seguinte) e uma
// família vizinha com dados parecidos.
interface Familia {
  familiaId: string;
  ana: string;
  bia: string;
  categoriaLazerId: string;
  cartaoX: string;
  cartaoY: string;
}

describe('plano do mês no PostgreSQL', () => {
  let banco: BancoDescartavel;
  let sql: postgres.Sql;
  let servico: PlanoMesService;
  let a: Familia;
  let b: Familia;

  async function semearFamilia(nome: string, direitos: [string, string]): Promise<Familia> {
    const usuario = (n: string) =>
      inserirId(
        sql`INSERT INTO users (nome, email, senha_hash)
          VALUES (${n}, ${`${n}-${nome}@example.com`.toLowerCase()}, 'hash') RETURNING id`,
      );
    const [ana, bia] = [await usuario('Ana'), await usuario('Bia')];
    const familiaId = await inserirId(
      sql`INSERT INTO familias (nome) VALUES (${nome}) RETURNING id`,
    );
    await sql`INSERT INTO usuario_familia (usuario_id, familia_id, role, direito_lazer)
      VALUES (${ana}, ${familiaId}, 'admin', ${direitos[0]}),
             (${bia}, ${familiaId}, 'membro', ${direitos[1]})`;
    const categoriaLazerId = await inserirId(
      sql`INSERT INTO categorias (familia_id, nome, tipo, papel, criado_por)
        VALUES (${familiaId}, 'Lazer', 'despesa', 'lazer', ${ana}) RETURNING id`,
    );
    const cartao = (nomeCartao: string, fecha: number, vence: number) =>
      inserirId(
        sql`INSERT INTO metodos_pagamento (familia_id, nome, tipo, data_fechamento,
              data_vencimento, usuario_dono_id)
          VALUES (${familiaId}, ${nomeCartao}, 'credito', ${fecha}, ${vence}, ${ana}) RETURNING id`,
      );
    return {
      familiaId,
      ana,
      bia,
      categoriaLazerId,
      cartaoX: await cartao('Roxo', 25, 5),
      cartaoY: await cartao('Azul', 5, 15),
    };
  }

  function comprar(
    f: Familia,
    cartaoId: string,
    mesReferencia: string,
    valor: string,
    dono: { lazerDe?: string; registrou?: string; daFamilia?: boolean } = {},
  ) {
    return sql`INSERT INTO transacoes (familia_id, tipo, valor, categoria_id, data, mes_referencia,
        metodo_pagamento_id, usuario_registrou_id, lazer_de_usuario_id, lazer_da_familia)
      VALUES (${f.familiaId}, 'despesa', ${valor}, ${f.categoriaLazerId}, ${`${mesReferencia}-10`},
        ${mesReferencia}, ${cartaoId}, ${dono.registrou ?? f.ana}, ${dono.lazerDe ?? null},
        ${dono.daFamilia ?? false})`;
  }

  beforeAll(async () => {
    banco = await criarBancoDescartavel();
    await aplicarMigrations(banco.url);
    sql = banco.sql;
    servico = new PlanoMesService(new DrizzlePlanoMesRepository(drizzle(sql)));
    a = await semearFamilia('Alfa', ['500.00', '300.00']);
    b = await semearFamilia('Beta', ['9000.00', '8000.00']);
    // Família A: cada compra cai no mês de vencimento do cartão dela.
    await comprar(a, a.cartaoX, '2026-10', '120.50'); // vence em novembro: Ana
    await comprar(a, a.cartaoX, '2026-11', '40.00'); // vence em dezembro
    await comprar(a, a.cartaoY, '2026-11', '70.00', { lazerDe: a.bia, registrou: a.ana }); // Bia
    await comprar(a, a.cartaoY, '2026-10', '33.00'); // vence em outubro
    await comprar(a, a.cartaoY, '2026-11', '55.00', { daFamilia: true }); // de ninguém
    // Família B com valores parecidos, que não podem aparecer em A.
    await comprar(b, b.cartaoX, '2026-10', '999.00');
    await comprar(b, b.cartaoY, '2026-11', '888.00', { lazerDe: b.bia });
  });

  afterAll(async () => {
    await banco?.descartar();
  });

  it('desconta de cada pessoa só o que vence em novembro, na ordem da família', async () => {
    const { lazer } = await servico.resumo({ familiaId: a.familiaId, mes: '2026-11' });

    expect(lazer.categoriaLazerConfigurada).toBe(true);
    expect(lazer.pessoas.map((p) => [p.nome, p.direito, p.desconto, p.disponivel])).toEqual([
      ['Ana', '500.00', '120.50', '379.50'],
      ['Bia', '300.00', '70.00', '230.00'],
    ]);
    expect(lazer.pessoas[0]?.compras[0]).toMatchObject({ cartaoNome: 'Roxo', valor: '120.50' });
  });

  it('em dezembro entra a compra do cartão que vence no mês seguinte', async () => {
    const { lazer } = await servico.resumo({ familiaId: a.familiaId, mes: '2026-12' });

    expect(lazer.pessoas.map((p) => p.desconto)).toEqual(['40.00', '0.00']);
  });

  it('a outra família vê só os dados dela', async () => {
    const { lazer } = await servico.resumo({ familiaId: b.familiaId, mes: '2026-11' });

    expect(lazer.pessoas.map((p) => [p.direito, p.desconto])).toEqual([
      ['9000.00', '999.00'],
      ['8000.00', '888.00'],
    ]);
  });

  it('família sem categoria de lazer volta sem descontos', async () => {
    await sql`UPDATE categorias SET papel = NULL WHERE id = ${b.categoriaLazerId}`;

    const { lazer } = await servico.resumo({ familiaId: b.familiaId, mes: '2026-11' });
    await sql`UPDATE categorias SET papel = 'lazer' WHERE id = ${b.categoriaLazerId}`;

    expect(lazer.categoriaLazerConfigurada).toBe(false);
    expect(lazer.pessoas.map((p) => p.desconto)).toEqual(['0.00', '0.00']);
  });

  it('categoria de lazer desativada volta como não configurada', async () => {
    await sql`UPDATE categorias SET ativo = false WHERE id = ${b.categoriaLazerId}`;

    const { lazer } = await servico.resumo({ familiaId: b.familiaId, mes: '2026-11' });
    await sql`UPDATE categorias SET ativo = true WHERE id = ${b.categoriaLazerId}`;

    expect(lazer.categoriaLazerConfigurada).toBe(false);
  });

  it('os passos somam o lançado por modelo no mês e só dos modelos ativos', async () => {
    const modelo = (nome: string, tipo: string, padrao: string, cofrinhoId: string | null = null) =>
      inserirId(
        sql`INSERT INTO templates_transacao (familia_id, nome, tipo, valor_padrao, cofrinho_id,
              categoria_id, criado_por)
          VALUES (${a.familiaId}, ${nome}, ${tipo}, ${padrao}, ${cofrinhoId},
            ${a.categoriaLazerId}, ${a.ana}) RETURNING id`,
      );
    const aluguel = await modelo('Aluguel', 'despesa', '2000.00');
    const desativado = await modelo('Antigo', 'despesa', '10.00');
    await sql`UPDATE templates_transacao SET ativo = false WHERE id = ${desativado}`;
    const lancar = (templateId: string, mes: string, valor: string) =>
      sql`INSERT INTO transacoes (familia_id, tipo, valor, categoria_id, data, mes_referencia,
          usuario_registrou_id, template_id)
        VALUES (${a.familiaId}, 'despesa', ${valor}, ${a.categoriaLazerId}, ${`${mes}-01`}, ${mes},
          ${a.ana}, ${templateId})`;
    await lancar(aluguel, '2026-11', '1500.00');
    await lancar(aluguel, '2026-11', '500.50');
    await lancar(aluguel, '2026-10', '1.00');

    const { passos, sobra } = await servico.resumo({ familiaId: a.familiaId, mes: '2026-11' });

    expect(passos.contasFixas.itens).toEqual([
      expect.objectContaining({ nome: 'Aluguel', lancado: true, valorLancado: '2000.50' }),
    ]);
    expect(passos.contasFixas.subtotal).toBe('2000.50');
    // receitas 0 - fixas 2000.50 - cofrinhos 0 - direitos (500 + 300)
    expect(sobra).toBe('-2800.50');
    const outra = await servico.resumo({ familiaId: b.familiaId, mes: '2026-11' });
    expect(outra.passos.contasFixas.itens).toEqual([]);
  });
});
