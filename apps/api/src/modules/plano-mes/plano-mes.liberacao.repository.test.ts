import { describe, expect, it, vi } from 'vitest';

vi.mock('../../db/client.js', () => ({ db: {} }));

import type { ExecutorDrizzle } from '../../db/executor.types.js';
import {
  DrizzleLiberacaoLazerConsulta,
  InMemoryLiberacaoLazerRepository,
} from './plano-mes.liberacao.repository.js';

/** Fake nomeada do executor: devolve as linhas dadas para `select().from().where().limit()`. */
class ExecutorDeSelectFake {
  constructor(private readonly linhas: Array<{ id: string }>) {}

  select() {
    return { from: () => ({ where: () => ({ limit: async () => this.linhas }) }) };
  }
}

describe('DrizzleLiberacaoLazerConsulta', () => {
  const consulta = (linhas: Array<{ id: string }>) =>
    new DrizzleLiberacaoLazerConsulta(
      new ExecutorDeSelectFake(linhas) as unknown as ExecutorDrizzle,
    );
  const busca = { transacaoId: 't1', familiaId: 'f1' };

  it('é de liberação quando a família tem uma liberação que aponta para a despesa', async () => {
    expect(await consulta([{ id: 'l1' }]).transacaoEhDeLiberacao(busca)).toBe(true);
  });

  it('não é de liberação quando nenhuma liberação aponta para a despesa', async () => {
    expect(await consulta([]).transacaoEhDeLiberacao(busca)).toBe(false);
  });
});

describe('InMemoryLiberacaoLazerRepository', () => {
  it('separa as liberações por família', async () => {
    const repo = new InMemoryLiberacaoLazerRepository();
    repo.vincularTransacao({ familiaId: 'f1', transacaoId: 't1' });

    expect(await repo.transacaoEhDeLiberacao({ familiaId: 'f1', transacaoId: 't1' })).toBe(true);
    expect(await repo.transacaoEhDeLiberacao({ familiaId: 'f2', transacaoId: 't1' })).toBe(false);
  });
});
