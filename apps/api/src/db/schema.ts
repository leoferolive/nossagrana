import { eq, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// Bootstrap table to enable real Drizzle migrations from now on.
export const schemaVersion = pgTable('schema_version', {
  id: uuid('id').defaultRandom().primaryKey(),
  label: text('label').notNull().default('bootstrap'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  nome: text('nome').notNull(),
  email: text('email').notNull().unique(),
  senhaHash: text('senha_hash').notNull(),
  dataCriacao: timestamp('data_criacao', { withTimezone: true }).defaultNow().notNull(),
});

export const familias = pgTable('familias', {
  id: uuid('id').defaultRandom().primaryKey(),
  nome: text('nome').notNull(),
  dataCriacao: timestamp('data_criacao', { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
});

export const usuarioFamiliaRole = pgEnum('usuario_familia_role', ['admin', 'membro']);

export const usuarioFamilia = pgTable(
  'usuario_familia',
  {
    usuarioId: uuid('usuario_id')
      .notNull()
      .references(() => users.id),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    role: usuarioFamiliaRole('role').notNull().default('membro'),
    dataEntrada: timestamp('data_entrada', { withTimezone: true }).defaultNow().notNull(),
    // Direito de lazer mensal da pessoa nesta família (plano do mês, Entrega 4).
    direitoLazer: numeric('direito_lazer', { precision: 14, scale: 2 }).notNull().default('0'),
  },
  (table) => [
    primaryKey({
      columns: [table.usuarioId, table.familiaId],
    }),
    check('usuario_familia_direito_lazer_nao_negativo', sql`${table.direitoLazer} >= 0`),
  ],
);

export const convites = pgTable('convites', {
  id: uuid('id').defaultRandom().primaryKey(),
  familiaId: uuid('familia_id')
    .notNull()
    .references(() => familias.id),
  codigo: text('codigo').notNull().unique(),
  criadoPor: uuid('criado_por')
    .notNull()
    .references(() => users.id),
  expiraEm: timestamp('expira_em', { withTimezone: true }).notNull(),
  usadoPor: uuid('usado_por').references(() => users.id),
  usadoEm: timestamp('usado_em', { withTimezone: true }),
  dataCriacao: timestamp('data_criacao', { withTimezone: true }).defaultNow().notNull(),
});

export const solicitacaoEntradaStatus = pgEnum('solicitacao_entrada_status', [
  'pendente',
  'aprovada',
  'rejeitada',
]);

export const solicitacoesEntrada = pgTable('solicitacoes_entrada', {
  id: uuid('id').defaultRandom().primaryKey(),
  familiaId: uuid('familia_id')
    .notNull()
    .references(() => familias.id),
  usuarioId: uuid('usuario_id')
    .notNull()
    .references(() => users.id),
  status: solicitacaoEntradaStatus('status').notNull().default('pendente'),
  solicitadoEm: timestamp('solicitado_em', { withTimezone: true }).defaultNow().notNull(),
  respondidoEm: timestamp('respondido_em', { withTimezone: true }),
  respondidoPor: uuid('respondido_por').references(() => users.id),
});

export const categoriaTipo = pgEnum('categoria_tipo', ['receita', 'despesa']);

// Unique (id, familia_id): alvo das FKs compostas que impedem referência de
// outra família direto no banco (issue #58, docs/security/OWNERSHIP-REFERENCIAS.md).
export const categorias = pgTable(
  'categorias',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    nome: text('nome').notNull(),
    tipo: categoriaTipo('tipo').notNull(),
    ativo: boolean('ativo').notNull().default(true),
    sistema: boolean('sistema').notNull().default(false),
    // Papel da categoria no plano do mês: marca a categoria de lazer pelo papel,
    // não pelo nome (renomear não a perde). No máximo uma por família.
    papel: text('papel'),
    criadoPor: uuid('criado_por')
      .notNull()
      .references(() => users.id),
    criadoEm: timestamp('criado_em', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('categorias_id_familia_id_unique').on(table.id, table.familiaId),
    check('categorias_papel_valido', sql`${table.papel} IN ('lazer')`),
    uniqueIndex('categorias_papel_lazer_uq')
      .on(table.familiaId)
      .where(sql`${table.papel} = 'lazer'`),
  ],
);

export const metodoPagamentoTipo = pgEnum('metodo_pagamento_tipo', [
  'credito',
  'debito',
  'pix',
  'dinheiro',
]);

export const metodosPagamento = pgTable(
  'metodos_pagamento',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    nome: text('nome').notNull(),
    tipo: metodoPagamentoTipo('tipo').notNull(),
    dataFechamento: integer('data_fechamento'),
    dataVencimento: integer('data_vencimento'),
    usuarioDonoId: uuid('usuario_dono_id')
      .notNull()
      .references(() => users.id),
    ativo: boolean('ativo').notNull().default(true),
    criadoEm: timestamp('criado_em', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique('metodos_pagamento_id_familia_id_unique').on(table.id, table.familiaId)],
);

export const transacaoTipo = pgEnum('transacao_tipo', ['receita', 'despesa']);
export const transacaoFrequencia = pgEnum('transacao_frequencia', [
  'mensal',
  'semanal',
  'quinzenal',
]);

export const transacoes = pgTable(
  'transacoes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    tipo: transacaoTipo('tipo').notNull(),
    valor: numeric('valor', { precision: 14, scale: 2 }).notNull(),
    categoriaId: uuid('categoria_id').notNull(),
    descricao: text('descricao'),
    data: date('data').notNull(),
    mesReferencia: text('mes_referencia').notNull(),
    metodoPagamentoId: uuid('metodo_pagamento_id'),
    usuarioRegistrouId: uuid('usuario_registrou_id')
      .notNull()
      .references(() => users.id),
    recorrente: boolean('recorrente').notNull().default(false),
    frequencia: transacaoFrequencia('frequencia'),
    dataFimRecorrencia: date('data_fim_recorrencia'),
    parcelado: boolean('parcelado').notNull().default(false),
    numeroParcelas: integer('numero_parcelas'),
    parcelaAtual: integer('parcela_atual'),
    valorTotal: numeric('valor_total', { precision: 14, scale: 2 }),
    valorParcela: numeric('valor_parcela', { precision: 14, scale: 2 }),
    transacaoPaiId: uuid('transacao_pai_id'),
    cofrinhoId: uuid('cofrinho_id'),
    // De quem é um gasto de lazer: uma pessoa da família, ou "da família" (não
    // desconta de ninguém). Sem nenhum dos dois, vale quem lançou.
    // Referência simples a users (não a usuario_familia): quem sai da família não
    // pode apagar nem reatribuir o gasto dele; ser membro é validado na escrita.
    lazerDeUsuarioId: uuid('lazer_de_usuario_id').references(() => users.id),
    lazerDaFamilia: boolean('lazer_da_familia').notNull().default(false),
    // Modelo de lançamento que originou este lançamento (plano do mês).
    templateId: uuid('template_id'),
    criadoEm: timestamp('criado_em', { withTimezone: true }).defaultNow().notNull(),
    atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('transacoes_familia_id_idx').on(table.familiaId),
    index('transacoes_template_id_idx').on(table.templateId),
    check(
      'transacoes_lazer_dono_exclusivo',
      sql`NOT (${table.lazerDaFamilia} AND ${table.lazerDeUsuarioId} IS NOT NULL)`,
    ),
    index('transacoes_mes_referencia_idx').on(table.mesReferencia),
    index('transacoes_usuario_registrou_id_idx').on(table.usuarioRegistrouId),
    index('transacoes_categoria_id_idx').on(table.categoriaId),
    index('transacoes_metodo_pagamento_id_idx').on(table.metodoPagamentoId),
    index('transacoes_transacao_pai_id_idx').on(table.transacaoPaiId),
    unique('transacoes_id_familia_id_unique').on(table.id, table.familiaId),
    // FKs compostas (issue #58): a referência precisa ser da mesma família.
    // MATCH SIMPLE: coluna de referência NULL não é checada.
    foreignKey({
      name: 'transacoes_categoria_familia_fk',
      columns: [table.categoriaId, table.familiaId],
      foreignColumns: [categorias.id, categorias.familiaId],
    }),
    foreignKey({
      name: 'transacoes_metodo_pagamento_familia_fk',
      columns: [table.metodoPagamentoId, table.familiaId],
      foreignColumns: [metodosPagamento.id, metodosPagamento.familiaId],
    }),
    foreignKey({
      name: 'transacoes_cofrinho_familia_fk',
      columns: [table.cofrinhoId, table.familiaId],
      foreignColumns: [cofrinhos.id, cofrinhos.familiaId],
    }),
    // Excluir a transação pai só desvincula as filhas. Na migration 0009 o
    // SET NULL é restrito a transacao_pai_id (familia_id é NOT NULL); o
    // Drizzle não expressa a lista de colunas, por isso o SQL foi ajustado.
    foreignKey({
      name: 'transacoes_transacao_pai_familia_fk',
      columns: [table.transacaoPaiId, table.familiaId],
      foreignColumns: [table.id, table.familiaId],
    }).onDelete('set null'),
    // Na migration o SET NULL é restrito a template_id (familia_id é NOT NULL);
    // o Drizzle não expressa a lista de colunas.
    foreignKey({
      name: 'transacoes_template_familia_fk',
      columns: [table.templateId, table.familiaId],
      foreignColumns: [templatesTransacao.id, templatesTransacao.familiaId],
    }).onDelete('set null'),
  ],
);

export const orcamentoCategoria = pgTable(
  'orcamento_categoria',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    categoriaId: uuid('categoria_id').notNull(),
    valorLimite: numeric('valor_limite', { precision: 14, scale: 2 }).notNull(),
    vigenciaInicio: text('vigencia_inicio').notNull(),
    vigenciaFim: text('vigencia_fim'),
    criadoPor: uuid('criado_por')
      .notNull()
      .references(() => users.id),
    criadoEm: timestamp('criado_em', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('orcamento_categoria_familia_categoria_idx').on(table.familiaId, table.categoriaId),
    // Um limite por família, categoria e vigência (migration 0015): editar no mesmo mês
    // atualiza a linha; a violação deste índice vira erro tratável no repositório.
    uniqueIndex('orcamento_categoria_vigencia_uq').on(
      table.familiaId,
      table.categoriaId,
      table.vigenciaInicio,
    ),
    foreignKey({
      name: 'orcamento_categoria_categoria_familia_fk',
      columns: [table.categoriaId, table.familiaId],
      foreignColumns: [categorias.id, categorias.familiaId],
    }),
  ],
);

// Auditoria da deduplicação da migration 0015: limites duplicados na mesma vigência
// são movidos para cá (nunca apagados). Sem FK/índices: é arquivo morto de consulta manual.
export const orcamentoCategoriaDuplicados = pgTable('orcamento_categoria_duplicados', {
  id: uuid('id').primaryKey(),
  familiaId: uuid('familia_id').notNull(),
  categoriaId: uuid('categoria_id').notNull(),
  valorLimite: numeric('valor_limite', { precision: 14, scale: 2 }).notNull(),
  vigenciaInicio: text('vigencia_inicio').notNull(),
  vigenciaFim: text('vigencia_fim'),
  criadoPor: uuid('criado_por').notNull(),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull(),
  movidoEm: timestamp('movido_em', { withTimezone: true }).defaultNow().notNull(),
});

export const snapshotsMensais = pgTable(
  'snapshots_mensais',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    mesReferencia: text('mes_referencia').notNull(),
    totalReceitas: numeric('total_receitas', { precision: 14, scale: 2 }).notNull(),
    totalDespesas: numeric('total_despesas', { precision: 14, scale: 2 }).notNull(),
    saldo: numeric('saldo', { precision: 14, scale: 2 }).notNull(),
    dadosCategorias: jsonb('dados_categorias').notNull(),
    dadosUsuarios: jsonb('dados_usuarios').notNull(),
    divergente: boolean('divergente').notNull().default(false),
    geradoEm: timestamp('gerado_em', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('snapshots_mensais_familia_id_idx').on(table.familiaId),
    index('snapshots_mensais_mes_referencia_idx').on(table.mesReferencia),
    // #69: um snapshot por família e mês. Substitui o antigo índice composto
    // não único (mesmas colunas), que ficaria redundante.
    uniqueIndex('snapshots_mensais_familia_mes_uq').on(table.familiaId, table.mesReferencia),
  ],
);

// Auditoria da deduplicação da migration 0012: duplicatas legadas são movidas
// para cá (nunca apagadas). Sem FK/índices: é arquivo morto de consulta manual.
export const snapshotsMensaisDuplicados = pgTable('snapshots_mensais_duplicados', {
  id: uuid('id').primaryKey(),
  familiaId: uuid('familia_id').notNull(),
  mesReferencia: text('mes_referencia').notNull(),
  totalReceitas: numeric('total_receitas', { precision: 14, scale: 2 }).notNull(),
  totalDespesas: numeric('total_despesas', { precision: 14, scale: 2 }).notNull(),
  saldo: numeric('saldo', { precision: 14, scale: 2 }).notNull(),
  dadosCategorias: jsonb('dados_categorias').notNull(),
  dadosUsuarios: jsonb('dados_usuarios').notNull(),
  divergente: boolean('divergente').notNull(),
  geradoEm: timestamp('gerado_em', { withTimezone: true }).notNull(),
  movidoEm: timestamp('movido_em', { withTimezone: true }).defaultNow().notNull(),
});

export const cofrinhoStatus = pgEnum('cofrinho_status', ['ativo', 'encerrado']);
export const movimentacaoCofrinhoTipo = pgEnum('movimentacao_cofrinho_tipo', [
  'aporte',
  'retirada',
]);

export const cofrinhos = pgTable(
  'cofrinhos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    nome: text('nome').notNull(),
    emoji: text('emoji'),
    descricao: text('descricao'),
    metaValor: numeric('meta_valor', { precision: 12, scale: 2 }),
    saldoAtual: numeric('saldo_atual', { precision: 12, scale: 2 }).notNull().default('0'),
    status: cofrinhoStatus('status').notNull().default('ativo'),
    criadoPor: uuid('criado_por')
      .notNull()
      .references(() => users.id),
    criadoEm: timestamp('criado_em', { withTimezone: true }).defaultNow().notNull(),
    encerradoEm: timestamp('encerrado_em', { withTimezone: true }),
  },
  (table) => [
    index('cofrinhos_familia_id_idx').on(table.familiaId),
    unique('cofrinhos_id_familia_id_unique').on(table.id, table.familiaId),
    // Última defesa (#62): mesmo um UPDATE fora do repositório não deixa saldo negativo.
    check('cofrinhos_saldo_atual_nao_negativo', sql`${table.saldoAtual} >= 0`),
  ],
);

export const movimentacoesCofrinhos = pgTable(
  'movimentacoes_cofrinho',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    cofrinhoId: uuid('cofrinho_id').notNull(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    tipo: movimentacaoCofrinhoTipo('tipo').notNull(),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    descricao: text('descricao'),
    transacaoId: uuid('transacao_id'),
    registradoPor: uuid('registrado_por')
      .notNull()
      .references(() => users.id),
    registradoEm: timestamp('registrado_em', { withTimezone: true }).defaultNow().notNull(),
    mesReferencia: text('mes_referencia').notNull(),
  },
  (table) => [
    index('movimentacoes_cofrinho_cofrinho_id_idx').on(table.cofrinhoId),
    index('movimentacoes_cofrinho_familia_id_idx').on(table.familiaId),
    foreignKey({
      name: 'movimentacoes_cofrinho_cofrinho_familia_fk',
      columns: [table.cofrinhoId, table.familiaId],
      foreignColumns: [cofrinhos.id, cofrinhos.familiaId],
    }),
    foreignKey({
      name: 'movimentacoes_cofrinho_transacao_familia_fk',
      columns: [table.transacaoId, table.familiaId],
      foreignColumns: [transacoes.id, transacoes.familiaId],
    }),
  ],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    used: boolean('used').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('password_reset_tokens_token_hash_idx').on(table.tokenHash),
    index('password_reset_tokens_user_id_idx').on(table.userId),
  ],
);

export const revokedRefreshTokens = pgTable(
  'revoked_refresh_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tokenHash: text('token_hash').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('revoked_refresh_tokens_token_hash_idx').on(table.tokenHash),
    index('revoked_refresh_tokens_user_id_idx').on(table.userId),
  ],
);

