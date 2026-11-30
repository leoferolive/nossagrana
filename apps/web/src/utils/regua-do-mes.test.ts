import { describe, expect, it } from 'vitest';

import { diasDoMes, montarRegua } from './regua-do-mes';

const cartao = (nome: string, dataFechamento: number | null) => ({
  id: `c-${nome}`,
  nome,
  dataFechamento,
  dataVencimento: 5,
});

const base = { mes: '2026-11', hoje: '2026-11-14', receitas: '5000.00', despesas: '3100.00' };

describe('diasDoMes', () => {
  it.each([
    ['2026-02', 28],
    ['2028-02', 29],
    ['2026-04', 30],
    ['2026-12', 31],
  ])('%s tem %i dias', (mes, dias) => {
    expect(diasDoMes(mes)).toBe(dias);
  });
});

describe('montarRegua: marcas', () => {
  it('uma marca por dia, com passados, hoje e futuros', () => {
    const { marcas } = montarRegua({ ...base, cartoes: [] });
    expect(marcas).toHaveLength(30);
    expect(marcas[12]).toMatchObject({ dia: 13, tipo: 'passado' });
    expect(marcas[13]).toMatchObject({ dia: 14, tipo: 'hoje' });
    expect(marcas[14]).toMatchObject({ dia: 15, tipo: 'futuro' });
  });

  it('fevereiro tem 28 marcas e 31 dias têm 31', () => {
    expect(
      montarRegua({ ...base, mes: '2026-02', hoje: '2026-02-10', cartoes: [] }).marcas,
    ).toHaveLength(28);
    expect(
      montarRegua({ ...base, mes: '2026-12', hoje: '2026-12-10', cartoes: [] }).marcas,
    ).toHaveLength(31);
  });

  it('mês passado: todas passadas e nenhuma "hoje"', () => {
    const { marcas } = montarRegua({
      ...base,
      hoje: '2026-12-05',
      cartoes: [cartao('Nubank', 25)],
    });
    expect(marcas.every((m) => m.tipo === 'passado' && !m.fechamento)).toBe(true);
  });

  it('mês futuro: todas futuras', () => {
    const { marcas } = montarRegua({ ...base, hoje: '2026-10-20', cartoes: [] });
    expect(marcas.every((m) => m.tipo === 'futuro')).toBe(true);
  });

  it('marca o dia de fechamento dos cartões de hoje em diante; a marca de hoje continua "hoje" e leva o fechamento', () => {
    const { marcas } = montarRegua({
      ...base,
      cartoes: [
        cartao('Nubank', 25),
        cartao('Itaú', 14),
        cartao('Velho', 5),
        cartao('Sem dia', null),
      ],
    });
    expect(marcas[24]!.fechamento).toBe(true);
    expect(marcas[13]).toMatchObject({ tipo: 'hoje', fechamento: true });
    expect(marcas[4]!.fechamento).toBe(false);
    expect(marcas.filter((m) => m.fechamento)).toHaveLength(2);
  });

  it('fechamento no dia 31 de um mês de 30 dias cai no último dia', () => {
    const { marcas } = montarRegua({ ...base, cartoes: [cartao('Nubank', 31)] });
    expect(marcas[29]!.fechamento).toBe(true);
  });
});

describe('montarRegua: barra', () => {
  it('preenche despesas sobre receitas', () => {
    const regua = montarRegua({ ...base, cartoes: [] });
    expect(regua.preenchimento).toBeCloseTo(62, 5);
    expect(regua.legenda.gasto).toBe('Saiu 62% do que entrou');
  });

  it('limita a barra a 100% quando saiu mais do que entrou', () => {
    const regua = montarRegua({ ...base, despesas: '7000.00', cartoes: [] });
    expect(regua.preenchimento).toBe(100);
    expect(regua.legenda.gasto).toBe('Saiu mais do que entrou');
  });

  it('exatamente 100% mostra 100%', () => {
    const regua = montarRegua({ ...base, despesas: '5000.00', cartoes: [] });
    expect(regua.preenchimento).toBe(100);
    expect(regua.legenda.gasto).toBe('Saiu 100% do que entrou');
  });

  it('sem receitas a barra fica vazia, sem dividir por zero', () => {
    const regua = montarRegua({ ...base, receitas: '0.00', cartoes: [] });
    expect(regua.preenchimento).toBe(0);
    expect(regua.legenda.gasto).toBe('Sem receitas lançadas');
    expect(regua.nomeAcessivel).toBe('Sem receitas lançadas; hoje é o dia 14 de 30 do mês');
  });
});

