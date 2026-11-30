import { z } from 'zod';

import { valorMonetarioSchema } from './valor-monetario.js';

export const familyRoleSchema = z.enum(['admin', 'membro']);
export type FamilyRole = z.infer<typeof familyRoleSchema>;

export const transactionTypeSchema = z.enum(['receita', 'despesa']);
export type TransactionType = z.infer<typeof transactionTypeSchema>;

export const categoriaTipoSchema = z.enum(['receita', 'despesa']);
export type CategoriaTipo = z.infer<typeof categoriaTipoSchema>;

/** Papel da categoria no plano do mês: `'lazer'` marca a de lazer da família; as demais vêm `null`. */
export const categoriaPapelSchema = z.enum(['lazer']).nullable();
export type CategoriaPapel = z.infer<typeof categoriaPapelSchema>;

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  app: z.literal('api'),
  timestamp: z.string(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const authRegisterRequestSchema = z.object({
  nome: z.string().trim().min(1),
  email: z.string().trim().email(),
  senha: z.string().min(8),
});

export type AuthRegisterRequest = z.infer<typeof authRegisterRequestSchema>;

export const authRegisterResponseSchema = z.object({
  user: z.object({
    id: z.guid(),
    nome: z.string(),
    email: z.string().email(),
    dataCriacao: z.string(),
  }),
});

export type AuthRegisterResponse = z.infer<typeof authRegisterResponseSchema>;

export const authLoginRequestSchema = z.object({
  email: z.string().trim().email(),
  senha: z.string().min(8),
});

export type AuthLoginRequest = z.infer<typeof authLoginRequestSchema>;

/**
 * Cabeçalho obrigatório nos endpoints que autenticam pelo cookie de refresh (#116).
 * É não-simples: um site de terceiros não consegue enviá-lo sem passar por preflight CORS,
 * e o CORS só libera a origem configurada. Complementa o `SameSite=Strict` do cookie.
 */
export const CSRF_HEADER_NAME = 'x-nossagrana-csrf';
export const CSRF_HEADER_VALUE = '1';

/** O refresh token viaja só em cookie HttpOnly: nunca aparece no JSON (#116). */
export const authLoginResponseSchema = z.object({
  accessToken: z.string().min(1),
});

export type AuthLoginResponse = z.infer<typeof authLoginResponseSchema>;

/** Sem campos: o refresh vem do cookie. Corpo opcional, e campos extras são ignorados. */
export const authRefreshRequestSchema = z.object({}).nullish();

export type AuthRefreshRequest = z.infer<typeof authRefreshRequestSchema>;

export const authRefreshResponseSchema = z.object({
  accessToken: z.string().min(1),
});

export type AuthRefreshResponse = z.infer<typeof authRefreshResponseSchema>;

/** Ticket efêmero de uso único para abrir o WebSocket sem JWT na URL (#118). */
export const wsTicketResponseSchema = z.object({
  ticket: z.string().min(32),
  expiraEm: z.string().datetime(),
});

/** Envelope de item de api-design.md: `{ data: T }`. */
export const wsTicketEnvelopeSchema = z.object({ data: wsTicketResponseSchema });

export type WsTicketResponse = z.infer<typeof wsTicketResponseSchema>;

export const authLogoutRequestSchema = z.object({}).nullish();

export type AuthLogoutRequest = z.infer<typeof authLogoutRequestSchema>;

export const authMeResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
  }),
});

export type AuthMeResponse = z.infer<typeof authMeResponseSchema>;

export const familiaCreateRequestSchema = z.object({
  nome: z.string().trim().min(1),
});

export type FamiliaCreateRequest = z.infer<typeof familiaCreateRequestSchema>;

export const familiaCreateResponseSchema = z.object({
  familia: z.object({
    id: z.guid(),
    nome: z.string().min(1),
    dataCriacao: z.string(),
  }),
});

export type FamiliaCreateResponse = z.infer<typeof familiaCreateResponseSchema>;

export const familiaCreateInviteRequestSchema = z.object({});

export type FamiliaCreateInviteRequest = z.infer<typeof familiaCreateInviteRequestSchema>;

export const familiaCreateInviteResponseSchema = z.object({
  convite: z.object({
    id: z.guid(),
    familiaId: z.guid(),
    codigo: z.string().min(1),
    expiraEm: z.string(),
    criadoPor: z.guid(),
    dataCriacao: z.string(),
  }),
});

export type FamiliaCreateInviteResponse = z.infer<typeof familiaCreateInviteResponseSchema>;

export const familiaJoinByInviteParamsSchema = z.object({
  codigo: z.string().trim().min(1),
});

