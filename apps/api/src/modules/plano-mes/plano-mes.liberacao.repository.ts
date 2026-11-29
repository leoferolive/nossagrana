import { and, eq } from 'drizzle-orm';

import { db } from '../../db/client.js';
import type { ExecutorDrizzle } from '../../db/executor.types.js';
import { liberacoesLazer } from '../../db/schema.js';
import type { LiberacaoLazerConsulta } from '../transacao/transacao.types.js';

/** Produção: a despesa é "de liberação" se alguma liberação da família aponta para ela. */
export class DrizzleLiberacaoLazerConsulta implements LiberacaoLazerConsulta {
  constructor(private readonly database: ExecutorDrizzle = db) {}

  async transacaoEhDeLiberacao(input: {
    transacaoId: string;
    familiaId: string;
  }): Promise<boolean> {
    const [achada] = await this.database
      .select({ id: liberacoesLazer.id })
      .from(liberacoesLazer)
      .where(
        and(
          eq(liberacoesLazer.transacaoId, input.transacaoId),
          eq(liberacoesLazer.familiaId, input.familiaId),
        ),
      )
      .limit(1);
    return achada !== undefined;
  }
}

/** Testes: guarda quais despesas pertencem a uma liberação, por família. */
export class InMemoryLiberacaoLazerRepository implements LiberacaoLazerConsulta {
  private readonly transacoes = new Set<string>();

  vincularTransacao(input: { familiaId: string; transacaoId: string }): void {
    this.transacoes.add(`${input.familiaId}:${input.transacaoId}`);
  }

  async transacaoEhDeLiberacao(input: {
    transacaoId: string;
    familiaId: string;
  }): Promise<boolean> {
    return this.transacoes.has(`${input.familiaId}:${input.transacaoId}`);
  }
}
