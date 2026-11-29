-- Nova UI, Entrega 4, PR 1 (docs/superpowers/specs/2026-11-17-nova-ui-entrega-4-design.md):
-- colunas e tabela do plano do mês. Só acrescenta: colunas opcionais ou com
-- padrão, uma tabela nova, índices e constraints; nenhum dado é reescrito.
-- Ajustes sobre o SQL do drizzle-kit, no padrão da 0009 e da 0015:
--   - lock_timeout: em produção a migration roda no startup do pod
--     (runMigrations), numa transação única do migrator; se uma tabela estiver
--     travada, falha rápido e o pod tenta de novo. SET LOCAL vale só nela.
--   - o unique (id, familia_id) de "templates_transacao" vem ANTES da FK
--     composta que depende dele (o drizzle-kit o emitia por último);
--   - ON DELETE SET NULL ("template_id"): o drizzle-kit gera SET NULL sem lista
--     de colunas, que anularia também familia_id (NOT NULL);
--   - "lazer_de_usuario_id" e "liberacoes_lazer"."usuario_id" referenciam
--     "users", não "usuario_familia": remover um membro apaga só a linha de
--     vínculo, e uma FK composta bloquearia a saída ou, com SET NULL, passaria
--     o gasto dele para quem lançou. Ser membro atual é validado na escrita.
--   - sem ON DELETE CASCADE em tabela financeira.
-- Para desfazer: apagar a tabela "liberacoes_lazer" e as colunas/constraints
-- novas (nenhuma tem dado que não possa ser recalculado, exceto as liberações).
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
CREATE TABLE "liberacoes_lazer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"familia_id" uuid NOT NULL,
	"usuario_id" uuid NOT NULL,
	"mes_referencia" text NOT NULL,
	"direito" numeric(14, 2) NOT NULL,
	"desconto" numeric(14, 2) NOT NULL,
	"valor" numeric(14, 2) NOT NULL,
	"transacao_id" uuid,
	"liberado_por" uuid NOT NULL,
	"liberado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "liberacoes_lazer_valores_nao_negativos" CHECK ("liberacoes_lazer"."direito" >= 0 AND "liberacoes_lazer"."desconto" >= 0 AND "liberacoes_lazer"."valor" >= 0)
);
--> statement-breakpoint
ALTER TABLE "categorias" ADD COLUMN "papel" text;--> statement-breakpoint
ALTER TABLE "transacoes" ADD COLUMN "lazer_de_usuario_id" uuid;--> statement-breakpoint
ALTER TABLE "transacoes" ADD COLUMN "lazer_da_familia" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "transacoes" ADD COLUMN "template_id" uuid;--> statement-breakpoint
ALTER TABLE "usuario_familia" ADD COLUMN "direito_lazer" numeric(14, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "liberacoes_lazer" ADD CONSTRAINT "liberacoes_lazer_familia_id_familias_id_fk" FOREIGN KEY ("familia_id") REFERENCES "public"."familias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "liberacoes_lazer" ADD CONSTRAINT "liberacoes_lazer_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "liberacoes_lazer" ADD CONSTRAINT "liberacoes_lazer_liberado_por_users_id_fk" FOREIGN KEY ("liberado_por") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "liberacoes_lazer" ADD CONSTRAINT "liberacoes_lazer_transacao_familia_fk" FOREIGN KEY ("transacao_id","familia_id") REFERENCES "public"."transacoes"("id","familia_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "liberacoes_lazer_familia_usuario_mes_uq" ON "liberacoes_lazer" USING btree ("familia_id","usuario_id","mes_referencia");--> statement-breakpoint
CREATE INDEX "liberacoes_lazer_transacao_id_idx" ON "liberacoes_lazer" USING btree ("transacao_id");--> statement-breakpoint
ALTER TABLE "transacoes" ADD CONSTRAINT "transacoes_lazer_de_usuario_id_users_id_fk" FOREIGN KEY ("lazer_de_usuario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates_transacao" ADD CONSTRAINT "templates_transacao_id_familia_id_unique" UNIQUE("id","familia_id");--> statement-breakpoint
ALTER TABLE "transacoes" ADD CONSTRAINT "transacoes_template_familia_fk" FOREIGN KEY ("template_id","familia_id") REFERENCES "public"."templates_transacao"("id","familia_id") ON DELETE SET NULL ("template_id") ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "categorias_papel_lazer_uq" ON "categorias" USING btree ("familia_id") WHERE "categorias"."papel" = 'lazer';--> statement-breakpoint
CREATE INDEX "transacoes_template_id_idx" ON "transacoes" USING btree ("template_id");--> statement-breakpoint
ALTER TABLE "categorias" ADD CONSTRAINT "categorias_papel_valido" CHECK ("categorias"."papel" IN ('lazer'));--> statement-breakpoint
ALTER TABLE "transacoes" ADD CONSTRAINT "transacoes_lazer_dono_exclusivo" CHECK (NOT ("transacoes"."lazer_da_familia" AND "transacoes"."lazer_de_usuario_id" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "usuario_familia" ADD CONSTRAINT "usuario_familia_direito_lazer_nao_negativo" CHECK ("usuario_familia"."direito_lazer" >= 0);