export type FamiliaJoinByInviteParams = z.infer<typeof familiaJoinByInviteParamsSchema>;

export const familiaJoinByInviteRequestSchema = z.object({});

export type FamiliaJoinByInviteRequest = z.infer<typeof familiaJoinByInviteRequestSchema>;

export const familiaJoinByInviteResponseSchema = z.object({
  familia: z.object({
    id: z.guid(),
    nome: z.string().min(1),
    dataCriacao: z.string(),
  }),
});

export type FamiliaJoinByInviteResponse = z.infer<typeof familiaJoinByInviteResponseSchema>;

export const familiaRequestJoinRequestSchema = z.object({
  familiaId: z.guid(),
});

export type FamiliaRequestJoinRequest = z.infer<typeof familiaRequestJoinRequestSchema>;

export const familiaRequestJoinResponseSchema = z.object({
  solicitacao: z.object({
    id: z.guid(),
    familiaId: z.guid(),
    usuarioId: z.guid(),
    status: z.literal('pendente'),
    solicitadoEm: z.string(),
  }),
});

export type FamiliaRequestJoinResponse = z.infer<typeof familiaRequestJoinResponseSchema>;

export const familiaListJoinRequestsResponseSchema = z.object({
  solicitacoes: z.array(
    z.object({
      id: z.guid(),
      familiaId: z.guid(),
      usuarioId: z.guid(),
      status: z.literal('pendente'),
      solicitadoEm: z.string(),
    }),
  ),
});

export type FamiliaListJoinRequestsResponse = z.infer<typeof familiaListJoinRequestsResponseSchema>;

export const familiaReviewJoinRequestParamsSchema = z.object({
  id: z.guid(),
});

export type FamiliaReviewJoinRequestParams = z.infer<typeof familiaReviewJoinRequestParamsSchema>;

export const familiaReviewJoinRequestRequestSchema = z.object({
  acao: z.enum(['aprovar', 'rejeitar']),
});

export type FamiliaReviewJoinRequestRequest = z.infer<typeof familiaReviewJoinRequestRequestSchema>;

export const familiaReviewJoinRequestResponseSchema = z.object({
  solicitacao: z.object({
    id: z.guid(),
    familiaId: z.guid(),
    usuarioId: z.guid(),
    status: z.enum(['aprovada', 'rejeitada']),
    solicitadoEm: z.string(),
    respondidoEm: z.string(),
    respondidoPor: z.guid(),
  }),
});

export type FamiliaReviewJoinRequestResponse = z.infer<
  typeof familiaReviewJoinRequestResponseSchema
>;

export const familiaListMembersParamsSchema = z.object({
  id: z.guid(),
});

export type FamiliaListMembersParams = z.infer<typeof familiaListMembersParamsSchema>;

export const familiaListMembersResponseSchema = z.object({
  membros: z.array(
    z.object({
      usuarioId: z.guid(),
      familiaId: z.guid(),
      nome: z.string(),
      role: z.enum(['admin', 'membro']),
      dataEntrada: z.string(),
    }),
  ),
});

export type FamiliaListMembersResponse = z.infer<typeof familiaListMembersResponseSchema>;

export const familiaRemoveMemberParamsSchema = z.object({
  id: z.guid(),
  usuarioId: z.guid(),
});

export type FamiliaRemoveMemberParams = z.infer<typeof familiaRemoveMemberParamsSchema>;

export const familiaSwitchActiveRequestSchema = z.object({
  familiaId: z.guid(),
});

export type FamiliaSwitchActiveRequest = z.infer<typeof familiaSwitchActiveRequestSchema>;

export const familiaSwitchActiveResponseSchema = z.object({
  familiaIdAtiva: z.guid(),
});

export type FamiliaSwitchActiveResponse = z.infer<typeof familiaSwitchActiveResponseSchema>;

export const familiaDeleteParamsSchema = z.object({
  id: z.guid(),
});

export type FamiliaDeleteParams = z.infer<typeof familiaDeleteParamsSchema>;

export const categoriaListResponseSchema = z.object({
  categorias: z.array(
    z.object({
      id: z.guid(),
      familiaId: z.guid(),
      nome: z.string().min(1),
      tipo: categoriaTipoSchema,
      ativo: z.boolean(),
      papel: categoriaPapelSchema,
      criadoPor: z.guid(),
      criadoEm: z.string(),
    }),
  ),
});

export type CategoriaListResponse = z.infer<typeof categoriaListResponseSchema>;

export const categoriaCreateRequestSchema = z.object({
  nome: z.string().trim().min(1),
  tipo: categoriaTipoSchema,
});

