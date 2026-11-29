-- Nova UI, Entrega 4, PR 1 (docs/superpowers/specs/2026-11-17-nova-ui-entrega-4-design.md):
-- a categoria de lazer do plano do mês é marcada pelo papel ("categorias"."papel"
-- = 'lazer'), não pelo nome. Esta migration marca a categoria de DESPESA chamada
-- exatamente "Lazer" (ativa) de cada família que tem uma só; família com duas
-- ou nenhuma fica sem marca, e o plano do mês avisa que falta configurar.
-- Acerto de dado em arquivo próprio, no padrão da 0014 e da 0015:
--   - lock_timeout: em produção a migration roda no startup do pod
--     (runMigrations), numa transação única do migrator; se a tabela estiver
--     travada, falha rápido e o pod tenta de novo. SET LOCAL vale só nela.
--   - não destrutiva: só preenche "papel" onde está vazio; nada é apagado nem
--     renomeado, e uma família que já tem categoria de lazer não recebe outra
--     (o índice único parcial "categorias_papel_lazer_uq" a recusaria).
--   - pode rodar duas vezes: depois da primeira, a categoria marcada já tem
--     papel e a família já tem uma de lazer, então a segunda não muda nada.
--   - para desfazer: UPDATE "categorias" SET "papel" = NULL WHERE "papel" = 'lazer'.
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
UPDATE "categorias" c SET "papel" = 'lazer'
WHERE c."nome" = 'Lazer'
  AND c."tipo" = 'despesa'
  AND c."ativo" = true
  AND c."papel" IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM "categorias" l WHERE l."familia_id" = c."familia_id" AND l."papel" = 'lazer'
  )
  AND (
    SELECT count(*) FROM "categorias" n
    WHERE n."familia_id" = c."familia_id" AND n."nome" = 'Lazer'
      AND n."tipo" = 'despesa' AND n."ativo" = true
  ) = 1;
