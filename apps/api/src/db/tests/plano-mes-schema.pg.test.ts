import type postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { inserirId, semearFamilia, type FamiliaSemeada } from './pg-fixtures.js';
import { aplicarMigrations, criarBancoDescartavel, type BancoDescartavel } from './pg-harness.js';

// Nova UI, Entrega 4 (PR 1): colunas e tabela do plano do mês, com as regras
// que o banco impõe sozinho (checks, índices e chaves compostas por família).
describe('schema do plano do mês (pg)', () => {
  let banco: BancoDescartavel;
  let sql: postgres.Sql;
  let a: FamiliaSemeada;
  let b: FamiliaSemeada;

  beforeAll(async () => {
    banco = await criarBancoDescartavel();
    await aplicarMigrations(banco.url);
    sql = banco.sql;
    a = await semearFamilia(sql, 'Alfa');
    b = await semearFamilia(sql, 'Beta');
    await sql`INSERT INTO usuario_familia (usuario_id, familia_id, role)
      VALUES (${a.usuarioId}, ${a.familiaId}, 'admin'), (${b.usuarioId}, ${b.familiaId}, 'admin')`;
  });

  afterAll(async () => {
    await banco?.descartar();
  });

  function inserirCategoria(f: FamiliaSemeada, nome: string, papel: string | null) {
    return sql`INSERT INTO categorias (familia_id, nome, tipo, criado_por, papel)
      VALUES (${f.familiaId}, ${nome}, 'despesa', ${f.usuarioId}, ${papel})`;
  }

  function inserirDespesa(
    f: FamiliaSemeada,
    extra: { dono?: string | null; daFamilia?: boolean; templateId?: string | null },
  ) {
    return sql`INSERT INTO transacoes (familia_id, tipo, valor, categoria_id, data, mes_referencia,
        usuario_registrou_id, lazer_de_usuario_id, lazer_da_familia, template_id)
      VALUES (${f.familiaId}, 'despesa', '10.00', ${f.categoriaId}, '2026-11-10', '2026-11',
        ${f.usuarioId}, ${extra.dono ?? null}, ${extra.daFamilia ?? false}, ${extra.templateId ?? null})`;
  }

  it('direito de lazer começa em zero e não aceita valor negativo', async () => {
    const [linha] = await sql`SELECT direito_lazer FROM usuario_familia
      WHERE usuario_id = ${a.usuarioId} AND familia_id = ${a.familiaId}`;
    expect(linha!.direito_lazer).toBe('0.00');
    await expect(
      sql`UPDATE usuario_familia SET direito_lazer = -1 WHERE familia_id = ${a.familiaId}`,
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('o papel da categoria só aceita "lazer"', async () => {
    await expect(inserirCategoria(a, 'Invalida', 'outro')).rejects.toMatchObject({
      code: '23514',
    });
  });

  it('uma família não tem duas categorias de lazer, mas outra família pode ter a sua', async () => {
    await inserirCategoria(a, 'Lazer', 'lazer');
    await expect(inserirCategoria(a, 'Diversão', 'lazer')).rejects.toMatchObject({
      code: '23505',
    });
    await inserirCategoria(b, 'Lazer', 'lazer');
    await inserirCategoria(a, 'Sem papel 1', null);
    await inserirCategoria(a, 'Sem papel 2', null);
  });

  it('o gasto não é de uma pessoa e "da família" ao mesmo tempo', async () => {
    await inserirDespesa(a, { dono: a.usuarioId });
    await inserirDespesa(a, { daFamilia: true });
    await expect(inserirDespesa(a, { dono: a.usuarioId, daFamilia: true })).rejects.toMatchObject({
      code: '23514',
    });
  });

  it('o modelo de origem precisa ser da mesma família', async () => {
    const modeloA = await inserirId(
      sql`INSERT INTO templates_transacao (familia_id, nome, tipo, criado_por)
        VALUES (${a.familiaId}, 'Aluguel', 'despesa', ${a.usuarioId}) RETURNING id`,
    );
    await inserirDespesa(a, { templateId: modeloA });
    await expect(inserirDespesa(b, { templateId: modeloA })).rejects.toMatchObject({
      code: '23503',
    });
  });

  it('apagar o modelo desvincula os lançamentos sem apagar a família deles', async () => {
    const modelo = await inserirId(
      sql`INSERT INTO templates_transacao (familia_id, nome, tipo, criado_por)
        VALUES (${a.familiaId}, 'Internet', 'despesa', ${a.usuarioId}) RETURNING id`,
    );
    const [lancamento] = await sql`INSERT INTO transacoes (familia_id, tipo, valor, categoria_id,
        data, mes_referencia, usuario_registrou_id, template_id)
      VALUES (${a.familiaId}, 'despesa', '99.00', ${a.categoriaId}, '2026-11-01', '2026-11',
        ${a.usuarioId}, ${modelo}) RETURNING id`;

    await sql`DELETE FROM templates_transacao WHERE id = ${modelo}`;

    const [depois] = await sql`SELECT familia_id, template_id FROM transacoes
      WHERE id = ${lancamento!.id as string}`;
    expect(depois).toMatchObject({ familia_id: a.familiaId, template_id: null });
  });

  describe('liberacoes_lazer', () => {
    function liberar(f: FamiliaSemeada, mes: string, valores = ['500.00', '120.00', '380.00']) {
      return sql`INSERT INTO liberacoes_lazer (familia_id, usuario_id, mes_referencia, direito,
          desconto, valor, liberado_por)
        VALUES (${f.familiaId}, ${f.usuarioId}, ${mes}, ${valores[0]!}, ${valores[1]!},
          ${valores[2]!}, ${f.usuarioId})`;
    }

    it('aceita uma liberação por família, pessoa e mês', async () => {
      await liberar(a, '2026-11');
      await expect(liberar(a, '2026-11')).rejects.toMatchObject({ code: '23505' });
      await liberar(a, '2026-12');
      await liberar(b, '2026-11');
    });

    it('não aceita valores negativos', async () => {
      await expect(liberar(a, '2027-01', ['-1.00', '0', '0'])).rejects.toMatchObject({
        code: '23514',
      });
    });

    it('a despesa liberada precisa ser da mesma família', async () => {
      const [tx] = await sql`SELECT id FROM transacoes WHERE familia_id = ${b.familiaId} LIMIT 1`;
      await expect(
        sql`INSERT INTO liberacoes_lazer (familia_id, usuario_id, mes_referencia, direito, desconto,
            valor, transacao_id, liberado_por)
          VALUES (${a.familiaId}, ${a.usuarioId}, '2027-02', '1', '0', '1', ${tx!.id as string},
            ${a.usuarioId})`,
      ).rejects.toMatchObject({ code: '23503' });
    });
  });

  it('remover o vínculo de um membro não é bloqueado por gasto nem liberação dele', async () => {
    const extra = await inserirId(
      sql`INSERT INTO users (nome, email, senha_hash)
        VALUES ('Saiu', 'saiu-plano@example.com', 'hash') RETURNING id`,
    );
    await sql`INSERT INTO usuario_familia (usuario_id, familia_id) VALUES (${extra}, ${a.familiaId})`;
    await inserirDespesa(a, { dono: extra });
    await sql`INSERT INTO liberacoes_lazer (familia_id, usuario_id, mes_referencia, direito,
        desconto, valor, liberado_por)
      VALUES (${a.familiaId}, ${extra}, '2026-11', '100', '0', '100', ${a.usuarioId})`;

    await sql`DELETE FROM usuario_familia WHERE usuario_id = ${extra} AND familia_id = ${a.familiaId}`;

    const [gasto] = await sql`SELECT count(*)::int AS n FROM transacoes
      WHERE lazer_de_usuario_id = ${extra}`;
    expect(gasto!.n).toBe(1);
  });
});