export type CategoriaCreateRequest = z.infer<typeof categoriaCreateRequestSchema>;

export const categoriaCreateResponseSchema = z.object({
  categoria: z.object({
    id: z.guid(),
    familiaId: z.guid(),
    nome: z.string().min(1),
    tipo: categoriaTipoSchema,
    ativo: z.boolean(),
    papel: categoriaPapelSchema,
    criadoPor: z.guid(),
    criadoEm: z.string(),
  }),
});

export type CategoriaCreateResponse = z.infer<typeof categoriaCreateResponseSchema>;

export const categoriaUpdateParamsSchema = z.object({
  id: z.guid(),
});

export type CategoriaUpdateParams = z.infer<typeof categoriaUpdateParamsSchema>;

export const categoriaUpdateRequestSchema = z.object({
  nome: z.string().trim().min(1),
  tipo: categoriaTipoSchema,
});

export type CategoriaUpdateRequest = z.infer<typeof categoriaUpdateRequestSchema>;

export const categoriaUpdateResponseSchema = categoriaCreateResponseSchema;

export type CategoriaUpdateResponse = z.infer<typeof categoriaUpdateResponseSchema>;

export const categoriaDeleteParamsSchema = z.object({
  id: z.guid(),
});

export type CategoriaDeleteParams = z.infer<typeof categoriaDeleteParamsSchema>;

export const categoriaDeleteResponseSchema = z.object({
  categoria: z.object({
    id: z.guid(),
    familiaId: z.guid(),
    nome: z.string().min(1),
    tipo: categoriaTipoSchema,
    ativo: z.boolean(),
    papel: categoriaPapelSchema,
    criadoPor: z.guid(),
    criadoEm: z.string(),
  }),
});

export type CategoriaDeleteResponse = z.infer<typeof categoriaDeleteResponseSchema>;

// ─── Métodos de Pagamento ────────────────────────────────────────────────────

export const metodoPagamentoTipoSchema = z.enum(['credito', 'debito', 'pix', 'dinheiro']);
export type MetodoPagamentoTipo = z.infer<typeof metodoPagamentoTipoSchema>;

const metodoPagamentoSchema = z.object({
  id: z.guid(),
  familiaId: z.guid(),
  nome: z.string().min(1),
  tipo: metodoPagamentoTipoSchema,
  dataFechamento: z.number().int().min(1).max(31).nullable(),
  dataVencimento: z.number().int().min(1).max(31).nullable(),
  usuarioDonoId: z.guid(),
  ativo: z.boolean(),
  criadoEm: z.string(),
});

export const metodoPagamentoListResponseSchema = z.object({
  metodosPagamento: z.array(metodoPagamentoSchema),
});
export type MetodoPagamentoListResponse = z.infer<typeof metodoPagamentoListResponseSchema>;

export const metodoPagamentoCreateRequestSchema = z.object({
  nome: z.string().trim().min(1),
  tipo: metodoPagamentoTipoSchema,
  dataFechamento: z.number().int().min(1).max(31).nullable().optional().default(null),
  dataVencimento: z.number().int().min(1).max(31).nullable().optional().default(null),
});
export type MetodoPagamentoCreateRequest = z.infer<typeof metodoPagamentoCreateRequestSchema>;

export const metodoPagamentoCreateResponseSchema = z.object({
  metodoPagamento: metodoPagamentoSchema,
});
export type MetodoPagamentoCreateResponse = z.infer<typeof metodoPagamentoCreateResponseSchema>;

export const metodoPagamentoParamsSchema = z.object({ id: z.guid() });
export type MetodoPagamentoParams = z.infer<typeof metodoPagamentoParamsSchema>;

export const metodoPagamentoUpdateRequestSchema = z.object({
  nome: z.string().trim().min(1),
  tipo: metodoPagamentoTipoSchema,
  dataFechamento: z.number().int().min(1).max(31).nullable().optional().default(null),
  dataVencimento: z.number().int().min(1).max(31).nullable().optional().default(null),
});
export type MetodoPagamentoUpdateRequest = z.infer<typeof metodoPagamentoUpdateRequestSchema>;

export const metodoPagamentoUpdateResponseSchema = metodoPagamentoCreateResponseSchema;
export type MetodoPagamentoUpdateResponse = z.infer<typeof metodoPagamentoUpdateResponseSchema>;

export const metodoPagamentoDeleteResponseSchema = metodoPagamentoCreateResponseSchema;
export type MetodoPagamentoDeleteResponse = z.infer<typeof metodoPagamentoDeleteResponseSchema>;

// ─── Transações ──────────────────────────────────────────────────────────────

