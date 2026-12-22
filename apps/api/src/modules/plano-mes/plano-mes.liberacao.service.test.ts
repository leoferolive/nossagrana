import { beforeEach, describe, expect, it } from 'vitest';

import { InMemoryIdempotenciaRepository } from '../../shared/idempotencia/idempotencia.repository.js';
import type { PedidoIdempotente } from '../../shared/idempotencia/idempotencia.types.js';
import { InMemoryReferenciaOwnershipRepository } from '../../shared/referencia-ownership/referencia-ownership.repository.js';
import {
  ReferenciaInvalidaError,
  ReferenciaOwnershipValidator,
} from '../../shared/referencia-ownership/referencia-ownership.validator.js';
import { InMemoryUnitOfWork } from '../../shared/unit-of-work/in-memory-unit-of-work.js';
import { InMemoryTransacaoRepository } from '../transacao/transacao.repository.js';
import { AdminsFake, RelogioFixo, SnapshotNotifierFake } from './plano-mes.fakes.js';
import { InMemoryLiberacaoLazerRepository } from './plano-mes.liberacao.repository.js';
import { LiberacaoLazerService } from './plano-mes.liberacao.service.js';
import { InMemoryPlanoMesRepository } from './plano-mes.repository.in-memory.js';
import type { LiberacaoRepositorios } from './plano-mes.types.js';

const A = 'familia-a';
const B = 'familia-b';
const MES = '2026-11';
const LAZER = 'cat-lazer-a';
const CARTAO = { id: 'cartao-y', nome: 'Azul', dataFechamento: 5, dataVencimento: 15 };

function montar() {
  const liberacoes = new InMemoryLiberacaoLazerRepository();
  const planoMes = new InMemoryPlanoMesRepository(liberacoes);
  const transacoes = new InMemoryTransacaoRepository();
  const idempotencia = new InMemoryIdempotenciaRepository();
  const referencias = new InMemoryReferenciaOwnershipRepository();
  const snapshot = new SnapshotNotifierFake();
  const relogio = new RelogioFixo('2026-11-17');
  const servico = new LiberacaoLazerService({
    unitOfWork: new InMemoryUnitOfWork<LiberacaoRepositorios>({
      planoMes,
      liberacoes,
      transacoes,
      idempotencia,
    }),
    planoMes,
    referencias: new ReferenciaOwnershipValidator(referencias),
    admins: new AdminsFake([{ familiaId: A, usuarioId: 'ana' }]),
    snapshot,
    relogio,
  });
  for (const [familiaId, usuarioId, nome, direito] of [
    [A, 'ana', 'Ana', '500.00'],
    [A, 'bia', 'Bia', '300.00'],
    [B, 'carla', 'Carla', '700.00'],
  ] as const) {
    planoMes.semearMembro({ familiaId, usuarioId, nome, direitoLazer: direito });
    referencias.addMembro({ id: usuarioId, familiaId });
  }
  planoMes.semearCategoriaLazer(A, LAZER);
  referencias.addCategoria({ id: LAZER, familiaId: A, tipo: 'despesa', ativo: true });
  return {
    servico,
    planoMes,
    transacoes,
    liberacoes,
    idempotencia,
    snapshot,
    relogio,
    referencias,
  };
}

type Contexto = ReturnType<typeof montar>;

const liberar = (c: Contexto, usuarioIds: string[], mes = MES, familiaId = A) =>
  c.servico.liberar({ familiaId, atorId: 'ana', mes, usuarioIds }, null);

let seq = 0;
function comprarNoCartao(c: Contexto, valor: string, usuario: string, familiaId = A) {
  seq += 1;
  c.planoMes.semearCompra({
    familiaId,
    categoriaId: LAZER,
    transacaoId: `compra-${seq}`,
    descricao: `Compra ${seq}`,
    data: '2026-11-10',
    valor,
    mesReferencia: MES,
    usuarioRegistrouId: usuario,
    lazerDeUsuarioId: null,
    lazerDaFamilia: false,
    cartao: CARTAO,
  });
}

const despesasDe = (c: Contexto, familiaId = A) => c.transacoes.list({ familiaId });

