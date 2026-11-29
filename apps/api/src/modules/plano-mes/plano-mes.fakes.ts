import type { SnapshotNotifier } from '../transacao/transacao.types.js';
import type { RelogioDoPlano } from './plano-mes.relogio.js';

/** Relógio de teste: "hoje" é sempre o dia dado (AAAA-MM-DD). */
export class RelogioFixo implements RelogioDoPlano {
  constructor(private hojeAtual: string) {}

  mudarPara(hoje: string): void {
    this.hojeAtual = hoje;
  }

  hoje(): string {
    return this.hojeAtual;
  }

  mesCorrente(): string {
    return this.hojeAtual.slice(0, 7);
  }
}

/** Anota quais meses foram marcados como divergentes, para o teste afirmar quando e quantas vezes. */
export class SnapshotNotifierFake implements SnapshotNotifier {
  readonly marcados: Array<{ familiaId: string; mesReferencia: string }> = [];

  async marcarDivergente(familiaId: string, mesReferencia: string): Promise<void> {
    this.marcados.push({ familiaId, mesReferencia });
  }
}

/** Quem é admin de cada família, sem depender do repositório de famílias. */
export class AdminsFake {
  constructor(private readonly admins: Array<{ familiaId: string; usuarioId: string }>) {}

  async isUserAdmin(input: { familiaId: string; usuarioId: string }): Promise<boolean> {
    return this.admins.some(
      (a) => a.familiaId === input.familiaId && a.usuarioId === input.usuarioId,
    );
  }
}
