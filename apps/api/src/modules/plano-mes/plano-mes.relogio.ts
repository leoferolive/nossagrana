/** "Hoje" e "mês corrente" do plano do mês, injetados para o teste não depender da data real. */
export interface RelogioDoPlano {
  /** Dia de hoje em São Paulo, `AAAA-MM-DD`. */
  hoje(): string;
  /** Mês de hoje em São Paulo, `AAAA-MM`. */
  mesCorrente(): string;
}

/** Produção: o dia civil da família, que mora no fuso de São Paulo (a API roda em UTC). */
export class RelogioSaoPaulo implements RelogioDoPlano {
  hoje(): string {
    // `en-CA` formata como AAAA-MM-DD.
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  mesCorrente(): string {
    return this.hoje().slice(0, 7);
  }
}