describe('LiberacaoLazerService — direito de lazer', () => {
  let c: Contexto;
  beforeEach(() => {
    c = montar();
  });

  it('o admin da família edita o direito de um membro', async () => {
    const resposta = await c.servico.definirDireito({
      familiaId: A,
      atorId: 'ana',
      usuarioId: 'bia',
      valor: '350.50',
    });

    expect(resposta).toEqual({ usuarioId: 'bia', direito: '350.50' });
    const membros = await c.planoMes.listarMembros({ familiaId: A });
    expect(membros.find((m) => m.usuarioId === 'bia')?.direitoLazer).toBe('350.50');
  });

  it('membro que não é admin recebe 403 e nada muda', async () => {
    const erro = await c.servico
      .definirDireito({ familiaId: A, atorId: 'bia', usuarioId: 'bia', valor: '999.00' })
      .catch((e: unknown) => e);

    expect(erro).toMatchObject({ statusHttp: 403, code: 'APENAS_ADMIN' });
    const membros = await c.planoMes.listarMembros({ familiaId: A });
    expect(membros.find((m) => m.usuarioId === 'bia')?.direitoLazer).toBe('300.00');
  });

  it('aceita zero', async () => {
    const resposta = await c.servico.definirDireito({
      familiaId: A,
      atorId: 'ana',
      usuarioId: 'bia',
      valor: '0',
    });

    expect(resposta.direito).toBe('0.00');
  });

  it('pessoa de outra família é recusada como membro inexistente e o direito dela não muda', async () => {
    const erro = await c.servico
      .definirDireito({ familiaId: A, atorId: 'ana', usuarioId: 'carla', valor: '1.00' })
      .catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ReferenciaInvalidaError);
    expect(erro).toMatchObject({ entidade: 'membro' });
    const deB = await c.planoMes.listarMembros({ familiaId: B });
    expect(deB[0]?.direitoLazer).toBe('700.00');
  });

  it('admin de outra família não edita o direito desta', async () => {
    const outro = montar();
    outro.planoMes.semearMembro({
      familiaId: B,
      usuarioId: 'dora',
      nome: 'Dora',
      direitoLazer: '1.00',
    });

    await expect(
      c.servico.definirDireito({ familiaId: A, atorId: 'dora', usuarioId: 'bia', valor: '1.00' }),
    ).rejects.toMatchObject({ code: 'APENAS_ADMIN' });
  });
});

