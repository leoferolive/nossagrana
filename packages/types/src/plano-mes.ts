import { z } from 'zod';

/** Mês no formato AAAA-MM. */
const mesSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Mês no formato AAAA-MM');

/** Valor monetário como decimal em string ("1234.50"), como no resto da API. */
const valorSchema = z.string();

export const planoMesQuerySchema = z.object({ mes: mesSchema });
export type PlanoMesQuery = z.infer<typeof planoMesQuerySchema>;

/** Uma conta do plano (modelo de lançamento) e se já foi lançada no mês. */
export const planoMesItemSchema = z.object({
  templateId: z.guid(),
  nome: z.string(),
  valorPadrao: valorSchema.nullable(),
  lancado: z.boolean(),
  valorLancado: valorSchema.nullable(),
});
export type PlanoMesItem = z.infer<typeof planoMesItemSchema>;

/** Passo 1, 2 ou 3: itens, quantos já foram lançados e o subtotal (lançado, ou o padrão do que falta). */
export const planoMesPassoSchema = z.object({
  itens: z.array(planoMesItemSchema),
  quantidade: z.number().int(),
  lancados: z.number().int(),
  subtotal: valorSchema,
});
export type PlanoMesPasso = z.infer<typeof planoMesPassoSchema>;

export const planoMesCompraSchema = z.object({
  transacaoId: z.guid(),
  descricao: z.string().nullable(),
  data: z.string(),
  valor: valorSchema,
  cartaoId: z.guid(),
  cartaoNome: z.string(),
  /** Cartão sem dia de fechamento ou de vencimento: a compra vale no próprio mês de referência. */
  cartaoSemDias: z.boolean(),
});
export type PlanoMesCompra = z.infer<typeof planoMesCompraSchema>;

/** Lazer confirmado do mês, com os valores de quando foi liberado. */
export const planoMesLiberacaoSchema = z.object({
  id: z.guid(),
  direito: valorSchema,
  desconto: valorSchema,
  valor: valorSchema,
  transacaoId: z.guid().nullable(),
  liberadoEm: z.string(),
});
export type PlanoMesLiberacao = z.infer<typeof planoMesLiberacaoSchema>;

export const planoMesPessoaLazerSchema = z.object({
  usuarioId: z.guid(),
  nome: z.string(),
  direito: valorSchema,
  desconto: valorSchema,
  compras: z.array(planoMesCompraSchema),
  disponivel: valorSchema,
  /** Quanto o desconto passou do direito (0 quando não passou). */
  excedente: valorSchema,
  liberacao: planoMesLiberacaoSchema.nullable(),
});
export type PlanoMesPessoaLazer = z.infer<typeof planoMesPessoaLazerSchema>;

export const planoMesSchema = z.object({
  mes: mesSchema,
  passos: z.object({
    receitas: planoMesPassoSchema,
    contasFixas: planoMesPassoSchema,
    cofrinhos: planoMesPassoSchema,
  }),
  lazer: z.object({
    /** `false`: a família não tem categoria de lazer; o passo 4 vem sem descontos e liberar responde 409. */
    categoriaLazerConfigurada: z.boolean(),
    /** Mês em que vencem as faturas cujas compras de lazer são descontadas (o próprio mês do plano). */
    mesVencimento: mesSchema,
    cartoesSemDias: z.array(z.object({ id: z.guid(), nome: z.string() })),
    pessoas: z.array(planoMesPessoaLazerSchema),
  }),
  sobra: valorSchema,
});
export type PlanoMes = z.infer<typeof planoMesSchema>;

export const planoMesResponseSchema = z.object({ data: planoMesSchema });
export type PlanoMesResponse = z.infer<typeof planoMesResponseSchema>;
