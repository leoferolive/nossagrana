import { planoMesQuerySchema } from '@nossagrana/types';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';

import { env } from '../../config/env.js';
import { repositoriosInMemoryDe } from '../../shared/repositorios-in-memory.js';
import { DrizzlePlanoMesRepository } from './plano-mes.repository.js';
import { planoMesResumoSchema } from './plano-mes.schema.js';
import { PlanoMesService } from './plano-mes.service.js';

const defaultService = (fastify: FastifyInstance): PlanoMesService => {
  if (env.NODE_ENV === 'test') {
    return new PlanoMesService(repositoriosInMemoryDe(fastify).planoMes);
  }
  return new PlanoMesService(new DrizzlePlanoMesRepository());
};

export const planoMesRoutes: FastifyPluginAsync = async (fastify) => {
  const service = defaultService(fastify);

  fastify.get(
    '/plano-mes',
    {
      preHandler: [fastify.authenticate, fastify.requireFamiliaScope],
      schema: planoMesResumoSchema,
    },
    async (request, reply) => {
      const { mes } = planoMesQuerySchema.parse(request.query);
      const data = await service.resumo({ familiaId: request.familiaIdAtiva as string, mes });
      return reply.code(200).send({ data });
    },
  );
};
