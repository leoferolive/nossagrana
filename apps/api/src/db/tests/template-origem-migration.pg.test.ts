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

// Nova UI, Entrega 4 (PR 1): lançamentos criados a partir de um modelo passam a
// guardar o modelo de origem. A migration liga os do mês corrente que batem
// exatamente com um único modelo (nome, dia 1, tipo e categoria; aporte de
// cofrinho pelo cofrinho) e não toca no resto.
const MIGRATION = '0018_template_origem_lancamentos';

// Mês corrente no fuso de São Paulo, o mesmo que a migration usa.
const MES = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
})
  .format(new Date())
  .slice(0, 7);
const MES_ANTERIOR = (() => {
  const [ano, mes] = MES.split('-').map(Number) as [number, number];
  return mes === 1 ? `${ano - 1}-12` : `${ano}-${String(mes - 1).padStart(2, '0')}`;
})();

interface Lancamento {
  descricao: string | null;
  mes?: string;
  dia?: string;
  tipo?: 'receita' | 'despesa';
  categoriaId?: string;
  cofrinhoId?: string | null;
}

function inserirModelo(
  sql: postgres.Sql,
  f: FamiliaSemeada,
  nome: string,
  extra: {
    tipo?: 'receita' | 'despesa';
    categoriaId?: string | null;
    cofrinhoId?: string | null;
    ativo?: boolean;
  } = {},
): Promise<string> {
  const tipo = extra.tipo ?? 'despesa';
  const categoriaId = extra.categoriaId === undefined ? f.categoriaId : extra.categoriaId;
  return inserirId(
    sql`INSERT INTO templates_transacao (familia_id, nome, tipo, categoria_id, cofrinho_id, ativo,
          criado_por)
        VALUES (${f.familiaId}, ${nome}, ${tipo}, ${categoriaId}, ${extra.cofrinhoId ?? null},
          ${extra.ativo ?? true}, ${f.usuarioId}) RETURNING id`,
  );
}

function inserirLancamento(sql: postgres.Sql, f: FamiliaSemeada, l: Lancamento): Promise<string> {
  const mes = l.mes ?? MES;
  return inserirId(
    sql`INSERT INTO transacoes (familia_id, tipo, valor, categoria_id, descricao, data,
          mes_referencia, usuario_registrou_id, cofrinho_id)
        VALUES (${f.familiaId}, ${l.tipo ?? 'despesa'}, '100.00', ${l.categoriaId ?? f.categoriaId},
          ${l.descricao}, ${`${mes}-${l.dia ?? '01'}`}, ${mes}, ${f.usuarioId},
          ${l.cofrinhoId ?? null}) RETURNING id`,
  );
}

async function origemDe(sql: postgres.Sql, id: string): Promise<string | null> {
  const [row] = await sql`SELECT template_id FROM transacoes WHERE id = ${id}`;
  return row!.template_id as string | null;
}

