import { beforeEach, describe, expect, it } from 'vitest';

import { InMemoryPlanoMesRepository } from './plano-mes.repository.in-memory.js';
import { PlanoMesService } from './plano-mes.service.js';
import type { CartaoDaCompra } from './plano-mes.types.js';

const A = 'familia-a';
const B = 'familia-b';
const MES = '2026-11';
const LAZER_A = 'cat-lazer-a';
const LAZER_B = 'cat-lazer-b';

// Cartão que fecha dia 25 e vence dia 5: a fatura que vence em novembro é a de outubro.
const CARTAO_X: CartaoDaCompra = {
  id: 'cartao-x',
  nome: 'Roxo',
  dataFechamento: 25,
  dataVencimento: 5,
};
// Cartão que fecha dia 5 e vence dia 15: a fatura que vence em novembro é a de novembro.
const CARTAO_Y: CartaoDaCompra = {
  id: 'cartao-y',
  nome: 'Azul',
  dataFechamento: 5,
  dataVencimento: 15,
};
const CARTAO_Z: CartaoDaCompra = {
  id: 'cartao-z',
  nome: 'Sem dias',
  dataFechamento: null,
  dataVencimento: null,
};

let contador = 0;
function compra(
  familiaId: string,
  cartao: CartaoDaCompra,
  mesReferencia: string,
  valor: string,
  dono: { registrou: string; lazerDe?: string; daFamilia?: boolean; categoriaId?: string },
) {
  contador += 1;
  return {
    familiaId,
    categoriaId: dono.categoriaId ?? (familiaId === A ? LAZER_A : LAZER_B),
    transacaoId: `t-${contador}`,
    descricao: `Compra ${contador}`,
    data: `${mesReferencia}-10`,
    valor,
    mesReferencia,
    usuarioRegistrouId: dono.registrou,
    lazerDeUsuarioId: dono.lazerDe ?? null,
    lazerDaFamilia: dono.daFamilia ?? false,
    cartao,
  };
}

function montar() {
  const repo = new InMemoryPlanoMesRepository();
  const servico = new PlanoMesService(repo);
  repo.semearMembro({ familiaId: A, usuarioId: 'ana', nome: 'Ana', direitoLazer: '500.00' });
  repo.semearMembro({ familiaId: A, usuarioId: 'bia', nome: 'Bia', direitoLazer: '300.00' });
  repo.semearCategoriaLazer(A, LAZER_A);
  return { repo, servico };
}

