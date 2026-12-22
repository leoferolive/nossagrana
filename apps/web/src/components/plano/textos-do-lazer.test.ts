import { describe, expect, it } from 'vitest';

import { compraDeLazer, pessoaDoLazer } from '../../test/fabricas-plano';

import {
  dataDaLiberacao,
  diaEMes,
  liberacaoDesatualizada,
  rotuloDaFatura,
  totalALiberar,
  type CartaoDoLazer,
} from './textos-do-lazer';

const cartao = (id: string, nome: string, fechamento: number | null, vencimento: number | null) =>
  ({ id, nome, dataFechamento: fechamento, dataVencimento: vencimento }) satisfies CartaoDoLazer;
const NUBANK = cartao('c-nubank', 'Nubank', 25, 5);
const ITAU = cartao('c-itau', 'Itaú', 5, 15);

describe('rotuloDaFatura', () => {
  it('uma fatura: diz o dia e o mês em que vence', () => {
    const leo = pessoaDoLazer('Leo', '100.00', false, { compras: [compraDeLazer()] });
    expect(rotuloDaFatura(leo, [NUBANK, ITAU], '2026-11')).toBe(
      'Lazer na fatura que vence em 05/11',
    );
  });

  it('sem compras e com um só cartão com dias: usa o vencimento dele', () => {
    const leo = pessoaDoLazer('Leo', '100.00');
    expect(rotuloDaFatura(leo, [NUBANK], '2026-11')).toBe('Lazer na fatura que vence em 05/11');
  });

  it('sem compras e com mais de um cartão: fala em faturas e no mês', () => {
    const leo = pessoaDoLazer('Leo', '100.00');
    expect(rotuloDaFatura(leo, [NUBANK, ITAU], '2026-11')).toBe(
      'Lazer nas faturas que vencem em novembro',
    );
  });

  it('compras em dois cartões: fala em faturas e no mês', () => {
    const leo = pessoaDoLazer('Leo', '100.00', false, {
      compras: [compraDeLazer(), compraDeLazer({ transacaoId: 't-2', cartaoId: 'c-itau' })],
    });
    expect(rotuloDaFatura(leo, [NUBANK, ITAU], '2026-11')).toBe(
      'Lazer nas faturas que vencem em novembro',
    );
  });

  it('cartão sem dias ou desconhecido: só o mês, sem inventar o dia', () => {
    const leo = pessoaDoLazer('Leo', '100.00', false, { compras: [compraDeLazer()] });
    expect(rotuloDaFatura(leo, [cartao('c-nubank', 'Nubank', null, null)], '2026-11')).toBe(
      'Lazer na fatura que vence em novembro',
    );
    expect(rotuloDaFatura(leo, [], '2026-11')).toBe('Lazer na fatura que vence em novembro');
  });

  it('vencimento depois do fim do mês cai no último dia do mês', () => {
    const leo = pessoaDoLazer('Leo', '100.00');
    expect(rotuloDaFatura(leo, [cartao('c-nubank', 'Nubank', 25, 31)], '2026-11')).toBe(
      'Lazer na fatura que vence em 30/11',
    );
  });
});

describe('totalALiberar', () => {
  it('soma o disponível de quem ainda não tem liberação, inclusive quem tem zero', () => {
    const pessoas = [
      pessoaDoLazer('Leo', '100.00'),
      pessoaDoLazer('Ana', '0.00'),
      pessoaDoLazer('Bia', '80.00', true),
    ];
    const total = totalALiberar(pessoas);
    expect(total.centavos).toBe(10000);
    expect(total.usuarioIds).toEqual(['u-Leo', 'u-Ana']);
  });

  it('todos liberados: nenhum a liberar', () => {
    expect(totalALiberar([pessoaDoLazer('Leo', '100.00', true)]).usuarioIds).toEqual([]);
  });
});

describe('liberacaoDesatualizada', () => {
  it('é falsa sem liberação ou com os mesmos valores', () => {
    expect(liberacaoDesatualizada(pessoaDoLazer('Leo', '100.00'))).toBe(false);
    expect(liberacaoDesatualizada(pessoaDoLazer('Leo', '100.00', true))).toBe(false);
  });

  it('é verdadeira quando o direito ou o desconto atuais diferem do liberado', () => {
    const leo = pessoaDoLazer('Leo', '100.00', true);
    expect(liberacaoDesatualizada({ ...leo, direito: '150.00' })).toBe(true);
    expect(liberacaoDesatualizada({ ...leo, desconto: '10.00' })).toBe(true);
  });

  it('compara em centavos, não em texto', () => {
    const leo = pessoaDoLazer('Leo', '100.00', true);
    expect(liberacaoDesatualizada({ ...leo, direito: '100' })).toBe(false);
  });
});

describe('datas', () => {
  it('diaEMes corta a data AAAA-MM-DD sem converter fuso', () => {
    expect(diaEMes('2026-11-05')).toBe('05/11');
  });

  it('a data da liberação é a de São Paulo, não a do UTC', () => {
    // 02:30 UTC de 18/11 ainda é noite de 17/11 em São Paulo.
    expect(dataDaLiberacao('2026-11-18T02:30:00.000Z')).toBe('17/11');
    expect(dataDaLiberacao('2026-11-17T15:00:00.000Z')).toBe('17/11');
  });
});
