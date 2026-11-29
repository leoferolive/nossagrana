import { z } from 'zod';

/**
 * Decimal não negativo com até 10 dígitos inteiros e 2 casas. É a faixa que o
 * conversor de centavos (`paraCentavos`) da API suporta; valores maiores
 * chegariam ao plano do mês e derrubariam a conta com 500.
 */
const VALOR_MONETARIO = /^\d{1,10}(\.\d{1,2})?$/;

/** @example valorMonetarioSchema.parse('1234.50') */
export const valorMonetarioSchema = z.string().superRefine((valor, ctx) => {
  if (VALOR_MONETARIO.test(valor)) return;
  ctx.addIssue({
    code: 'custom',
    message: `Valor inválido: recebido "${valor}", esperado decimal não negativo com até 10 dígitos inteiros e 2 casas, ex.: 1234.50`,
  });
});
