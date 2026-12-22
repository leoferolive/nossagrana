import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Consulta Drizzle falsa: cada método do encadeamento devolve a própria consulta e, ao ser
 * aguardada, ela resolve com as linhas combinadas. Registra os métodos chamados, na ordem.
 */
class FakeConsultaDrizzle {
  linhas: unknown[] = [];
  chamadas: string[] = [];

  select = () => this.registrar('select');
  from = () => this.registrar('from');
  innerJoin = () => this.registrar('innerJoin');
  where = () => this.registrar('where');
  groupBy = () => this.registrar('groupBy');
  limit = () => this.registrar('limit');

  then<R>(resolver: (linhas: unknown[]) => R): Promise<R> {
    return Promise.resolve(this.linhas).then(resolver);
  }

  private registrar(metodo: string): this {
    this.chamadas.push(metodo);
    return this;
  }
}

const consulta = vi.hoisted(() => ({ atual: null as unknown }));
vi.mock('../../db/client.js', () => ({
  db: new Proxy(
    {},
    { get: (_alvo, nome) => (consulta.atual as Record<string, unknown>)[nome as string] },
  ),
}));

import { DrizzleDashboardRepository } from './dashboard.repository.js';

describe('DrizzleDashboardRepository (consulta fake)', () => {
  let fake: FakeConsultaDrizzle;
  let repo: DrizzleDashboardRepository;

  beforeEach(() => {
    fake = new FakeConsultaDrizzle();
    consulta.atual = fake;
    repo = new DrizzleDashboardRepository();
  });

  it('getResumoMes converte os totais em duas casas e calcula o saldo', async () => {
    fake.linhas = [{ totalReceitas: '4000', totalDespesas: '1250.5' }];

    const resumo = await repo.getResumoMes('f1', '2026-03');

    expect(resumo).toEqual({
      totalReceitas: '4000.00',
      totalDespesas: '1250.50',
      saldo: '2749.50',
    });
    expect(fake.chamadas).toEqual(['select', 'from', 'where']);
  });

  it('getResumoMes sem linhas devolve zeros', async () => {
    const resumo = await repo.getResumoMes('f1', '2026-03');

    expect(resumo).toEqual({ totalReceitas: '0.00', totalDespesas: '0.00', saldo: '0.00' });
  });

  it('getSnapshotMes devolve a primeira linha ou null', async () => {
    const snapshot = { totalReceitas: '1.00', totalDespesas: '2.00', saldo: '-1.00' };
    fake.linhas = [snapshot];
    expect(await repo.getSnapshotMes('f1', '2026-02')).toEqual(snapshot);

    fake.linhas = [];
    expect(await repo.getSnapshotMes('f1', '2026-02')).toBeNull();
    expect(fake.chamadas).toContain('limit');
  });

  it('getOrcamentosVigentes junta a categoria e filtra por família e vigência', async () => {
    const limite = { categoriaId: 'c1', categoriaNome: 'Mercado', valorLimite: '500.00' };
    fake.linhas = [limite];

    expect(await repo.getOrcamentosVigentes('f1', '2026-03')).toEqual([limite]);
    expect(fake.chamadas).toEqual(['select', 'from', 'innerJoin', 'where']);
  });

  it('getGastosPorCategoria agrupa as despesas por categoria', async () => {
    const gasto = { categoriaId: 'c1', totalGasto: '120.00' };
    fake.linhas = [gasto];

    expect(await repo.getGastosPorCategoria('f1', '2026-03')).toEqual([gasto]);
    expect(fake.chamadas).toEqual(['select', 'from', 'where', 'groupBy']);
  });
});
