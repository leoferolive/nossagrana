import { drizzle } from 'drizzle-orm/postgres-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DrizzleTransacaoRepository } from '../../modules/transacao/transacao.repository.js';
import { semearFamilia, type FamiliaSemeada } from './pg-fixtures.js';
import { aplicarMigrations, criarBancoDescartavel, type BancoDescartavel } from './pg-harness.js';

// Nova UI, Entrega 4 (PR 1): o repositório Drizzle grava o dono do lazer e só o
// altera na edição quando o campo é enviado (undefined mantém o gravado).
describe('DrizzleTransacaoRepository — lazer (pg)', () => {
  let banco: BancoDescartavel;
  let repo: DrizzleTransacaoRepository;
  let f: FamiliaSemeada;

  beforeAll(async () => {
    banco = await criarBancoDescartavel();
    await aplicarMigrations(banco.url);
    repo = new DrizzleTransacaoRepository(drizzle(banco.sql));
    f = await semearFamilia(banco.sql, 'Lazer');
  });

  afterAll(async () => {
    await banco?.descartar();
  });

  const base = () => ({
    familiaId: f.familiaId,
    tipo: 'despesa' as const,
    valor: '30.00',
    categoriaId: f.categoriaId,
    data: '2026-11-10',
    mesReferencia: '2026-11',
    usuarioRegistrouId: f.usuarioId,
  });

  it('grava o dono, mantém na edição sem o campo e limpa com null', async () => {
    const criada = await repo.create({ ...base(), lazerDeUsuarioId: f.usuarioId });
    expect(criada).toMatchObject({ lazerDeUsuarioId: f.usuarioId, lazerDaFamilia: false });

    const mantida = await repo.update({ ...base(), id: criada.id, valor: '31.00' });
    expect(mantida).toMatchObject({ lazerDeUsuarioId: f.usuarioId, valor: '31.00' });

    const daFamilia = await repo.update({
      ...base(),
      id: criada.id,
      lazerDeUsuarioId: null,
      lazerDaFamilia: true,
    });
    expect(daFamilia).toMatchObject({ lazerDeUsuarioId: null, lazerDaFamilia: true });
  });

  it('a edição de uma família não alcança o lançamento da outra', async () => {
    const outra = await semearFamilia(banco.sql, 'Outra');
    const criada = await repo.create({ ...base(), lazerDaFamilia: true });

    const resultado = await repo.update({
      ...base(),
      familiaId: outra.familiaId,
      id: criada.id,
      lazerDaFamilia: false,
    });

    expect(resultado).toBeNull();
    expect((await repo.findById({ id: criada.id, familiaId: f.familiaId }))?.lazerDaFamilia).toBe(
      true,
    );
  });
});