export const templatesTransacao = pgTable(
  'templates_transacao',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    nome: text('nome').notNull(),
    tipo: transacaoTipo('tipo').notNull(),
    categoriaId: uuid('categoria_id'),
    metodoPagamentoId: uuid('metodo_pagamento_id'),
    cofrinhoId: uuid('cofrinho_id'),
    ordem: integer('ordem').notNull().default(0),
    valorPadrao: numeric('valor_padrao', { precision: 14, scale: 2 }),
    ativo: boolean('ativo').notNull().default(true),
    criadoPor: uuid('criado_por')
      .notNull()
      .references(() => users.id),
    criadoEm: timestamp('criado_em', { withTimezone: true }).defaultNow().notNull(),
    atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_templates_transacao_familia_id').on(table.familiaId),
    unique('templates_transacao_id_familia_id_unique').on(table.id, table.familiaId),
    uniqueIndex('uq_templates_transacao_familia_nome_tipo')
      .on(table.familiaId, table.nome, table.tipo)
      .where(eq(table.ativo, true)),
    foreignKey({
      name: 'templates_transacao_categoria_familia_fk',
      columns: [table.categoriaId, table.familiaId],
      foreignColumns: [categorias.id, categorias.familiaId],
    }),
    foreignKey({
      name: 'templates_transacao_metodo_pagamento_familia_fk',
      columns: [table.metodoPagamentoId, table.familiaId],
      foreignColumns: [metodosPagamento.id, metodosPagamento.familiaId],
    }),
    foreignKey({
      name: 'templates_transacao_cofrinho_familia_fk',
      columns: [table.cofrinhoId, table.familiaId],
      foreignColumns: [cofrinhos.id, cofrinhos.familiaId],
    }),
  ],
);

