import { describe, expect, it } from 'vitest';

import { InMemoryIdempotenciaRepository } from '../../shared/idempotencia/idempotencia.repository.js';
import { InMemoryReferenciaOwnershipRepository } from '../../shared/referencia-ownership/referencia-ownership.repository.js';
import {
  ReferenciaInvalidaError,
  ReferenciaOwnershipValidator,
} from '../../shared/referencia-ownership/referencia-ownership.validator.js';
import { InMemoryUnitOfWork } from '../../shared/unit-of-work/in-memory-unit-of-work.js';
import { InMemoryLiberacaoLazerRepository } from '../plano-mes/plano-mes.liberacao.repository.js';
import { InMemoryTransacaoRepository } from './transacao.repository.js';
import { LancamentoDeLiberacaoLazerError, TransacaoService } from './transacao.service.js';

const FAMILIA_A = 'familia-a';
const FAMILIA_B = 'familia-b';

function setup() {
  const referencias = new InMemoryReferenciaOwnershipRepository();
  referencias.addCategoria({ id: 'cat-a', familiaId: FAMILIA_A, tipo: 'despesa', ativo: true });
  referencias.addMembro({ id: 'ana', familiaId: FAMILIA_A });
  referencias.addMembro({ id: 'bia', familiaId: FAMILIA_A });
  referencias.addMembro({ id: 'carla', familiaId: FAMILIA_B });
  const repository = new InMemoryTransacaoRepository();
  const liberacoes = new InMemoryLiberacaoLazerRepository();
  const service = new TransacaoService(
    repository,
    new ReferenciaOwnershipValidator(referencias),
    new InMemoryUnitOfWork({
      transacoes: repository,
      idempotencia: new InMemoryIdempotenciaRepository(),
    }),
    undefined,
    undefined,
    liberacoes,
  );
  return { repository, service, liberacoes };
}

const base = {
  familiaId: FAMILIA_A,
  tipo: 'despesa' as const,
  valor: '80.00',
  categoriaId: 'cat-a',
  descricao: 'Cinema',
  data: '2026-11-10',
  usuarioRegistrouId: 'ana',
};