describe('montarRegua: legenda', () => {
  it('mês corrente: "Hoje, dia 14 de 30" e o nome acessível', () => {
    const regua = montarRegua({ ...base, cartoes: [] });
    expect(regua.legenda.dia).toBe('Hoje, dia 14 de 30');
    expect(regua.legenda.fechamento).toBeNull();
    expect(regua.nomeAcessivel).toBe('Saiu 62% do que entrou; hoje é o dia 14 de 30 do mês');
  });

  it('o próximo fechamento é o do cartão mais próximo a partir de hoje', () => {
    const regua = montarRegua({ ...base, cartoes: [cartao('Nubank', 25), cartao('Itaú', 20)] });
    expect(regua.legenda.fechamento).toBe('Dia 20 fecha o Itaú');
  });

  it('o nome acessível cita o fechamento da legenda, quando há', () => {
    const futuro = montarRegua({ ...base, cartoes: [cartao('Nubank', 25)] });
    expect(futuro.nomeAcessivel).toBe(
      'Saiu 62% do que entrou; hoje é o dia 14 de 30 do mês; Dia 25 fecha o Nubank',
    );
    const hoje = montarRegua({ ...base, cartoes: [cartao('Nubank', 14)] });
    expect(hoje.nomeAcessivel).toMatch(/; Hoje fecha o Nubank$/);
    const semResumo = montarRegua({
      ...base,
      receitas: null,
      despesas: null,
      cartoes: [cartao('Nubank', 25)],
    });
    expect(semResumo.nomeAcessivel).toBe('Hoje é o dia 14 de 30 do mês; Dia 25 fecha o Nubank');
  });

  it('fechamento hoje conta como o próximo e a legenda diz "Hoje"', () => {
    const regua = montarRegua({ ...base, cartoes: [cartao('Nubank', 14)] });
    expect(regua.legenda.fechamento).toBe('Hoje fecha o Nubank');
    const varios = montarRegua({ ...base, cartoes: [cartao('Nubank', 14), cartao('Itaú', 14)] });
    expect(varios.legenda.fechamento).toBe('Hoje fecham 2 cartões');
  });

  it('com o resumo em erro (totais nulos): sem barra nem porcentagem, com marcas e legendas', () => {
    const regua = montarRegua({
      ...base,
      receitas: null,
      despesas: null,
      cartoes: [cartao('Nubank', 25)],
    });
    expect(regua.preenchimento).toBeNull();
    expect(regua.legenda).toEqual({
      dia: 'Hoje, dia 14 de 30',
      gasto: null,
      fechamento: 'Dia 25 fecha o Nubank',
    });
    expect(regua.marcas).toHaveLength(30);
    expect(regua.nomeAcessivel).toBe('Hoje é o dia 14 de 30 do mês; Dia 25 fecha o Nubank');
  });

  it('fechamento que já passou no mês não é o próximo', () => {
    const regua = montarRegua({ ...base, cartoes: [cartao('Nubank', 10)] });
    expect(regua.legenda.fechamento).toBeNull();
  });

  it('dois cartões no mesmo dia', () => {
    const regua = montarRegua({ ...base, cartoes: [cartao('Nubank', 25), cartao('Itaú', 25)] });
    expect(regua.legenda.fechamento).toBe('Dia 25 fecham 2 cartões');
  });

  it('cartão sem dia não entra', () => {
    const regua = montarRegua({ ...base, cartoes: [cartao('Nubank', null)] });
    expect(regua.legenda.fechamento).toBeNull();
  });

  it('mês passado diz "Novembro fechado", sem fechamento', () => {
    const regua = montarRegua({ ...base, hoje: '2026-12-05', cartoes: [cartao('Nubank', 25)] });
    expect(regua.legenda.dia).toBe('Novembro fechado');
    expect(regua.legenda.fechamento).toBeNull();
    expect(regua.nomeAcessivel).toBe('Saiu 62% do que entrou; novembro fechado');
  });

  it('mês futuro diz "Começa em 01/12"', () => {
    const regua = montarRegua({ ...base, mes: '2026-12', hoje: '2026-11-20', cartoes: [] });
    expect(regua.legenda.dia).toBe('Começa em 01/12');
    expect(regua.legenda.fechamento).toBeNull();
    expect(regua.nomeAcessivel).toBe('Saiu 62% do que entrou; começa em 01/12');
  });
});