/**
 * Liberação do lazer do mês (plano do mês): uma por família + pessoa + mês.
 * `direito`, `desconto` e `valor` guardam o que valia quando foi liberada;
 * `transacao_id` é a despesa lançada (nula quando o disponível era zero).
 */
export const liberacoesLazer = pgTable(
  'liberacoes_lazer',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id),
    // Referência simples a users: o histórico da liberação sobrevive a quem sai
    // da família (remover membro apaga só a linha de usuario_familia).
    usuarioId: uuid('usuario_id')
      .notNull()
      .references(() => users.id),
    mesReferencia: text('mes_referencia').notNull(),
    direito: numeric('direito', { precision: 14, scale: 2 }).notNull(),
    desconto: numeric('desconto', { precision: 14, scale: 2 }).notNull(),
    valor: numeric('valor', { precision: 14, scale: 2 }).notNull(),
    transacaoId: uuid('transacao_id'),
    liberadoPor: uuid('liberado_por')
      .notNull()
      .references(() => users.id),
    liberadoEm: timestamp('liberado_em', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('liberacoes_lazer_familia_usuario_mes_uq').on(
      table.familiaId,
      table.usuarioId,
      table.mesReferencia,
    ),
    index('liberacoes_lazer_transacao_id_idx').on(table.transacaoId),
    check(
      'liberacoes_lazer_valores_nao_negativos',
      sql`${table.direito} >= 0 AND ${table.desconto} >= 0 AND ${table.valor} >= 0`,
    ),
    foreignKey({
      name: 'liberacoes_lazer_transacao_familia_fk',
      columns: [table.transacaoId, table.familiaId],
      foreignColumns: [transacoes.id, transacoes.familiaId],
    }),
  ],
);