export const transacaoTipoSchema = z.enum(['receita', 'despesa']);
export type TransacaoTipo = z.infer<typeof transacaoTipoSchema>;

export const transacaoFrequenciaSchema = z.enum(['mensal', 'semanal', 'quinzenal']);
export type TransacaoFrequencia = z.infer<typeof transacaoFrequenciaSchema>;

const transacaoSchema = z.object({
  id: z.guid(),
  familiaId: z.guid(),
  tipo: transacaoTipoSchema,
  valor: z.string(),
  categoriaId: z.guid(),
  descricao: z.string().nullable(),
  data: z.string(),
  mesReferencia: z.string(),
  metodoPagamentoId: z.guid().nullable(),
  usuarioRegistrouId: z.guid(),
  recorrente: z.boolean(),
  frequencia: transacaoFrequenciaSchema.nullable(),
  dataFimRecorrencia: z.string().nullable(),
  parcelado: z.boolean(),
  numeroParcelas: z.number().int().nullable(),
  parcelaAtual: z.number().int().nullable(),
  valorTotal: z.string().nullable(),
  valorParcela: z.string().nullable(),
  transacaoPaiId: z.guid().nullable(),
  /** Pessoa de quem é o gasto de lazer; sem ela (e sem `lazerDaFamilia`), vale quem lançou. */
  lazerDeUsuarioId: z.guid().nullable(),
  /** Gasto de lazer da família: não desconta o direito de ninguém. */
  lazerDaFamilia: z.boolean(),
  /** Modelo de lançamento que originou este lançamento (plano do mês). */
  templateId: z.guid().nullable(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});

/** Dono do lazer e "da família" são excludentes. */
const lazerExcludente = {
  message: 'Lazer: informe lazerDeUsuarioId ou lazerDaFamilia, não os dois',
  path: ['lazerDaFamilia'],
};
const lazerExcludentes = (v: { lazerDeUsuarioId?: string | null; lazerDaFamilia?: boolean }) =>
  !(v.lazerDeUsuarioId && v.lazerDaFamilia);

export const transacaoCreateRequestSchema = z
  .object({
    tipo: transacaoTipoSchema,
    valor: valorMonetarioSchema,
    categoriaId: z.guid(),
    descricao: z.string().trim().optional().nullable(),
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve ser YYYY-MM-DD'),
    metodoPagamentoId: z.guid().optional().nullable(),
    parcelado: z.boolean().optional().default(false),
    numeroParcelas: z.number().int().min(2).max(72).optional().nullable(),
    recorrente: z.boolean().optional().default(false),
    frequencia: transacaoFrequenciaSchema.optional().nullable(),
    dataFimRecorrencia: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .nullable(),
    lazerDeUsuarioId: z.guid().optional().nullable(),
    lazerDaFamilia: z.boolean().optional(),
  })
  .refine(lazerExcludentes, lazerExcludente);
export type TransacaoCreateRequest = z.infer<typeof transacaoCreateRequestSchema>;

export const transacaoCreateResponseSchema = z.object({ transacao: transacaoSchema });
export type TransacaoCreateResponse = z.infer<typeof transacaoCreateResponseSchema>;

export const transacaoParamsSchema = z.object({ id: z.guid() });
export type TransacaoParams = z.infer<typeof transacaoParamsSchema>;

export const transacaoListQuerySchema = z.object({
  mesReferencia: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
  tipo: transacaoTipoSchema.optional(),
  categoriaId: z.guid().optional(),
  usuarioRegistrouId: z.guid().optional(),
  metodoPagamentoId: z.guid().optional(),
});
export type TransacaoListQuery = z.infer<typeof transacaoListQuerySchema>;

export const transacaoListResponseSchema = z.object({ transacoes: z.array(transacaoSchema) });
export type TransacaoListResponse = z.infer<typeof transacaoListResponseSchema>;

export const transacaoResponseSchema = z.object({ transacao: transacaoSchema });
export type TransacaoResponse = z.infer<typeof transacaoResponseSchema>;

/** Lazer: campo não enviado mantém o que o lançamento já tem; `null` remove o dono. */
export const transacaoUpdateRequestSchema = z
  .object({
    tipo: transacaoTipoSchema,
    valor: valorMonetarioSchema,
    categoriaId: z.guid(),
    descricao: z.string().trim().optional().nullable(),
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    metodoPagamentoId: z.guid().optional().nullable(),
    lazerDeUsuarioId: z.guid().optional().nullable(),
    lazerDaFamilia: z.boolean().optional(),
  })
  .refine(lazerExcludentes, lazerExcludente);
export type TransacaoUpdateRequest = z.infer<typeof transacaoUpdateRequestSchema>;

export const transacaoAnteciparRequestSchema = z.object({
  novoMesReferencia: z.string().regex(/^\d{4}-\d{2}$/, 'Mês no formato YYYY-MM'),
  dataMinima: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data no formato YYYY-MM-DD'),
});
export type TransacaoAnteciparRequest = z.infer<typeof transacaoAnteciparRequestSchema>;

// ─── Dashboard ────────────────────────────────────────────────────────────────

export const dashboardQuerySchema = z.object({
  mesReferencia: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
});
export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;

export const dashboardMesAnteriorSchema = z.object({
  mesReferencia: z.string(),
  totalReceitas: z.string(),
  totalDespesas: z.string(),
  saldo: z.string(),
  fonteSnapshot: z.boolean(),
});
export type DashboardMesAnterior = z.infer<typeof dashboardMesAnteriorSchema>;

export const dashboardResumoResponseSchema = z.object({
  mesReferencia: z.string(),
  totalReceitas: z.string(),
  totalDespesas: z.string(),
  saldo: z.string(),
  mesAnterior: dashboardMesAnteriorSchema.nullable(),
});
export type DashboardResumoResponse = z.infer<typeof dashboardResumoResponseSchema>;

export const dashboardDistribuicaoCategoriaSchema = z.object({
  categoriaId: z.guid(),
  categoriaNome: z.string(),
  total: z.string(),
  percentual: z.number(),
});
export type DashboardDistribuicaoCategoria = z.infer<typeof dashboardDistribuicaoCategoriaSchema>;

export const dashboardEvolucaoDiariaSchema = z.object({
  dia: z.string(),
  totalDespesas: z.string(),
  totalReceitas: z.string(),
});
export type DashboardEvolucaoDiaria = z.infer<typeof dashboardEvolucaoDiariaSchema>;

export const dashboardGraficosResponseSchema = z.object({
  distribuicaoCategorias: z.array(dashboardDistribuicaoCategoriaSchema),
  evolucaoDiaria: z.array(dashboardEvolucaoDiariaSchema),
});
export type DashboardGraficosResponse = z.infer<typeof dashboardGraficosResponseSchema>;

export const dashboardOrcamentoItemSchema = z.object({
  categoriaId: z.guid(),
  categoriaNome: z.string(),
  valorLimite: z.string(),
  totalGasto: z.string(),
  percentual: z.number(),
  status: z.enum(['ok', 'warning', 'exceeded']),
});
export type DashboardOrcamentoItem = z.infer<typeof dashboardOrcamentoItemSchema>;

export const dashboardOrcamentoResponseSchema = z.array(dashboardOrcamentoItemSchema);
export type DashboardOrcamentoResponse = z.infer<typeof dashboardOrcamentoResponseSchema>;

// ─── Orçamento ────────────────────────────────────────────────────────────────

export const orcamentoQuerySchema = z.object({
  mesReferencia: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
});
export type OrcamentoQuery = z.infer<typeof orcamentoQuerySchema>;

export const orcamentoCategoriaParamsSchema = z.object({
  categoriaId: z.guid(),
});
export type OrcamentoCategoriaParams = z.infer<typeof orcamentoCategoriaParamsSchema>;

export const orcamentoSetRequestSchema = z.object({
  valorLimite: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Valor inválido'),
  vigenciaInicio: z.string().regex(/^\d{4}-\d{2}$/, 'Mês no formato YYYY-MM'),
});
export type OrcamentoSetRequest = z.infer<typeof orcamentoSetRequestSchema>;

export const orcamentoItemSchema = z.object({
  id: z.guid(),
  categoriaId: z.guid(),
  categoriaNome: z.string(),
  valorLimite: z.string(),
  vigenciaInicio: z.string(),
  vigenciaFim: z.string().nullable(),
  totalGasto: z.string(),
  percentual: z.number(),
  status: z.enum(['ok', 'warning', 'exceeded']),
});
export type OrcamentoItem = z.infer<typeof orcamentoItemSchema>;

export const orcamentoListResponseSchema = z.object({
  orcamentos: z.array(orcamentoItemSchema),
});
export type OrcamentoListResponse = z.infer<typeof orcamentoListResponseSchema>;

export const orcamentoHistoricoItemSchema = z.object({
  id: z.guid(),
  categoriaId: z.guid(),
  valorLimite: z.string(),
  vigenciaInicio: z.string(),
  vigenciaFim: z.string().nullable(),
  criadoEm: z.string(),
});
export type OrcamentoHistoricoItem = z.infer<typeof orcamentoHistoricoItemSchema>;

export const orcamentoHistoricoResponseSchema = z.object({
  historico: z.array(orcamentoHistoricoItemSchema),
});
export type OrcamentoHistoricoResponse = z.infer<typeof orcamentoHistoricoResponseSchema>;

export const orcamentoSetResponseSchema = z.object({
  orcamento: orcamentoHistoricoItemSchema,
});
export type OrcamentoSetResponse = z.infer<typeof orcamentoSetResponseSchema>;

// ─── Relatórios ───────────────────────────────────────────────────────────────

export const relatorioQuerySchema = z.object({
  mesReferencia: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
});
export type RelatorioQuery = z.infer<typeof relatorioQuerySchema>;

export const relatorioTendenciasQuerySchema = z.object({
  meses: z.coerce.number().int().min(1).max(24).optional().default(6),
});
export type RelatorioTendenciasQuery = z.infer<typeof relatorioTendenciasQuerySchema>;

export const relatorioDistribuicaoItemSchema = z.object({
  categoriaId: z.guid(),
  categoriaNome: z.string(),
  total: z.string(),
  percentual: z.number(),
});
export type RelatorioDistribuicaoItem = z.infer<typeof relatorioDistribuicaoItemSchema>;

export const relatorioDistribuicaoResponseSchema = z.object({
  mesReferencia: z.string(),
  distribuicao: z.array(relatorioDistribuicaoItemSchema),
});
export type RelatorioDistribuicaoResponse = z.infer<typeof relatorioDistribuicaoResponseSchema>;

export const relatorioPorUsuarioItemSchema = z.object({
  usuarioId: z.guid(),
  usuarioNome: z.string(),
  total: z.string(),
  percentual: z.number(),
});
export type RelatorioPorUsuarioItem = z.infer<typeof relatorioPorUsuarioItemSchema>;

export const relatorioPorUsuarioResponseSchema = z.object({
  mesReferencia: z.string(),
  porUsuario: z.array(relatorioPorUsuarioItemSchema),
});
export type RelatorioPorUsuarioResponse = z.infer<typeof relatorioPorUsuarioResponseSchema>;

export const relatorioTendenciaMesSchema = z.object({
  mesReferencia: z.string(),
  totalReceitas: z.string(),
  totalDespesas: z.string(),
  saldo: z.string(),
});
export type RelatorioTendenciaMes = z.infer<typeof relatorioTendenciaMesSchema>;

export const relatorioTendenciasResponseSchema = z.object({
  meses: z.array(relatorioTendenciaMesSchema),
});
export type RelatorioTendenciasResponse = z.infer<typeof relatorioTendenciasResponseSchema>;

// ─── Fatura ───────────────────────────────────────────────────────────────────

export const faturaParamsSchema = z.object({
  metodoPagamentoId: z.guid(),
  mesReferencia: z.string().regex(/^\d{4}-\d{2}$/, 'Mês no formato YYYY-MM'),
});
export type FaturaParams = z.infer<typeof faturaParamsSchema>;

export const faturaItemSchema = z.object({
  id: z.guid(),
  descricao: z.string().nullable(),
  valor: z.string(),
  data: z.string(),
  categoriaId: z.guid(),
  categoriaNome: z.string(),
  usuarioNome: z.string(),
  parcelaAtual: z.number().int().nullable(),
  numeroParcelas: z.number().int().nullable(),
});
export type FaturaItem = z.infer<typeof faturaItemSchema>;

export const faturaResponseSchema = z.object({
  metodoPagamentoId: z.guid(),
  mesReferencia: z.string(),
  total: z.string(),
  transacoes: z.array(faturaItemSchema),
});
export type FaturaResponse = z.infer<typeof faturaResponseSchema>;

// ─── Histórico / Snapshot ─────────────────────────────────────────────────────

export const historicoMesItemSchema = z.object({
  mesReferencia: z.string(),
  totalReceitas: z.string(),
  totalDespesas: z.string(),
  saldo: z.string(),
  temSnapshot: z.boolean(),
  divergente: z.boolean(),
  geradoEm: z.string().nullable(),
});
export type HistoricoMesItem = z.infer<typeof historicoMesItemSchema>;

export const historicoListResponseSchema = z.object({
  meses: z.array(historicoMesItemSchema),
});
export type HistoricoListResponse = z.infer<typeof historicoListResponseSchema>;

export const historicoMesParamsSchema = z.object({
  mesReferencia: z.string().regex(/^\d{4}-\d{2}$/, 'Mês no formato YYYY-MM'),
});
export type HistoricoMesParams = z.infer<typeof historicoMesParamsSchema>;

export const snapshotDadosCategoriaSchema = z.object({
  categoriaId: z.guid(),
  categoriaNome: z.string(),
  total: z.string(),
});
export type SnapshotDadosCategoria = z.infer<typeof snapshotDadosCategoriaSchema>;

export const snapshotDadosUsuarioSchema = z.object({
  usuarioId: z.guid(),
  usuarioNome: z.string(),
  total: z.string(),
});
export type SnapshotDadosUsuario = z.infer<typeof snapshotDadosUsuarioSchema>;

export const historicoSnapshotSchema = z.object({
  totalReceitas: z.string(),
  totalDespesas: z.string(),
  saldo: z.string(),
  geradoEm: z.string(),
  divergente: z.boolean(),
  dadosCategorias: z.array(snapshotDadosCategoriaSchema),
  dadosUsuarios: z.array(snapshotDadosUsuarioSchema),
});
export type HistoricoSnapshot = z.infer<typeof historicoSnapshotSchema>;

export const historicoDetalheResponseSchema = z.object({
  mesReferencia: z.string(),
  atual: z.object({
    totalReceitas: z.string(),
    totalDespesas: z.string(),
    saldo: z.string(),
  }),
  snapshot: historicoSnapshotSchema.nullable(),
});
export type HistoricoDetalheResponse = z.infer<typeof historicoDetalheResponseSchema>;

export const snapshotManualResponseSchema = z.object({
  mesReferencia: z.string(),
  totalReceitas: z.string(),
  totalDespesas: z.string(),
  saldo: z.string(),
  geradoEm: z.string(),
});
export type SnapshotManualResponse = z.infer<typeof snapshotManualResponseSchema>;

// ─── Familia Minhas ──────────────────────────────────────────────────────────

export const familiaMinhasItemSchema = z.object({
  id: z.guid(),
  nome: z.string(),
  role: z.enum(['admin', 'membro']),
  dataEntrada: z.string(),
});
export type FamiliaMinhasItem = z.infer<typeof familiaMinhasItemSchema>;

export const familiaMinhasResponseSchema = z.object({
  familias: z.array(familiaMinhasItemSchema),
});
export type FamiliaMinhasResponse = z.infer<typeof familiaMinhasResponseSchema>;

// ─── Familia Buscar ───────────────────────────────────────────────────────────

export const familiaBuscarQuerySchema = z.object({
  nome: z.string().trim().min(1),
});
export type FamiliaBuscarQuery = z.infer<typeof familiaBuscarQuerySchema>;

export const familiaBuscarResponseSchema = z.object({
  familias: z.array(
    z.object({
      id: z.guid(),
      nome: z.string(),
    }),
  ),
});
export type FamiliaBuscarResponse = z.infer<typeof familiaBuscarResponseSchema>;

// ─── Cofrinhos ───────────────────────────────────────────────────────────────

export const cofrinhoStatusSchema = z.enum(['ativo', 'encerrado']);
export type CofrinhoStatus = z.infer<typeof cofrinhoStatusSchema>;

export const movimentacaoCofrinhoTipoSchema = z.enum(['aporte', 'retirada']);
export type MovimentacaoCofrinhoTipo = z.infer<typeof movimentacaoCofrinhoTipoSchema>;

const cofrinhoSchema = z.object({
  id: z.guid(),
  familiaId: z.guid(),
  nome: z.string().min(1),
  emoji: z.string().nullable(),
  descricao: z.string().nullable(),
  metaValor: z.string().nullable(),
  saldoAtual: z.string(),
  status: cofrinhoStatusSchema,
  criadoPor: z.guid(),
  criadoEm: z.string(),
  encerradoEm: z.string().nullable(),
});

export const cofrinhoCreateRequestSchema = z.object({
  nome: z.string().trim().min(1).max(100),
  emoji: z.string().max(10).optional().nullable(),
  descricao: z.string().trim().optional().nullable(),
  metaValor: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Valor inválido')
    .optional()
    .nullable(),
});
export type CofrinhoCreateRequest = z.infer<typeof cofrinhoCreateRequestSchema>;

export const cofrinhoCreateResponseSchema = z.object({ cofrinho: cofrinhoSchema });
export type CofrinhoCreateResponse = z.infer<typeof cofrinhoCreateResponseSchema>;

export const cofrinhoUpdateRequestSchema = z.object({
  nome: z.string().trim().min(1).max(100).optional(),
  emoji: z.string().max(10).optional().nullable(),
  descricao: z.string().trim().optional().nullable(),
  metaValor: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Valor inválido')
    .optional()
    .nullable(),
});
export type CofrinhoUpdateRequest = z.infer<typeof cofrinhoUpdateRequestSchema>;

export const cofrinhoParamsSchema = z.object({ id: z.guid() });
export type CofrinhoParams = z.infer<typeof cofrinhoParamsSchema>;

export const cofrinhoListQuerySchema = z.object({
  status: cofrinhoStatusSchema.optional().default('ativo'),
});
export type CofrinhoListQuery = z.infer<typeof cofrinhoListQuerySchema>;

export const cofrinhoListResponseSchema = z.object({
  cofrinhos: z.array(cofrinhoSchema),
});
export type CofrinhoListResponse = z.infer<typeof cofrinhoListResponseSchema>;

const movimentacaoCofrinhoSchema = z.object({
  id: z.guid(),
  cofrinhoId: z.guid(),
  tipo: movimentacaoCofrinhoTipoSchema,
  valor: z.string(),
  descricao: z.string().nullable(),
  transacaoId: z.guid().nullable(),
  registradoPor: z.guid(),
  registradoEm: z.string(),
  mesReferencia: z.string(),
});

export const cofrinhoDetalheResponseSchema = z.object({
  cofrinho: cofrinhoSchema,
  movimentacoes: z.array(movimentacaoCofrinhoSchema),
  aporteRecorrenteAtivo: z
    .object({
      transacaoPaiId: z.guid(),
      valor: z.string(),
      frequencia: transacaoFrequenciaSchema,
      dataFimRecorrencia: z.string().nullable(),
    })
    .nullable(),
});
export type CofrinhoDetalheResponse = z.infer<typeof cofrinhoDetalheResponseSchema>;

/**
 * Valor de aporte/retirada de cofrinho: cabe em `numeric(12,2)` (até 10
 * dígitos inteiros; mais que isso estouraria no banco com 22003/500) e é
 * estritamente positivo (movimentação de 0 não altera saldo e poluiria o
 * ledger). Issue #59.
 */
const valorMovimentacaoCofrinhoSchema = z
  .string()
  .regex(
    /^\d{1,10}(\.\d{1,2})?$/,
    'Valor inválido: esperado decimal com até 10 dígitos inteiros e 2 casas',
  )
  .refine((valor) => Number(valor) > 0, 'Valor inválido: esperado maior que zero');

export const cofrinhoAporteRequestSchema = z.object({
  valor: valorMovimentacaoCofrinhoSchema,
  descricao: z.string().trim().optional().nullable(),
  recorrente: z.boolean().optional().default(false),
  frequencia: transacaoFrequenciaSchema.optional().nullable(),
  dataFimRecorrencia: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
});
export type CofrinhoAporteRequest = z.infer<typeof cofrinhoAporteRequestSchema>;

export const cofrinhoAporteResponseSchema = z.object({
  movimentacao: movimentacaoCofrinhoSchema,
  cofrinho: cofrinhoSchema,
});
export type CofrinhoAporteResponse = z.infer<typeof cofrinhoAporteResponseSchema>;

export const cofrinhoRetiradaRequestSchema = z.object({
  valor: valorMovimentacaoCofrinhoSchema,
  descricao: z.string().trim().optional().nullable(),
  voltarAoSaldo: z.boolean(),
});
export type CofrinhoRetiradaRequest = z.infer<typeof cofrinhoRetiradaRequestSchema>;

export const cofrinhoRetiradaResponseSchema = cofrinhoAporteResponseSchema;
export type CofrinhoRetiradaResponse = z.infer<typeof cofrinhoRetiradaResponseSchema>;

export const cofrinhoEncerrarRequestSchema = z.object({
  voltarAoSaldo: z.boolean().optional().default(false),
});
export type CofrinhoEncerrarRequest = z.infer<typeof cofrinhoEncerrarRequestSchema>;

export const cofrinhoEncerrarResponseSchema = z.object({ cofrinho: cofrinhoSchema });
export type CofrinhoEncerrarResponse = z.infer<typeof cofrinhoEncerrarResponseSchema>;

export const cofrinhoResumoSchema = z.object({
  id: z.guid(),
  nome: z.string(),
  emoji: z.string().nullable(),
  saldoAtual: z.string(),
  metaValor: z.string().nullable(),
  percentualMeta: z.number().nullable(),
});
export type CofrinhoResumo = z.infer<typeof cofrinhoResumoSchema>;

export const dashboardCofrinhoResponseSchema = z.object({
  cofrinhos: z.array(cofrinhoResumoSchema),
});
export type DashboardCofrinhoResponse = z.infer<typeof dashboardCofrinhoResponseSchema>;

export * from './template-transacao.js';
export * from './plano-mes.js';
export * from './mes-referencia.js';
