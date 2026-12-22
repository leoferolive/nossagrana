import { describe, it, expect, vi, afterEach } from 'vitest';

import {
  formatDataBR,
  formatMesCurto,
  formatMesLabel,
  formatMesTitulo,
  getCurrentMonth,
  getTodayLocalISO,
  mesCorrenteEmSaoPaulo,
  mesOuCorrente,
  nomeDoMes,
  shiftMonth,
  somarDias,
} from './date';

describe('getCurrentMonth', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns current month in YYYY-MM format', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-15T15:00:00Z')); // March 2026
    expect(getCurrentMonth()).toBe('2026-03');
    vi.useRealTimers();
  });

  it('pads single-digit months with zero', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T15:00:00Z')); // January 2026
    expect(getCurrentMonth()).toBe('2026-01');
    vi.useRealTimers();
  });

  it('handles December correctly', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T15:00:00Z')); // December 2026
    expect(getCurrentMonth()).toBe('2026-12');
    vi.useRealTimers();
  });
});

describe('shiftMonth', () => {
  it('shifts forward by 1 month', () => {
    expect(shiftMonth('2026-03', 1)).toBe('2026-04');
  });

  it('shifts backward by 1 month', () => {
    expect(shiftMonth('2026-03', -1)).toBe('2026-02');
  });

  it('rolls over to next year', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });

  it('rolls back to previous year', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });

  it('shifts by multiple months', () => {
    expect(shiftMonth('2026-03', 3)).toBe('2026-06');
  });

  it('shifts backward by multiple months across year boundary', () => {
    expect(shiftMonth('2026-02', -3)).toBe('2025-11');
  });
});

describe('formatMesLabel', () => {
  // Regressão: new Date("YYYY-MM-01") é parseado como UTC meia-noite.
  // Em TZ negativa (America/Sao_Paulo, GMT-3) isso vira o último dia do mês
  // anterior às 21h local, fazendo toLocaleString retornar o mês errado.
  it('retorna "abril de 2026" para "2026-04" mesmo em TZ negativa', () => {
    expect(formatMesLabel('2026-04')).toBe('abril de 2026');
  });

  it('retorna "janeiro de 2026" para "2026-01"', () => {
    expect(formatMesLabel('2026-01')).toBe('janeiro de 2026');
  });

  it('retorna "dezembro de 2026" para "2026-12"', () => {
    expect(formatMesLabel('2026-12')).toBe('dezembro de 2026');
  });

  it('retorna "março de 2026" para "2026-03"', () => {
    expect(formatMesLabel('2026-03')).toBe('março de 2026');
  });
});

describe('formatMesTitulo', () => {
  it('põe maiúscula só na primeira letra: "Novembro de 2026"', () => {
    expect(formatMesTitulo('2026-11')).toBe('Novembro de 2026');
  });

  it('mantém acento: "Março de 2026"', () => {
    expect(formatMesTitulo('2026-03')).toBe('Março de 2026');
  });
});

describe('getTodayLocalISO', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Regressão: toISOString() devolve a data em UTC; depois das 21h em São Paulo
  // (GMT-3) isso já é o dia seguinte.
  it('às 23:11 de 14/11 em São Paulo ainda é dia 14', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-15T02:11:00Z'));
    expect(getTodayLocalISO()).toBe('2026-11-14');
  });

  it('às 23:30 de 31/12 não vira o ano', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-01T02:30:00Z'));
    expect(getTodayLocalISO()).toBe('2026-12-31');
  });

  it('preenche mês e dia com zero', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-05T15:00:00Z'));
    expect(getTodayLocalISO()).toBe('2026-03-05');
  });
});

describe('formatMesCurto', () => {
  // Regressão: new Date("2026-11-01") é UTC; em São Paulo vira 31/10 e o
  // orçamento criado em novembro aparecia como "out. de 2026".
  it('retorna "nov. de 2026" para "2026-11"', () => {
    expect(formatMesCurto('2026-11')).toBe('nov. de 2026');
  });

  it('retorna "jan. de 2026" para "2026-01"', () => {
    expect(formatMesCurto('2026-01')).toBe('jan. de 2026');
  });
});

