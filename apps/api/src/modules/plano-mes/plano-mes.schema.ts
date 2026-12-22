import {
  planoMesDesfazerLazerQuerySchema,
  planoMesDireitoLazerRequestSchema,
  planoMesDireitoLazerResponseSchema,
  planoMesLiberarLazerRequestSchema,
  planoMesLiberarLazerResponseSchema,
  planoMesQuerySchema,
  planoMesResponseSchema,
  planoMesUsuarioParamsSchema,
} from '@nossagrana/types';
import { z } from 'zod';

import { familiaScope403Schema } from '../../shared/familia-access/familia-access.schema.js';
import {
  chaveIdempotenciaInvalidaResponseSchema,
  idempotenciaConflitoResponseSchema,
  idempotencyKeyHeadersSchema,
} from '../../shared/idempotencia/idempotencia.http.js';
import { referenciaInvalidaResponseSchema } from '../../shared/referencia-ownership/referencia-ownership.http.js';

const naoAutenticado = z.object({ message: z.literal('Nao autenticado') });
const envelope = <C extends string>(code: C) =>
  z.object({ error: z.object({ message: z.string(), code: z.literal(code) }) });

/** Disputa de lock/deadlock (#59): a operação foi desfeita e o cliente pode repetir. */
const conflitoDeConcorrencia = z.object({ message: z.string() });

export const planoMesResumoSchema = {
  querystring: planoMesQuerySchema,
  response: { 200: planoMesResponseSchema, 401: naoAutenticado, 403: familiaScope403Schema },
};

export const planoMesDireitoLazerSchema = {
  params: planoMesUsuarioParamsSchema,
  body: planoMesDireitoLazerRequestSchema,
  response: {
    200: planoMesDireitoLazerResponseSchema,
    401: naoAutenticado,
    403: z.union([familiaScope403Schema, envelope('APENAS_ADMIN')]),
    422: referenciaInvalidaResponseSchema,
  },
};

export const planoMesLiberarLazerSchema = {
  headers: idempotencyKeyHeadersSchema,
  body: planoMesLiberarLazerRequestSchema,
  response: {
    200: planoMesLiberarLazerResponseSchema,
    400: z.union([chaveIdempotenciaInvalidaResponseSchema, z.object({ message: z.string() })]),
    401: naoAutenticado,
    403: familiaScope403Schema,
    409: z.union([
      envelope('MES_FECHADO_PARA_LAZER'),
      envelope('CATEGORIA_LAZER_AUSENTE'),
      envelope('LIBERACAO_DUPLICADA'),
      conflitoDeConcorrencia,
    ]),
    422: z.union([referenciaInvalidaResponseSchema, idempotenciaConflitoResponseSchema]),
  },
};

export const planoMesDesfazerLazerSchema = {
  params: planoMesUsuarioParamsSchema,
  querystring: planoMesDesfazerLazerQuerySchema,
  response: {
    204: z.null(),
    401: naoAutenticado,
    403: familiaScope403Schema,
    404: envelope('LIBERACAO_NAO_ENCONTRADA'),
    409: z.union([envelope('MES_FECHADO_PARA_LAZER'), conflitoDeConcorrencia]),
  },
};