describe('PlanoMesService — passos 1 a 3 e sobra', () => {
  let ctx: ReturnType<typeof montar>;
  const modelo = (
    id: string,
    nome: string,
    tipo: 'receita' | 'despesa',
    valorPadrao: string | null,
    extra: { cofrinhoId?: string; ordem?: number; familiaId?: string } = {},
  ) =>
    ctx.repo.semearModelo({
      familiaId: extra.familiaId ?? A,
      id,
      nome,
      tipo,
      valorPadrao,
      cofrinhoId: extra.cofrinhoId ?? null,
      ordem: extra.ordem ?? 0,
    });
  const lancou = (templateId: string, valor: string, mes = MES, familiaId = A) =>
    ctx.repo.semearLancamento({ familiaId, templateId, mesReferencia: mes, valor });

  beforeEach(() => {
    ctx = montar();
    modelo('m-salario', 'Salário', 'receita', '8000.00', { ordem: 1 });
    modelo('m-extra', 'Extra', 'receita', '500.00', { ordem: 2 });
    modelo('m-aluguel', 'Aluguel', 'despesa', '2000.00', { ordem: 3 });
    modelo('m-luz', 'Luz', 'despesa', '300.00', { ordem: 4 });
    modelo('m-net', 'Internet', 'despesa', null, { ordem: 5 });
    modelo('m-viagem', 'Viagem', 'despesa', '400.00', { cofrinhoId: 'cof-1', ordem: 6 });
    lancou('m-salario', '7900.00');
    lancou('m-aluguel', '2000.00');
    lancou('m-luz', '280.00', '2026-10');
    lancou('m-viagem', '450.00');
  });

  it('separa os modelos em receitas, contas fixas e cofrinhos', async () => {
    const { passos } = await ctx.servico.resumo({ familiaId: A, mes: MES });

    expect(passos.receitas.itens.map((i) => i.nome)).toEqual(['Salário', 'Extra']);
    expect(passos.contasFixas.itens.map((i) => i.nome)).toEqual(['Aluguel', 'Luz', 'Internet']);
    expect(passos.cofrinhos.itens.map((i) => i.nome)).toEqual(['Viagem']);
  });

  it('marca como lançado só o que tem lançamento do modelo no mês do plano', async () => {
    const { passos } = await ctx.servico.resumo({ familiaId: A, mes: MES });

    expect(passos.receitas.itens).toEqual([
      {
        templateId: 'm-salario',
        nome: 'Salário',
        valorPadrao: '8000.00',
        lancado: true,
        valorLancado: '7900.00',
      },
      {
        templateId: 'm-extra',
        nome: 'Extra',
        valorPadrao: '500.00',
        lancado: false,
        valorLancado: null,
      },
    ]);
    // A conta de outubro não conta como lançada em novembro.
    const luz = passos.contasFixas.itens.find((i) => i.nome === 'Luz');
    expect(luz).toMatchObject({ lancado: false, valorLancado: null });
  });

  it('conta e soma cada passo: valor lançado onde há, valor padrão onde falta', async () => {
    const { passos } = await ctx.servico.resumo({ familiaId: A, mes: MES });

    expect(passos.receitas).toMatchObject({ quantidade: 2, lancados: 1, subtotal: '8400.00' });
    // Aluguel 2000 lançado + Luz 300 (padrão) + Internet sem valor padrão (0).
    expect(passos.contasFixas).toMatchObject({ quantidade: 3, lancados: 1, subtotal: '2300.00' });
    expect(passos.cofrinhos).toMatchObject({ quantidade: 1, lancados: 1, subtotal: '450.00' });
  });

  it('soma duas aplicações do mesmo modelo no mês', async () => {
    lancou('m-aluguel', '100.00');

    const { passos } = await ctx.servico.resumo({ familiaId: A, mes: MES });

    expect(passos.contasFixas.itens[0]).toMatchObject({ lancado: true, valorLancado: '2100.00' });
  });

  it('a sobra é receitas menos fixas, cofrinhos e a soma dos direitos de lazer', async () => {
    const plano = await ctx.servico.resumo({ familiaId: A, mes: MES });

    // 8400 - 2300 - 450 - (500 + 300)
    expect(plano.sobra).toBe('4850.00');
  });

  it('a sobra pode ficar negativa', async () => {
    modelo('m-conta', 'Conta enorme', 'despesa', '9000.00');

    const plano = await ctx.servico.resumo({ familiaId: A, mes: MES });

    expect(plano.sobra).toBe('-4150.00');
  });

  it('não mistura modelos, lançamentos nem direitos de outra família', async () => {
    modelo('m-b', 'Aluguel de B', 'despesa', '1.00', { familiaId: B });
    lancou('m-b', '1.00', MES, B);
    lancou('m-aluguel', '999.00', MES, B);
    ctx.repo.semearMembro({
      familiaId: B,
      usuarioId: 'carla',
      nome: 'Carla',
      direitoLazer: '9999.00',
    });

    const plano = await ctx.servico.resumo({ familiaId: A, mes: MES });
    const outra = await ctx.servico.resumo({ familiaId: B, mes: MES });

    expect(plano.sobra).toBe('4850.00');
    expect(plano.passos.contasFixas.itens.map((i) => i.templateId)).not.toContain('m-b');
    expect(plano.passos.contasFixas.itens[0]).toMatchObject({ valorLancado: '2000.00' });
    expect(outra.passos.contasFixas.itens.map((i) => i.templateId)).toEqual(['m-b']);
    expect(outra.lazer.pessoas.map((p) => p.usuarioId)).toEqual(['carla']);
  });
});

