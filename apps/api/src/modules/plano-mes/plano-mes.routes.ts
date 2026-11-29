import {
  planoMesDesfazerLazerQuerySchema,
  planoMesDireitoLazerRequestSchema,
  planoMesLiberarLazerRequestSchema,
  planoMesQuerySchema,
  planoMesUsuarioParamsSchema,
} from '@nossagrana/types';
import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';

import { env } from '../../config/env.js';
import { db } from '../../db/client.js';
import {
  pedidoIdempotenteDaRequisicao,
  responderIdempotente,
} from '../../shared/idempotencia/idempotencia.http.js';
import type { RespostaGravada } from '../../shared/idempotencia/idempotencia.types.js';
import { DrizzleReferenciaOwnershipRepository } from '../../shared/referencia-ownership/referencia-ownership.repository.js';
import { ReferenciaOwnershipValidator } from '../../shared/referencia-ownership/referencia-ownership.validator.js';
import {
  repositoriosInMemoryDe,
  validadorReferenciasInMemory,
} from '../../shared/repositorios-in-memory.js';
import { ConflitoDeConcorrenciaError } from '../../shared/unit-of-work/conflito-concorrencia.js';
import { responderConflitoDeConcorrencia } from '../../shared/unit-of-work/conflito-concorrencia.http.js';
import { InMemoryUnitOfWork } from '../../shared/unit-of-work/in-memory-unit-of-work.js';
import { DrizzleFamiliaRepository } from '../familia/familia.repository.js';
import {
  DrizzleHistoricoRepository,
  InMemoryHistoricoRepository,
} from '../historico/historico.repository.js';
import { SnapshotService } from '../historico/snapshot.service.js';
import { LiberacaoLazerService, type ResultadoLiberacao } from './plano-mes.liberacao.service.js';
import { RelogioSaoPaulo } from './plano-mes.relogio.js';
import { DrizzlePlanoMesRepository } from './plano-mes.repository.js';
import {
  planoMesDesfazerLazerSchema,
  planoMesDireitoLazerSchema,
  planoMesLiberarLazerSchema,
  planoMesResumoSchema,
} from './plano-mes.schema.js';
import { PlanoMesService } from './plano-mes.service.js';
import { criarUnitOfWorkLiberacaoDrizzle } from './plano-mes.unit-of-work.js';
import type { LiberacaoRepositorios } from './plano-mes.types.js';

interface Servicos {
  plano: PlanoMesService;
  liberacao: LiberacaoLazerService;
}

const servicosEmMemoria = (fastify: FastifyInstance): Servicos => {
  const repositorios = repositoriosInMemoryDe(fastify);
  return {
    plano: new PlanoMesService(repositorios.planoMes),
    liberacao: new LiberacaoLazerService({
      unitOfWork: new InMemoryUnitOfWork<LiberacaoRepositorios>({
        planoMes: repositorios.planoMes,
        liberacoes: repositorios.liberacoesLazer,
        transacoes: repositorios.transacoes,
        idempotencia: repositorios.idempotencia,
      }),
      planoMes: repositorios.planoMes,
      referencias: validadorReferenciasInMemory(repositorios),
      admins: repositorios.familias,
      snapshot: new SnapshotService(new InMemoryHistoricoRepository()),
      relogio: new RelogioSaoPaulo(),
    }),
  };
};

const servicosDeProducao = (): Servicos => {
  const planoMes = new DrizzlePlanoMesRepository();
  return {
    plano: new PlanoMesService(planoMes),
    liberacao: new LiberacaoLazerService({
      unitOfWork: criarUnitOfWorkLiberacaoDrizzle(db),
      planoMes,
      referencias: new ReferenciaOwnershipValidator(new DrizzleReferenciaOwnershipRepository()),
      admins: new DrizzleFamiliaRepository(),
      snapshot: new SnapshotService(new DrizzleHistoricoRepository()),
      relogio: new RelogioSaoPaulo(),
    }),
  };
};

/** Resposta do liberar, gravada para replay da `Idempotency-Key` (#90). */
const respostaDoLiberar = (resultado: ResultadoLiberacao): RespostaGravada => ({
  statusCode: 200,
  corpo: { data: resultado },
});

