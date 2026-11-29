import type { ExecutorDrizzle } from '../../db/executor.types.js';
import { DrizzleIdempotenciaRepository } from '../../shared/idempotencia/idempotencia.repository.js';
import { UnitOfWorkComConflitoTraduzido } from '../../shared/unit-of-work/conflito-concorrencia.js';
import { DrizzleUnitOfWork } from '../../shared/unit-of-work/drizzle-unit-of-work.js';
import type { UnitOfWork } from '../../shared/unit-of-work/unit-of-work.types.js';
import { DrizzleTransacaoRepository } from '../transacao/transacao.repository.js';
import { DrizzleLiberacaoLazerRepository } from './plano-mes.liberacao.repository.js';
import { DrizzlePlanoMesRepository } from './plano-mes.repository.js';
import type { LiberacaoRepositorios } from './plano-mes.types.js';

/* v8 ignore start -- ligação com o banco, coberta em db/tests/plano-mes-liberacao.pg.test.ts */
/** Plano do mês, liberações, transações e chave de idempotência sobre o MESMO executor (o `tx` da unidade). */
export function criarRepositoriosLiberacaoDrizzle(
  executor: ExecutorDrizzle,
): LiberacaoRepositorios {
  return {
    planoMes: new DrizzlePlanoMesRepository(executor),
    liberacoes: new DrizzleLiberacaoLazerRepository(executor),
    transacoes: new DrizzleTransacaoRepository(executor),
    idempotencia: new DrizzleIdempotenciaRepository(executor),
  };
}

/** Produção: liberar ou desfazer = um `db.transaction`; lock timeout e deadlock chegam como 409. */
export function criarUnitOfWorkLiberacaoDrizzle(
  db: ExecutorDrizzle,
): UnitOfWork<LiberacaoRepositorios> {
  return new UnitOfWorkComConflitoTraduzido(
    new DrizzleUnitOfWork(db, criarRepositoriosLiberacaoDrizzle),
  );
}
/* v8 ignore stop */