describe('PlanoMesService — passo 4: lazer de cada um', () => {
  let ctx: ReturnType<typeof montar>;
  const semear = (c: ReturnType<typeof compra>) => ctx.repo.semearCompra(c);

  beforeEach(() => {
    ctx = montar();
  });

  async function pessoas(mes = MES, familiaId = A) {
    const { lazer } = await ctx.servico.resumo({ familiaId, mes });
    return Object.fromEntries(lazer.pessoas.map((p) => [p.usuarioId, p]));
  }

  it('lista cada pessoa com o direito dela e o disponível inteiro quando nada foi descontado', async () => {
    const { ana, bia } = await pessoas();

    expect(ana).toMatchObject({
      nome: 'Ana',
      direito: '500.00',
      desconto: '0.00',
      disponivel: '500.00',
      excedente: '0.00',
      compras: [],
      liberacao: null,
    });
    expect(bia).toMatchObject({ direito: '300.00', disponivel: '300.00' });
  });

  it('desconta a fatura que vence no mês: cartão que vence depois do fechamento do mês anterior', async () => {
    // X fecha 25 e vence 5: compra de outubro vence em novembro; compra de novembro, em dezembro.
    semear(compra(A, CARTAO_X, '2026-10', '120.50', { registrou: 'ana' }));
    semear(compra(A, CARTAO_X, '2026-11', '40.00', { registrou: 'ana' }));

    const { ana } = await pessoas();

    expect(ana.desconto).toBe('120.50');
    expect(ana.compras.map((c) => c.valor)).toEqual(['120.50']);
    expect(ana.disponivel).toBe('379.50');
  });

  it('desconta a fatura que vence no mês: cartão que vence depois do fechamento no mesmo mês', async () => {
    // Y fecha 5 e vence 15: compra de novembro vence em novembro; compra de outubro, em outubro.
    semear(compra(A, CARTAO_Y, '2026-11', '70.00', { registrou: 'ana', lazerDe: 'bia' }));
    semear(compra(A, CARTAO_Y, '2026-10', '33.00', { registrou: 'bia' }));

    const { bia } = await pessoas();

    expect(bia.desconto).toBe('70.00');
    expect(bia.compras).toEqual([
      expect.objectContaining({
        valor: '70.00',
        cartaoId: 'cartao-y',
        cartaoNome: 'Azul',
        cartaoSemDias: false,
      }),
    ]);
  });

  it('na mesma família, cada compra cai no mês de vencimento do cartão dela', async () => {
    semear(compra(A, CARTAO_X, '2026-10', '10.00', { registrou: 'ana' }));
    semear(compra(A, CARTAO_Y, '2026-11', '20.00', { registrou: 'ana' }));
    semear(compra(A, CARTAO_X, '2026-11', '40.00', { registrou: 'ana' }));
    semear(compra(A, CARTAO_Y, '2026-10', '80.00', { registrou: 'ana' }));

    const novembro = await pessoas('2026-11');
    const dezembro = await pessoas('2026-12');

    expect(novembro.ana.desconto).toBe('30.00');
    expect(dezembro.ana.desconto).toBe('40.00');
  });

  it('cada parcela vale no mês dela', async () => {
    for (const mes of ['2026-09', '2026-10', '2026-11']) {
      semear(compra(A, CARTAO_X, mes, '100.00', { registrou: 'ana' }));
    }

    const { ana } = await pessoas();

    // Só a parcela de outubro (vence em novembro).
    expect(ana.desconto).toBe('100.00');
  });

  it('gasto "da família" não desconta de ninguém', async () => {
    semear(compra(A, CARTAO_Y, '2026-11', '55.00', { registrou: 'ana', daFamilia: true }));

    const { ana, bia } = await pessoas();

    expect([ana.desconto, bia.desconto]).toEqual(['0.00', '0.00']);
  });

  it('lançamento antigo sem dono vale para quem lançou', async () => {
    semear(compra(A, CARTAO_Y, '2026-11', '10.00', { registrou: 'bia' }));

    const { bia } = await pessoas();

    expect(bia.desconto).toBe('10.00');
  });

  it('o dono explícito vale mais que quem lançou', async () => {
    semear(compra(A, CARTAO_Y, '2026-11', '10.00', { registrou: 'ana', lazerDe: 'bia' }));

    const { ana, bia } = await pessoas();

    expect([ana.desconto, bia.desconto]).toEqual(['0.00', '10.00']);
  });

  it('compra de quem saiu da família não aparece nem desconta de ninguém', async () => {
    semear(compra(A, CARTAO_Y, '2026-11', '99.00', { registrou: 'carla', lazerDe: 'carla' }));
    semear(compra(A, CARTAO_Y, '2026-11', '98.00', { registrou: 'carla' }));

    const resultado = await pessoas();

    expect(Object.keys(resultado)).toEqual(['ana', 'bia']);
    expect([resultado.ana.desconto, resultado.bia.desconto]).toEqual(['0.00', '0.00']);
  });

  it('cartão sem os dois dias vale o próprio mês de referência e é marcado como semDias', async () => {
    semear(compra(A, CARTAO_Z, '2026-11', '25.00', { registrou: 'ana' }));
    semear(compra(A, CARTAO_Z, '2026-10', '26.00', { registrou: 'ana' }));

    const { lazer } = await ctx.servico.resumo({ familiaId: A, mes: MES });
    const ana = lazer.pessoas.find((p) => p.usuarioId === 'ana');

    expect(ana?.desconto).toBe('25.00');
    expect(ana?.compras[0]).toMatchObject({ cartaoSemDias: true });
    expect(lazer.cartoesSemDias).toEqual([{ id: 'cartao-z', nome: 'Sem dias' }]);
  });

  it('o disponível não fica negativo: o que passou do direito vira excedente', async () => {
    semear(compra(A, CARTAO_Y, '2026-11', '350.00', { registrou: 'bia' }));

    const { bia } = await pessoas();

    expect(bia).toMatchObject({ desconto: '350.00', disponivel: '0.00', excedente: '50.00' });
  });

  it('não desconta compra de outra categoria nem de outra família', async () => {
    semear(
      compra(A, CARTAO_Y, '2026-11', '10.00', { registrou: 'ana', categoriaId: 'cat-mercado' }),
    );
    ctx.repo.semearCategoriaLazer(B, LAZER_B);
    ctx.repo.semearMembro({
      familiaId: B,
      usuarioId: 'ana',
      nome: 'Ana de B',
      direitoLazer: '100.00',
    });
    semear(compra(B, CARTAO_Y, '2026-11', '77.00', { registrou: 'ana' }));

    const daA = await pessoas(MES, A);
    const daB = await pessoas(MES, B);

    expect(daA.ana.desconto).toBe('0.00');
    expect(daB.ana).toMatchObject({ desconto: '77.00', direito: '100.00' });
  });

  it('família sem categoria de lazer: passo 4 sem descontos e marcado como não configurado', async () => {
    const semLazer = new InMemoryPlanoMesRepository();
    semLazer.semearMembro({ familiaId: A, usuarioId: 'ana', nome: 'Ana', direitoLazer: '500.00' });
    semLazer.semearCompra({ ...compra(A, CARTAO_Y, '2026-11', '10.00', { registrou: 'ana' }) });

    const { lazer } = await new PlanoMesService(semLazer).resumo({ familiaId: A, mes: MES });

    expect(lazer.categoriaLazerConfigurada).toBe(false);
    expect(lazer.pessoas).toEqual([
      expect.objectContaining({
        usuarioId: 'ana',
        desconto: '0.00',
        disponivel: '500.00',
        compras: [],
      }),
    ]);
  });

  it('categoria de lazer desativada conta como não configurada', async () => {
    ctx.repo.semearCategoriaLazer(A, LAZER_A, false);

    const { lazer } = await ctx.servico.resumo({ familiaId: A, mes: MES });

    expect(lazer.categoriaLazerConfigurada).toBe(false);
  });

  it('mostra a liberação do mês com os valores de quando foi liberada', async () => {
    ctx.repo.semearLiberacao({
      familiaId: A,
      mesReferencia: MES,
      id: 'lib-1',
      usuarioId: 'ana',
      direito: '400.00',
      desconto: '100.00',
      valor: '300.00',
      transacaoId: 't-lib',
      liberadoEm: new Date('2026-11-17T12:00:00Z'),
    });
    ctx.repo.semearLiberacao({
      familiaId: A,
      mesReferencia: '2026-10',
      id: 'lib-antiga',
      usuarioId: 'bia',
      direito: '1.00',
      desconto: '0.00',
      valor: '1.00',
      transacaoId: null,
      liberadoEm: new Date('2026-10-17T12:00:00Z'),
    });

    const { ana, bia } = await pessoas();

    expect(ana.liberacao).toEqual({
      id: 'lib-1',
      direito: '400.00',
      desconto: '100.00',
      valor: '300.00',
      transacaoId: 't-lib',
      liberadoEm: '2026-11-17T12:00:00.000Z',
    });
    expect(bia.liberacao).toBeNull();
  });

  it('informa o mês em que vencem as faturas descontadas', async () => {
    const { lazer } = await ctx.servico.resumo({ familiaId: A, mes: '2026-12' });

    expect(lazer.mesVencimento).toBe('2026-12');
    expect(lazer.categoriaLazerConfigurada).toBe(true);
  });
});