describe('formatDataBR', () => {
  // Regressão: new Date("2026-12-31") é UTC; em São Paulo vira 30/12.
  it('retorna "31/12/2026" para "2026-12-31"', () => {
    expect(formatDataBR('2026-12-31')).toBe('31/12/2026');
  });

  it('retorna "01/03/2026" para "2026-03-01"', () => {
    expect(formatDataBR('2026-03-01')).toBe('01/03/2026');
  });
});

describe('somarDias', () => {
  it('volta um dia em 1º de janeiro para 31 de dezembro do ano anterior', () => {
    expect(somarDias('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('atravessa fevereiro de ano bissexto', () => {
    expect(somarDias('2028-03-01', -1)).toBe('2028-02-29');
  });

  it('avança além do fim do mês', () => {
    expect(somarDias('2026-11-30', 2)).toBe('2026-12-02');
  });
});

describe('mesOuCorrente', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('aceita um mês AAAA-MM válido', () => {
    expect(mesOuCorrente('2026-10')).toBe('2026-10');
  });

  it.each([null, '', '2026-13', '2026-00', '2026-1', 'abc', '2026-10-01'])(
    'o valor %s vale o mês corrente',
    (mes) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 10, 16));
      expect(mesOuCorrente(mes)).toBe('2026-11');
    },
  );
});

describe('nomeDoMes', () => {
  it('devolve só o nome do mês, em minúsculas', () => {
    expect(nomeDoMes('2026-11')).toBe('novembro');
    expect(nomeDoMes('2026-03')).toBe('março');
  });
});

describe('mesCorrenteEmSaoPaulo', () => {
  const tzOriginal = process.env.TZ;
  afterEach(() => {
    process.env.TZ = tzOriginal;
    vi.useRealTimers();
  });

  it('vale o mês de São Paulo, não o do aparelho: 01/12 01:00 UTC ainda é novembro lá', () => {
    process.env.TZ = 'UTC';
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T01:00:00Z'));
    expect(getCurrentMonth()).toBe('2026-11');
    expect(mesCorrenteEmSaoPaulo()).toBe('2026-11');
  });

  it('depois da meia-noite de São Paulo vira o mês', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T03:00:00Z'));
    expect(mesCorrenteEmSaoPaulo()).toBe('2026-12');
  });
});

describe('mês corrente e hoje no fuso de São Paulo, qualquer que seja o do aparelho', () => {
  const TZ_ORIGINAL = process.env.TZ;
  afterEach(() => {
    vi.useRealTimers();
    process.env.TZ = TZ_ORIGINAL;
  });

  // 01:00 UTC de 1/12 ainda é 22:00 de 30/11 em São Paulo.
  it('aparelho em UTC na virada do mês: segue o mês e o dia de São Paulo', () => {
    process.env.TZ = 'UTC';
    vi.useFakeTimers();
    vi.setSystemTime('2026-12-01T01:00:00Z');
    expect(getCurrentMonth()).toBe('2026-11');
    expect(mesCorrenteEmSaoPaulo()).toBe('2026-11');
    expect(getTodayLocalISO()).toBe('2026-11-30');
  });

  // 22:00 de 30/11 em São Paulo já é 11:00 de 1/12 em Auckland (UTC+13).
  it('aparelho à frente de São Paulo: não adianta o mês nem o dia', () => {
    process.env.TZ = 'Pacific/Auckland';
    vi.useFakeTimers();
    vi.setSystemTime('2026-12-01T01:00:00Z');
    expect(getCurrentMonth()).toBe('2026-11');
    expect(getTodayLocalISO()).toBe('2026-11-30');
  });

  it('getCurrentMonth e mesCorrenteEmSaoPaulo são o mesmo relógio', () => {
    process.env.TZ = 'Asia/Tokyo';
    vi.useFakeTimers();
    vi.setSystemTime('2026-03-31T16:00:00Z');
    expect(getCurrentMonth()).toBe(mesCorrenteEmSaoPaulo());
    expect(getCurrentMonth()).toBe('2026-03');
  });
});