describe('LiberacaoLazerService — liberar', () => {
  let c: Contexto;
  beforeEach(() => {
    c = montar();
    comprarNoCartao(c, '120.50', 'ana');
  });

  it('lança a despesa do disponível na categoria de lazer, sem forma de pagamento, em nome da pessoa', async () => {
    const resultado = await liberar(c, ['ana']);

    expect(resultado).toMatchObject({ tipo: 'executada' });
    const [despesa] = await despesasDe(c);
    expect(despesa).toMatchObject({
      familiaId: A,
      tipo: 'despesa',
      valor: '379.50',
      categoriaId: LAZER,
      metodoPagamentoId: null,
      lazerDeUsuarioId: 'ana',
      lazerDaFamilia: false,
      data: '2026-11-17',
      mesReferencia: MES,
      usuarioRegistrouId: 'ana',
    });
  });

  it('grava a liberação com o direito, o desconto e o valor de quando foi feita', async () => {
    await liberar(c, ['ana']);

    const [lib] = await c.liberacoes.listarDoMes({ familiaId: A, mesReferencia: MES });
    expect(lib).toMatchObject({
      usuarioId: 'ana',
      direito: '500.00',
      desconto: '120.50',
      valor: '379.50',
    });
    const [despesa] = await despesasDe(c);
    expect(lib?.transacaoId).toBe(despesa?.id);
  });

  it('responde, para cada pessoa, a ação e os valores', async () => {
    const resultado = await liberar(c, ['bia', 'ana']);

    if (resultado.tipo !== 'executada') throw new Error('esperado executada');
    expect(resultado.valor.liberacoes).toEqual([
      expect.objectContaining({
        usuarioId: 'ana',
        acao: 'liberada',
        valor: '379.50',
        desconto: '120.50',
      }),
      expect.objectContaining({
        usuarioId: 'bia',
        acao: 'liberada',
        valor: '300.00',
        desconto: '0.00',
      }),
    ]);
    expect(await despesasDe(c)).toHaveLength(2);
  });

  it('disponível zero grava a liberação sem lançar despesa', async () => {
    comprarNoCartao(c, '400.00', 'ana');

    await liberar(c, ['ana']);

    expect(await despesasDe(c)).toHaveLength(0);
    const [lib] = await c.liberacoes.listarDoMes({ familiaId: A, mesReferencia: MES });
    expect(lib).toMatchObject({ valor: '0.00', transacaoId: null });
  });

  it('refazer com o direito alterado (X para Y) atualiza a mesma despesa e a mesma liberação', async () => {
    await liberar(c, ['ana']);
    await c.servico.definirDireito({
      familiaId: A,
      atorId: 'ana',
      usuarioId: 'ana',
      valor: '600.00',
    });
    c.relogio.mudarPara('2026-11-20');

    const resultado = await liberar(c, ['ana']);

    if (resultado.tipo !== 'executada') throw new Error('esperado executada');
    expect(resultado.valor.liberacoes[0]).toMatchObject({ acao: 'refeita', valor: '479.50' });
    const despesas = await despesasDe(c);
    expect(despesas).toHaveLength(1);
    expect(despesas[0]).toMatchObject({ valor: '479.50', data: '2026-11-17' });
    const libs = await c.liberacoes.listarDoMes({ familiaId: A, mesReferencia: MES });
    expect(libs).toHaveLength(1);
    expect(libs[0]).toMatchObject({
      direito: '600.00',
      valor: '479.50',
      transacaoId: despesas[0]?.id,
    });
  });

  it('refazer de zero para valor (0 para X) cria a despesa e liga à liberação existente', async () => {
    comprarNoCartao(c, '400.00', 'ana');
    await liberar(c, ['ana']);
    await c.servico.definirDireito({
      familiaId: A,
      atorId: 'ana',
      usuarioId: 'ana',
      valor: '1000.00',
    });

    await liberar(c, ['ana']);

    const despesas = await despesasDe(c);
    expect(despesas).toHaveLength(1);
    expect(despesas[0]?.valor).toBe('479.50');
    const libs = await c.liberacoes.listarDoMes({ familiaId: A, mesReferencia: MES });
    expect(libs).toHaveLength(1);
    expect(libs[0]?.transacaoId).toBe(despesas[0]?.id);
  });

  it('refazer para zero (X para 0) remove a despesa e mantém a liberação sem lançamento', async () => {
    await liberar(c, ['ana']);
    comprarNoCartao(c, '400.00', 'ana');

    await liberar(c, ['ana']);

    expect(await despesasDe(c)).toHaveLength(0);
    const libs = await c.liberacoes.listarDoMes({ familiaId: A, mesReferencia: MES });
    expect(libs).toHaveLength(1);
    expect(libs[0]).toMatchObject({ valor: '0.00', transacaoId: null });
  });

  it('só libera o mês corrente: mês passado e mês futuro dão 409 sem gravar', async () => {
    for (const mes of ['2026-10', '2026-12']) {
      const erro = await liberar(c, ['ana'], mes).catch((e: unknown) => e);
      expect(erro).toMatchObject({ statusHttp: 409, code: 'MES_FECHADO_PARA_LAZER' });
      expect((erro as Error).message).toContain(mes);
    }
    expect(await despesasDe(c)).toHaveLength(0);
  });

  it('o mês corrente vem do relógio (virada de mês)', async () => {
    c.relogio.mudarPara('2026-12-01');

    await expect(liberar(c, ['ana'], MES)).rejects.toMatchObject({
      code: 'MES_FECHADO_PARA_LAZER',
    });
    await expect(liberar(c, ['ana'], '2026-12')).resolves.toMatchObject({ tipo: 'executada' });
  });

  it('família sem categoria de lazer: 409 CATEGORIA_LAZER_AUSENTE', async () => {
    const semLazer = montar();
    semLazer.planoMes.semearMembro({
      familiaId: 'sem',
      usuarioId: 'zeca',
      nome: 'Zeca',
      direitoLazer: '10.00',
    });
    semLazer.referencias.addMembro({ id: 'zeca', familiaId: 'sem' });

    const erro = await liberar(semLazer, ['zeca'], MES, 'sem').catch((e: unknown) => e);

    expect(erro).toMatchObject({ statusHttp: 409, code: 'CATEGORIA_LAZER_AUSENTE' });
  });

  it('categoria de lazer desativada: 409 CATEGORIA_LAZER_AUSENTE, não 422', async () => {
    c.planoMes.semearCategoriaLazer(A, LAZER, false);

    await expect(liberar(c, ['ana'])).rejects.toMatchObject({ code: 'CATEGORIA_LAZER_AUSENTE' });
  });

  it('pessoa de outra família ou que saiu: 422 e nenhuma outra pessoa é liberada', async () => {
    const erro = await liberar(c, ['ana', 'carla']).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ReferenciaInvalidaError);
    expect(await despesasDe(c)).toHaveLength(0);
    expect(await c.liberacoes.listarDoMes({ familiaId: A, mesReferencia: MES })).toHaveLength(0);
  });

  it('o direito e as compras de uma família não entram na liberação de outra', async () => {
    comprarNoCartao(c, '999.00', 'carla', B);

    await liberar(c, ['ana']);

    const [despesa] = await despesasDe(c);
    expect(despesa?.valor).toBe('379.50');
    expect(await despesasDe(c, B)).toHaveLength(0);
  });

  it('pessoa repetida na lista é liberada uma vez só', async () => {
    await liberar(c, ['ana', 'ana']);

    expect(await despesasDe(c)).toHaveLength(1);
  });

  it('marca o snapshot do mês como divergente uma vez, depois do commit', async () => {
    await liberar(c, ['ana', 'bia']);

    expect(c.snapshot.marcados).toEqual([{ familiaId: A, mesReferencia: MES }]);
  });

  it('não marca o snapshot quando a liberação falha', async () => {
    await liberar(c, ['ana', 'carla']).catch(() => undefined);

    expect(c.snapshot.marcados).toEqual([]);
  });
});

