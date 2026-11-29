import { planoMesQuerySchema, planoMesResponseSchema } from '@nossagrana/types';
import { z } from 'zod';

import { familiaScope403Schema } from '../../shared/familia-access/familia-access.schema.js';

export const planoMesResumoSchema = {
  querystring: planoMesQuerySchema,
  response: {
    200: planoMesResponseSchema,
    401: z.object({ message: z.literal('Nao autenticado') }),
    403: familiaScope403Schema,
  },
};