describe('migration 0018: modelo de origem dos lançamentos do mês (pg)', () => {
  let banco: BancoDescartavel;

  afterEach(async () => {
    await banco.descartar();
  });

  async function legado(): Promise<FamiliaSemeada> {
    banco = await criarBancoDescartavel();
    await aplicarMigrationsAntesDe(banco.url, MIGRATION);
    return semearFamilia(banco.sql, 'Legada');
  }

  it('liga o lançamento que bate exatamente com um modelo', async () => {
    const f = await legado();
    const aluguel = await inserirModelo(banco.sql, f, 'Aluguel');
    const salario = await inserirModelo(banco.sql, f, 'Salário', { tipo: 'receita' });
    const lancAluguel = await inserirLancamento(banco.sql, f, { descricao: 'Aluguel' });
    const lancSalario = await inserirLancamento(banco.sql, f, {
      descricao: 'Salário',
      tipo: 'receita',
    });

    await aplicarMigrations(banco.url);

    expect(await origemDe(banco.sql, lancAluguel)).toBe(aluguel);
    expect(await origemDe(banco.sql, lancSalario)).toBe(salario);
  });

  it('liga o aporte de cofrinho pelo cofrinho do modelo', async () => {
    const f = await legado();
    const modelo = await inserirModelo(banco.sql, f, 'Viagem', {
      categoriaId: null,
      cofrinhoId: f.cofrinhoId,
    });
    const categoriaSistema = await inserirId(
      banco.sql`INSERT INTO categorias (familia_id, nome, tipo, sistema, criado_por)
        VALUES (${f.familiaId}, 'Cofrinho', 'despesa', true, ${f.usuarioId}) RETURNING id`,
    );
    const aporte = await inserirLancamento(banco.sql, f, {
      descricao: 'Viagem',
      categoriaId: categoriaSistema,
      cofrinhoId: f.cofrinhoId,
    });

    await aplicarMigrations(banco.url);

    expect(await origemDe(banco.sql, aporte)).toBe(modelo);
  });

  it('não liga o que não bate exatamente', async () => {
    const f = await legado();
    const outraCategoria = await inserirId(
      banco.sql`INSERT INTO categorias (familia_id, nome, tipo, criado_por)
        VALUES (${f.familiaId}, 'Moradia', 'despesa', ${f.usuarioId}) RETURNING id`,
    );
    await inserirModelo(banco.sql, f, 'Aluguel');
    const outroNome = await inserirLancamento(banco.sql, f, { descricao: 'Aluguel do mês' });
    const semDescricao = await inserirLancamento(banco.sql, f, { descricao: null });
    const diaDez = await inserirLancamento(banco.sql, f, { descricao: 'Aluguel', dia: '10' });
    const tipoErrado = await inserirLancamento(banco.sql, f, {
      descricao: 'Aluguel',
      tipo: 'receita',
    });
    const categoriaErrada = await inserirLancamento(banco.sql, f, {
      descricao: 'Aluguel',
      categoriaId: outraCategoria,
    });

    await aplicarMigrations(banco.url);

    for (const id of [outroNome, semDescricao, diaDez, tipoErrado, categoriaErrada]) {
      expect(await origemDe(banco.sql, id)).toBeNull();
    }
  });

  it('não toca em outro mês nem em lançamento que já tem origem', async () => {
    const f = await legado();
    await inserirModelo(banco.sql, f, 'Aluguel');
    const outroModelo = await inserirModelo(banco.sql, f, 'Condomínio');
    const mesPassado = await inserirLancamento(banco.sql, f, {
      descricao: 'Aluguel',
      mes: MES_ANTERIOR,
    });
    const jaLigado = await inserirLancamento(banco.sql, f, { descricao: 'Aluguel' });
    await aplicarMigrations(banco.url);
    // Depois das colunas, o lançamento passa a apontar para outro modelo; a
    // migration, ao rodar de novo, não pode trocar essa origem.
    await banco.sql`UPDATE transacoes SET template_id = ${outroModelo} WHERE id = ${jaLigado}`;

    await reaplicarMigration(banco.sql, MIGRATION);

    expect(await origemDe(banco.sql, mesPassado)).toBeNull();
    expect(await origemDe(banco.sql, jaLigado)).toBe(outroModelo);
  });

  it('não liga quando mais de um modelo bate', async () => {
    const f = await legado();
    await inserirModelo(banco.sql, f, 'Aluguel');
    await inserirModelo(banco.sql, f, 'Aluguel', { ativo: false });
    const lancamento = await inserirLancamento(banco.sql, f, { descricao: 'Aluguel' });

    await aplicarMigrations(banco.url);

    expect(await origemDe(banco.sql, lancamento)).toBeNull();
  });

  it('não liga a modelo nem a lançamento de outra família', async () => {
    const f = await legado();
    const vizinha = await semearFamilia(banco.sql, 'Vizinha');
    const modeloVizinha = await inserirModelo(banco.sql, vizinha, 'Aluguel');
    const meuLancamento = await inserirLancamento(banco.sql, f, { descricao: 'Aluguel' });
    const lancVizinha = await inserirLancamento(banco.sql, vizinha, { descricao: 'Aluguel' });

    await aplicarMigrations(banco.url);

    expect(await origemDe(banco.sql, meuLancamento)).toBeNull();
    expect(await origemDe(banco.sql, lancVizinha)).toBe(modeloVizinha);
  });

  it('ignora sem erro um mes_referencia fora do formato', async () => {
    const f = await legado();
    await inserirModelo(banco.sql, f, 'Aluguel');
    const malformado = await inserirLancamento(banco.sql, f, { descricao: 'Aluguel', mes: 'abc' });

    await aplicarMigrations(banco.url);

    expect(await origemDe(banco.sql, malformado)).toBeNull();
  });

  it('rodar de novo mantém o resultado', async () => {
    const f = await legado();
    const aluguel = await inserirModelo(banco.sql, f, 'Aluguel');
    const lancamento = await inserirLancamento(banco.sql, f, { descricao: 'Aluguel' });
    await aplicarMigrations(banco.url);

    await reaplicarMigration(banco.sql, MIGRATION);

    expect(await origemDe(banco.sql, lancamento)).toBe(aluguel);
  });
});