describe('LiberacaoLazerService — Idempotency-Key', () => {
  const pedido: PedidoIdempotente = {
    familiaId: A,
    chave: 'chave-liberar-1',
    operacao: 'POST /api/plano-mes/lazer',
    hashPayload: 'hash-1',
  };
  const opcoes = { pedido, responder: (valor: object) => ({ statusCode: 200, corpo: valor }) };

  it('reenviar com a mesma chave devolve a mesma resposta sem lançar de novo nem marcar o snapshot', async () => {
    const c = montar();
    const entrada = { familiaId: A, atorId: 'ana', mes: MES, usuarioIds: ['ana'] };

    const primeira = await c.servico.liberar(entrada, opcoes);
    const segunda = await c.servico.liberar(entrada, opcoes);

    expect(primeira.tipo).toBe('executada');
    expect(segunda).toMatchObject({ tipo: 'repetida' });
    if (primeira.tipo !== 'executada' || segunda.tipo !== 'repetida') throw new Error('inesperado');
    expect(segunda.resposta.corpo).toEqual(primeira.valor);
    expect(await despesasDe(c)).toHaveLength(1);
    expect(c.snapshot.marcados).toHaveLength(1);
  });
});

describe('LiberacaoLazerService — desfazer', () => {
  let c: Contexto;
  beforeEach(async () => {
    c = montar();
    comprarNoCartao(c, '120.50', 'ana');
    await liberar(c, ['ana', 'bia']);
    c.snapshot.marcados.length = 0;
  });

  it('remove a despesa e a liberação da pessoa, e só dela', async () => {
    await c.servico.desfazer({ familiaId: A, mes: MES, usuarioId: 'ana' });

    const despesas = await despesasDe(c);
    expect(despesas.map((d) => d.lazerDeUsuarioId)).toEqual(['bia']);
    const libs = await c.liberacoes.listarDoMes({ familiaId: A, mesReferencia: MES });
    expect(libs.map((l) => l.usuarioId)).toEqual(['bia']);
  });

  it('desfazer uma liberação sem despesa (disponível zero) só remove a liberação', async () => {
    comprarNoCartao(c, '400.00', 'ana');
    await liberar(c, ['ana']);
    expect(await despesasDe(c)).toHaveLength(1);

    await c.servico.desfazer({ familiaId: A, mes: MES, usuarioId: 'ana' });
    await c.servico.desfazer({ familiaId: A, mes: MES, usuarioId: 'bia' });

    expect(await c.liberacoes.listarDoMes({ familiaId: A, mesReferencia: MES })).toHaveLength(0);
    expect(await despesasDe(c)).toHaveLength(0);
  });

  it('marca o snapshot do mês como divergente', async () => {
    await c.servico.desfazer({ familiaId: A, mes: MES, usuarioId: 'ana' });

    expect(c.snapshot.marcados).toEqual([{ familiaId: A, mesReferencia: MES }]);
  });

  it('sem liberação: 404 com a pessoa e o mês', async () => {
    const erro = await c.servico
      .desfazer({ familiaId: A, mes: '2026-11', usuarioId: 'zeca' })
      .catch((e: unknown) => e);

    expect(erro).toMatchObject({ statusHttp: 404, code: 'LIBERACAO_NAO_ENCONTRADA' });
    expect((erro as Error).message).toContain('zeca');
  });

  it('mês passado: 409 e nada é removido', async () => {
    const erro = await c.servico
      .desfazer({ familiaId: A, mes: '2026-10', usuarioId: 'ana' })
      .catch((e: unknown) => e);

    expect(erro).toMatchObject({ statusHttp: 409, code: 'MES_FECHADO_PARA_LAZER' });
    expect(await despesasDe(c)).toHaveLength(2);
  });

  it('não alcança a liberação de outra família', async () => {
    await expect(
      c.servico.desfazer({ familiaId: B, mes: MES, usuarioId: 'ana' }),
    ).rejects.toMatchObject({ code: 'LIBERACAO_NAO_ENCONTRADA' });
    expect(await despesasDe(c)).toHaveLength(2);
  });
});