/**
 * Idempotência das operações financeiras (#90): uma linha por
 * `Idempotency-Key` por família, gravada na MESMA transação da operação —
 * rollback apaga a chave junto. `status_code`/`resposta` ficam `null` só
 * enquanto a transação que reservou a chave ainda está aberta. Chaves
 * expiram em 24h (limpeza periódica pelo índice de `criado_em`).
 */
export const chavesIdempotencia = pgTable(
  'chaves_idempotencia',
  {
    familiaId: uuid('familia_id')
      .notNull()
      .references(() => familias.id, { onDelete: 'cascade' }),
    chave: text('chave').notNull(),
    operacao: text('operacao').notNull(),
    hashPayload: text('hash_payload').notNull(),
    statusCode: integer('status_code'),
    resposta: jsonb('resposta'),
    criadoEm: timestamp('criado_em', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ name: 'chaves_idempotencia_pk', columns: [table.familiaId, table.chave] }),
    index('idx_chaves_idempotencia_criado_em').on(table.criadoEm),
    check(
      'chaves_idempotencia_resposta_2xx',
      sql`(${table.statusCode} IS NULL AND ${table.resposta} IS NULL) OR (${table.statusCode} BETWEEN 200 AND 299 AND ${table.resposta} IS NOT NULL)`,
    ),
  ],
);