describe('TransacaoService — de quem é o gasto de lazer', () => {
  describe('registrar', () => {
    it('sem dono, o lançamento fica sem dono e não é "da família"', async () => {
      const { service } = setup();

      const t = await service.registrar(base);

      expect(t).toMatchObject({ lazerDeUsuarioId: null, lazerDaFamilia: false, templateId: null });
    });

    it('grava o dono quando é membro da família', async () => {
      const { service } = setup();

      const t = await service.registrar({ ...base, lazerDeUsuarioId: 'bia' });

      expect(t).toMatchObject({ lazerDeUsuarioId: 'bia', lazerDaFamilia: false });
    });

    it('grava "da família" sem dono', async () => {
      const { service } = setup();

      const t = await service.registrar({ ...base, lazerDaFamilia: true });

      expect(t).toMatchObject({ lazerDeUsuarioId: null, lazerDaFamilia: true });
    });

    it('rejeita dono de outra família sem gravar nada', async () => {
      const { service, repository } = setup();

      const erro = await service
        .registrar({ ...base, lazerDeUsuarioId: 'carla' })
        .catch((e: unknown) => e);

      expect(erro).toBeInstanceOf(ReferenciaInvalidaError);
      expect(erro).toMatchObject({ entidade: 'membro', motivo: 'nao_encontrada' });
      expect(await repository.list({ familiaId: FAMILIA_A })).toHaveLength(0);
    });

    it('rejeita dono que não é (mais) membro', async () => {
      const { service } = setup();

      await expect(service.registrar({ ...base, lazerDeUsuarioId: 'saiu' })).rejects.toMatchObject({
        entidade: 'membro',
      });
    });

    it('parcelas e repetições herdam o dono do lazer', async () => {
      const { service, repository } = setup();

      await service.registrar({
        ...base,
        lazerDeUsuarioId: 'bia',
        parcelado: true,
        numeroParcelas: 3,
      });

      const todas = await repository.list({ familiaId: FAMILIA_A });
      expect(todas).toHaveLength(3);
      expect(todas.every((t) => t.lazerDeUsuarioId === 'bia')).toBe(true);
    });
  });

  describe('editar', () => {
    const edicao = (id: string) => ({ ...base, id, valor: '90.00' });

    it('define o dono de um lançamento antigo', async () => {
      const { service } = setup();
      const t = await service.registrar(base);

      const editada = await service.editar({ ...edicao(t.id), lazerDeUsuarioId: 'bia' });

      expect(editada).toMatchObject({ lazerDeUsuarioId: 'bia', lazerDaFamilia: false });
    });

    it('sem enviar o dono, mantém o que já estava', async () => {
      const { service } = setup();
      const t = await service.registrar({ ...base, lazerDeUsuarioId: 'bia' });

      const editada = await service.editar(edicao(t.id));

      expect(editada).toMatchObject({ lazerDeUsuarioId: 'bia', valor: '90.00' });
    });

    it('trocar para "da família" limpa o dono, e voltar para uma pessoa limpa "da família"', async () => {
      const { service } = setup();
      const t = await service.registrar({ ...base, lazerDeUsuarioId: 'bia' });

      const daFamilia = await service.editar({ ...edicao(t.id), lazerDaFamilia: true });
      expect(daFamilia).toMatchObject({ lazerDeUsuarioId: null, lazerDaFamilia: true });

      const deAna = await service.editar({ ...edicao(t.id), lazerDeUsuarioId: 'ana' });
      expect(deAna).toMatchObject({ lazerDeUsuarioId: 'ana', lazerDaFamilia: false });
    });

    it('enviar null remove o dono (volta a valer quem lançou)', async () => {
      const { service } = setup();
      const t = await service.registrar({ ...base, lazerDeUsuarioId: 'bia' });

      const editada = await service.editar({ ...edicao(t.id), lazerDeUsuarioId: null });

      expect(editada.lazerDeUsuarioId).toBeNull();
    });

    it('rejeita trocar o dono por quem não é membro e não muda nada', async () => {
      const { service } = setup();
      const t = await service.registrar({ ...base, lazerDeUsuarioId: 'bia' });

      await expect(
        service.editar({ ...edicao(t.id), lazerDeUsuarioId: 'carla' }),
      ).rejects.toBeInstanceOf(ReferenciaInvalidaError);

      const atual = await service.detalhe({ id: t.id, familiaId: FAMILIA_A });
      expect(atual).toMatchObject({ lazerDeUsuarioId: 'bia', valor: '80.00' });
    });

    it('mantém o dono que saiu da família quando ele não é alterado', async () => {
      const { service, repository } = setup();
      const t = await service.registrar({ ...base, lazerDeUsuarioId: 'bia' });
      // bia sai da família: a referência do lançamento continua, só não é mais membro.
      const referenciasSemBia = new InMemoryReferenciaOwnershipRepository();
      referenciasSemBia.addCategoria({
        id: 'cat-a',
        familiaId: FAMILIA_A,
        tipo: 'despesa',
        ativo: true,
      });
      const servicoDepois = new TransacaoService(
        repository,
        new ReferenciaOwnershipValidator(referenciasSemBia),
        new InMemoryUnitOfWork({
          transacoes: repository,
          idempotencia: new InMemoryIdempotenciaRepository(),
        }),
      );

      const editada = await servicoDepois.editar({ ...edicao(t.id), lazerDeUsuarioId: 'bia' });

      expect(editada).toMatchObject({ lazerDeUsuarioId: 'bia', valor: '90.00' });
    });
  });

  describe('despesa de uma liberação de lazer', () => {
    async function comLiberacao() {
      const ctx = setup();
      const t = await ctx.service.registrar({ ...base, descricao: 'Lazer liberado' });
      ctx.liberacoes.vincularTransacao({ familiaId: FAMILIA_A, transacaoId: t.id });
      return { ...ctx, t };
    }

    it('recusa editar com 409 e não muda nada', async () => {
      const { service, t } = await comLiberacao();

      const erro = await service
        .editar({ ...base, id: t.id, valor: '1.00' })
        .catch((e: unknown) => e);

      expect(erro).toBeInstanceOf(LancamentoDeLiberacaoLazerError);
      expect(erro).toMatchObject({ statusHttp: 409, code: 'LANCAMENTO_DE_LIBERACAO_LAZER' });
      expect((erro as Error).message).toContain(t.id);
      expect((await service.detalhe({ id: t.id, familiaId: FAMILIA_A })).valor).toBe('80.00');
    });

    it('recusa excluir com 409 e mantém o lançamento', async () => {
      const { service, t } = await comLiberacao();

      await expect(service.excluir({ id: t.id, familiaId: FAMILIA_A })).rejects.toBeInstanceOf(
        LancamentoDeLiberacaoLazerError,
      );

      expect(await service.detalhe({ id: t.id, familiaId: FAMILIA_A })).toMatchObject({ id: t.id });
    });

    it('a liberação de outra família não protege o lançamento daqui', async () => {
      const { service, liberacoes } = setup();
      const t = await service.registrar(base);
      liberacoes.vincularTransacao({ familiaId: FAMILIA_B, transacaoId: t.id });

      await expect(service.excluir({ id: t.id, familiaId: FAMILIA_A })).resolves.toBeUndefined();
    });
  });
});
