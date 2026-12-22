import type postgres from 'postgres';
import { afterEach, describe, expect, it } from 'vitest';

import { inserirId, semearFamilia, type FamiliaSemeada } from './pg-fixtures.js';
import {
  aplicarMigrations,
  aplicarMigrationsAntesDe,
  criarBancoDescartavel,
  reaplicarMigration,
  type BancoDescartavel,
} from './pg-harness.js';

// Nova UI, Entrega 4 (PR 1): a categoria de lazer é marcada pelo papel. A
// migration marca a categoria de despesa chamada exatamente "Lazer" (ativa) de
// cada família que tem uma só.
const MIGRATION = '0017_categoria_lazer_papel';

function inserirCategoria(
  sql: postgres.Sql,
  f: FamiliaSemeada,
  nome: string,
  tipo: 'receita' | 'despesa' = 'despesa',
  ativo = true,
): Promise<string> {
  return inserirId(
    sql`INSERT INTO categorias (familia_id, nome, tipo, ativo, criado_por)
        VALUES (${f.familiaId}, ${nome}, ${tipo}, ${ativo}, ${f.usuarioId}) RETURNING id`,
  );
}

async function papelDe(sql: postgres.Sql, id: string): Promise<string | null> {
  const [row] = await sql`SELECT papel FROM categorias WHERE id = ${id}`;
  return row!.papel as string | null;
}

describe('migration 0017: categoria de lazer marcada pelo papel (pg)', () => {
  let banco: BancoDescartavel;

  afterEach(async () => {
    await banco.descartar();
  });

  async function legado(): Promise<FamiliaSemeada> {
    banco = await criarBancoDescartavel();
    await aplicarMigrationsAntesDe(banco.url, MIGRATION);
    return semearFamilia(banco.sql, 'Legada');
  }

  it('marca a categoria "Lazer" de despesa e não toca nas demais', async () => {
    const f = await legado();
    const vizinha = await semearFamilia(banco.sql, 'Vizinha');
    const lazer = await inserirCategoria(banco.sql, f, 'Lazer');
    const lazerVizinha = await inserirCategoria(banco.sql, vizinha, 'Lazer');
    const lazerReceita = await inserirCategoria(banco.sql, f, 'Lazer', 'receita');
    const outroNome = await inserirCategoria(banco.sql, f, 'Lazer e viagens');

    await aplicarMigrations(banco.url);

    expect(await papelDe(banco.sql, lazer)).toBe('lazer');
    expect(await papelDe(banco.sql, lazerVizinha)).toBe('lazer');
    expect(await papelDe(banco.sql, lazerReceita)).toBeNull();
    expect(await papelDe(banco.sql, outroNome)).toBeNull();
    expect(await papelDe(banco.sql, f.categoriaId)).toBeNull();
  });

  it('não marca nenhuma quando a família tem duas "Lazer" ativas', async () => {
    const f = await legado();
    const primeira = await inserirCategoria(banco.sql, f, 'Lazer');
    const segunda = await inserirCategoria(banco.sql, f, 'Lazer');

    await aplicarMigrations(banco.url);

    expect(await papelDe(banco.sql, primeira)).toBeNull();
    expect(await papelDe(banco.sql, segunda)).toBeNull();
  });

  it('ignora a "Lazer" desativada e marca a ativa', async () => {
    const f = await legado();
    const antiga = await inserirCategoria(banco.sql, f, 'Lazer', 'despesa', false);
    const ativa = await inserirCategoria(banco.sql, f, 'Lazer');

    await aplicarMigrations(banco.url);

    expect(await papelDe(banco.sql, antiga)).toBeNull();
    expect(await papelDe(banco.sql, ativa)).toBe('lazer');
  });

  it('rodar de novo mantém o resultado e não duplica a marca', async () => {
    const f = await legado();
    const lazer = await inserirCategoria(banco.sql, f, 'Lazer');
    await aplicarMigrations(banco.url);
    const vizinha = await semearFamilia(banco.sql, 'Nova');
    const depois = await inserirCategoria(banco.sql, vizinha, 'Lazer');

    await reaplicarMigration(banco.sql, MIGRATION);

    expect(await papelDe(banco.sql, lazer)).toBe('lazer');
    expect(await papelDe(banco.sql, depois)).toBe('lazer');
  });
});