type Guardas = FastifyInstance['authenticate'][];

function rotaDoResumo(fastify: FastifyInstance, plano: PlanoMesService, preHandler: Guardas) {
  fastify.get(
    '/plano-mes',
    { preHandler, schema: planoMesResumoSchema },
    async (request, reply) => {
      const { mes } = planoMesQuerySchema.parse(request.query);
      const data = await plano.resumo({ familiaId: request.familiaIdAtiva as string, mes });
      return reply.code(200).send({ data });
    },
  );
}

function rotaDoDireito(
  fastify: FastifyInstance,
  liberacao: LiberacaoLazerService,
  preHandler: Guardas,
) {
  fastify.put(
    '/plano-mes/direito-lazer/:usuarioId',
    { preHandler, schema: planoMesDireitoLazerSchema },
    async (request, reply) => {
      const { usuarioId } = planoMesUsuarioParamsSchema.parse(request.params);
      const { valor } = planoMesDireitoLazerRequestSchema.parse(request.body);
      const data = await liberacao.definirDireito({
        familiaId: request.familiaIdAtiva as string,
        atorId: request.user.sub,
        usuarioId,
        valor,
      });
      return reply.code(200).send({ data });
    },
  );
}

function rotaDeLiberar(
  fastify: FastifyInstance,
  liberacao: LiberacaoLazerService,
  preHandler: Guardas,
) {
  fastify.post(
    '/plano-mes/lazer',
    { preHandler, schema: planoMesLiberarLazerSchema },
    async (request, reply) => {
      const pedido = pedidoIdempotenteDaRequisicao(request);
      const { mes, usuarioIds } = planoMesLiberarLazerRequestSchema.parse(request.body);
      const familiaId = request.familiaIdAtiva as string;
      try {
        const resultado = await liberacao.liberar(
          { familiaId, atorId: request.user.sub, mes, usuarioIds },
          pedido && { pedido, responder: respostaDoLiberar },
        );
        if (resultado.tipo === 'executada') {
          fastify.eventBus?.emit('transacao:alterada', { familiaId });
        }
        return responderIdempotente(reply, resultado, respostaDoLiberar);
      } catch (erro) {
        return responderConflitoOuRelancar(erro, request, reply);
      }
    },
  );
}

function rotaDeDesfazer(
  fastify: FastifyInstance,
  liberacao: LiberacaoLazerService,
  preHandler: Guardas,
) {
  fastify.delete(
    '/plano-mes/lazer/:usuarioId',
    { preHandler, schema: planoMesDesfazerLazerSchema },
    async (request, reply) => {
      const { usuarioId } = planoMesUsuarioParamsSchema.parse(request.params);
      const { mes } = planoMesDesfazerLazerQuerySchema.parse(request.query);
      const familiaId = request.familiaIdAtiva as string;
      try {
        await liberacao.desfazer({ familiaId, mes, usuarioId });
        fastify.eventBus?.emit('transacao:alterada', { familiaId });
        return reply.code(204).send(null);
      } catch (erro) {
        return responderConflitoOuRelancar(erro, request, reply);
      }
    },
  );
}

/** Disputa de lock/deadlock vira 409 repetível; qualquer outro erro segue para o handler central. */
function responderConflitoOuRelancar(erro: unknown, request: FastifyRequest, reply: FastifyReply) {
  if (erro instanceof ConflitoDeConcorrenciaError) {
    return responderConflitoDeConcorrencia(erro, request, reply);
  }
  throw erro;
}

export const planoMesRoutes: FastifyPluginAsync = async (fastify) => {
  const { plano, liberacao } =
    env.NODE_ENV === 'test' ? servicosEmMemoria(fastify) : servicosDeProducao();
  const guardas = [fastify.authenticate, fastify.requireFamiliaScope];
  rotaDoResumo(fastify, plano, guardas);
  rotaDoDireito(fastify, liberacao, guardas);
  rotaDeLiberar(fastify, liberacao, guardas);
  rotaDeDesfazer(fastify, liberacao, guardas);
};
