-- Nova UI, Entrega 4, PR 1 (docs/superpowers/specs/2026-11-17-nova-ui-entrega-4-design.md):
-- os lançamentos criados a partir de um modelo passam a guardar o modelo de
-- origem ("transacoes"."template_id"). Esta migration liga os lançamentos do mês
-- corrente (fuso de São Paulo) que já existem: mesma família, "descricao" igual
-- ao nome do modelo, data no dia 1º do mês de referência, mesmo tipo, não
-- parcelado nem recorrente, sem modelo de origem, e com um só modelo da família
-- que bate. Modelo comum bate pela categoria; modelo de cofrinho (o aporte
-- grava a categoria "Cofrinho" de sistema) bate pelo cofrinho.
-- Acerto de dado em arquivo próprio, no padrão da 0015:
--   - lock_timeout: em produção a migration roda no startup do pod
--     (runMigrations), numa transação única do migrator; se a tabela estiver
--     travada, falha rápido e o pod tenta de novo. SET LOCAL vale só nela.
--   - não destrutiva: só preenche "template_id" onde está vazio; valores,
--     datas e "atualizado_em" não mudam. Outro mês, outra família, lançamento
--     que já tem origem e caso ambíguo (mais de um modelo, ativo ou não) ficam
--     como estão, e aparecem como "lançados por fora" no plano do mês.
--   - sem cast que possa falhar: "mes_referencia" malformado nunca derruba a migration (a
--     comparação é toda em texto, e a linha malformada simplesmente não casa).
--   - pode rodar duas vezes: depois da primeira, os ligados já têm origem e os
--     demais continuam sem candidato único.
--   - para desfazer: UPDATE "transacoes" SET "template_id" = NULL (as colunas
--     novas só existem a partir da 0016, então nada anterior depende delas).
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
WITH candidatos AS (
	SELECT tr."id" AS "transacao_id", (array_agg(t."id"))[1] AS "template_id", count(*) AS "qtd"
	FROM "transacoes" tr
	JOIN "templates_transacao" t
		ON t."familia_id" = tr."familia_id"
		AND t."nome" = tr."descricao"
		AND t."tipo" = tr."tipo"
		AND (
			(t."cofrinho_id" IS NULL AND tr."cofrinho_id" IS NULL AND t."categoria_id" = tr."categoria_id")
			OR (t."cofrinho_id" IS NOT NULL AND tr."cofrinho_id" = t."cofrinho_id")
		)
	WHERE tr."template_id" IS NULL
		AND NOT tr."parcelado"
		AND NOT tr."recorrente"
		AND tr."mes_referencia" = to_char(timezone('America/Sao_Paulo', now()), 'YYYY-MM')
		AND to_char(tr."data", 'YYYY-MM-DD') = tr."mes_referencia" || '-01'
	GROUP BY tr."id"
)
UPDATE "transacoes" tr SET "template_id" = c."template_id"
FROM "candidatos" c
WHERE tr."id" = c."transacao_id" AND c."qtd" = 1;
