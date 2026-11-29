# Nova UI — Entrega 4, PR 1 (Backend do plano do mês): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dar à API o que o plano do mês precisa: direito de lazer por pessoa,
de quem é cada gasto de lazer, o modelo de origem de cada lançamento, a
categoria de lazer da família, a liberação do lazer e o resumo do plano do mês.

**Architecture:** as regras ficam em funções puras testadas por tabela (dono do
lazer, mês de vencimento da fatura, disponível, sobra). Um módulo novo
`plano-mes` (types, schema, repository, service, routes) monta o resumo e faz a
liberação. As mudanças no banco só acrescentam colunas e tabela; os dois
acertos de dado (categoria de lazer e modelo de origem dos lançamentos do mês)
ficam em migrations próprias, testadas na suíte PostgreSQL.

**Tech Stack:** Fastify + Drizzle + PostgreSQL, Zod em `packages/types`,
Vitest com repositórios InMemory, suíte PostgreSQL (`bash scripts/test-pg.sh`).

**Spec:** `docs/superpowers/specs/2026-11-17-nova-ui-entrega-4-design.md`
(seções "O que o usuário decidiu", "Decisões", "Backend (novo)", "O que seria
um fracasso", "Riscos").

## Global Constraints

- Só `apps/api`, `packages/types` e documentos. Nenhuma tela muda neste PR.
- Toda query filtra por `familia_id`; toda rota com família passa por
  `requireFamiliaScope`; todo id de outro registro recebido numa escrita
  (categoria, pessoa, modelo, forma de pagamento) passa pelo
  `ReferenciaOwnershipValidator` (`apps/api/src/shared/referencia-ownership/`).
  Os testes de serviço criam duas famílias e conferem que a outra não vaza.
- Referências novas usam a chave estrangeira composta por família, no padrão da
  issue #58 (`docs/security/OWNERSHIP-REFERENCIAS.md`). Sem `ON DELETE CASCADE`
  em tabela financeira.
- Migrations: só acrescentam (colunas opcionais ou com padrão, tabela nova,
  índice); cada acerto de dado em arquivo próprio; cabeçalho comentado no padrão
  da `0015`; `SET LOCAL lock_timeout = '5s'`; podem rodar duas vezes; teste na
  suíte PostgreSQL.
- Valores em centavos inteiros ou `numeric` do banco; nunca soma de `number`
  em reais. Datas `AAAA-MM-DD` e meses `AAAA-MM` sem conversão de fuso.
- Formato de erro: `{ error: { message, code } }`. Mensagens com o valor
  recebido e o esperado (`code-style.md`).
- Ao mudar `packages/types/src`, rodar `pnpm --filter @nossagrana/types build`
  antes dos testes da API.
- Sem `any`. Função curta, arquivo até 500 linhas.
- TDD: o teste falha antes da mudança de produção.
- Um commit por tarefa. Fluxo: `git add <arquivos>` →
  `pnpm exec prettier --write --ignore-unknown <arquivos>` → `git add <arquivos>`
  → `CHANGED_FILES="$(git diff --cached --name-only)" pnpm quality` →
  `git commit`. Nunca `git add -A` nem `--no-verify`.
- Cada tarefa acrescenta uma linha ao Diário de `docs/nova-ui/README.md`; as
  caixas "Backend: direito de lazer por membro" e "Backend: de quem é cada gasto
  de lazer" são marcadas na tarefa que as conclui.

## Decisões deste PR (cada uma com teste)

| Assunto                        | Regra                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| De quem é um gasto de lazer    | Três estados: `lazer_da_familia = true` → da família, não desconta de ninguém; senão `lazer_de_usuario_id`; se vazio, quem lançou (`usuario_registrou_id`). Lançamentos antigos caem no terceiro caso                                                                                                                                                     |
| Quem pode ser dono             | Só membro atual da família, validado na escrita. Compras de quem saiu da família não aparecem no passo 4 (não descontam de ninguém)                                                                                                                                                                                                                       |
| Categoria de lazer             | Marcada pelo papel, não pelo nome: coluna `papel` em `categorias` (valor `'lazer'` ou vazio), no máximo uma por família (índice único parcial). A família nova marca a categoria padrão "Lazer"; a migration marca a categoria de despesa chamada exatamente "Lazer" de cada família existente, se houver uma só                                          |
| Família sem categoria de lazer | O resumo devolve o passo 4 com `categoriaLazerConfigurada: false` e sem descontos; liberar responde 409 `CATEGORIA_LAZER_AUSENTE`                                                                                                                                                                                                                         |
| Mês de vencimento da fatura    | `mesDeVencimento(mesReferencia, fechamento, vencimento)`: se `vencimento <= fechamento`, o mês seguinte ao de referência; senão, o próprio mês. A fatura que vence no mês M soma as compras de cartão de crédito com esse resultado igual a M. Cartão sem algum dos dois dias: vale o próprio mês de referência, e o resumo marca o cartão como `semDias` |
| Lazer descontado               | Compras de lazer (categoria com papel `'lazer'`) em cartão de crédito, do dono, cuja fatura vence no mês do plano. Parcela conta no mês dela                                                                                                                                                                                                              |
| Disponível                     | `max(0, direito − desconto)`; quando o desconto passa do direito, o resumo devolve `excedente = desconto − direito`                                                                                                                                                                                                                                       |
| Liberar o lazer                | Uma liberação por família + pessoa + mês (único). Lança uma despesa: categoria de lazer, valor = disponível, sem forma de pagamento, dono = a pessoa, data = hoje (fuso de São Paulo), mês de referência = mês do plano. Só no mês corrente; disponível 0 grava a liberação sem lançamento                                                                |
| Refazer                        | Liberar de novo atualiza o valor da despesa e os valores guardados na liberação, sem criar outra                                                                                                                                                                                                                                                          |
| Desfazer                       | Remove a despesa e a liberação, na mesma transação                                                                                                                                                                                                                                                                                                        |
| Proteger a despesa liberada    | Editar ou excluir pela rota de transações uma despesa ligada a uma liberação responde 409 `LANCAMENTO_DE_LIBERACAO_LAZER` ("desfaça pelo Planejar")                                                                                                                                                                                                       |
| Snapshot                       | Liberar, refazer ou desfazer num mês com snapshot marca o snapshot como divergente (`SnapshotNotifier`)                                                                                                                                                                                                                                                   |
| Direito de lazer               | Valor ≥ 0, editável por admin da família (`usuario_familia.direito_lazer`, padrão 0)                                                                                                                                                                                                                                                                      |
| Modelo de origem               | `transacoes.template_id` (opcional), gravado pelo "aplicar" dos modelos. Migração de acerto: lançamentos do mês corrente com mesma família, `descricao` igual ao nome do modelo, data no dia 1º, mesmo tipo e mesma categoria, e sem `template_id`, recebem o id do modelo quando há um só modelo que bate                                                |
| Passos 1 a 3                   | Passo 1: modelos ativos de receita; passo 2: modelos ativos de despesa sem cofrinho; passo 3: modelos ativos com cofrinho. Cada item: lançado (existe lançamento com o `template_id` e o mês de referência do plano) e o valor lançado, ou o valor padrão                                                                                                 |
| Sobra do plano                 | `receitas − contas fixas − cofrinhos − soma dos direitos de lazer`, usando o valor lançado de cada item e o valor padrão dos que faltam                                                                                                                                                                                                                   |
| Meses passados                 | Resumo de qualquer mês é só leitura; liberar, refazer e desfazer só no mês corrente (409 `MES_FECHADO_PARA_LAZER`)                                                                                                                                                                                                                                        |

## Review Focus

1. **Liberar duas vezes ao mesmo tempo:** uma liberação só e uma despesa só
   (índice único e transação).
2. **Família vizinha:** o resumo e a liberação não leem nem gravam nada da outra
   família, nem por `template_id`, dono ou categoria de outra família.
3. **Cartão que vence no mesmo mês e cartão que vence no mês seguinte** na
   mesma família: cada compra cai no mês de vencimento certo.
4. **Pessoa que saiu da família:** não aparece no passo 4; não pode virar dona
   de um gasto novo; o direito dela não entra na sobra.
5. **Editar pelo Extrato a despesa liberada:** recusado com 409, sem mudar nada.

---

### Task 1: Regras do plano do mês em funções puras

**Files:**

- Modify: `apps/api/src/modules/transacao/mes-referencia.service.ts` (+ teste):
  `mesDeVencimento`
- Create: `apps/api/src/modules/plano-mes/plano-mes.regras.ts` (+ teste):
  `donoDoLazer`, `disponivelDoLazer`, `sobraDoPlano`

**Interfaces:**

- `mesDeVencimento(input: { mesReferencia: string; dataFechamento: number | null; dataVencimento: number | null }): string`
- `donoDoLazer(t: { lazerDaFamilia: boolean; lazerDeUsuarioId: string | null; usuarioRegistrouId: string }): string | 'familia'`
- `disponivelDoLazer(direitoCentavos: number, descontoCentavos: number): { disponivelCentavos: number; excedenteCentavos: number }`
- `sobraDoPlano(input: { receitas: number; contasFixas: number; cofrinhos: number; direitosLazer: number }): number` (centavos)

- [ ] **Step 1: Escrever os testes que falham,** em tabela:
  - `mesDeVencimento`: fecha 25 vence 5, referência `2026-10` → `2026-11`;
    fecha 5 vence 15, referência `2026-11` → `2026-11`; fecha 10 vence 10 →
    mês seguinte; referência `2026-12` com vencimento no mês seguinte →
    `2027-01`; sem fechamento ou sem vencimento → o próprio mês.
  - `donoDoLazer`: os três estados.
  - `disponivelDoLazer`: direito maior, igual e menor que o desconto.
  - `sobraDoPlano`: positiva e negativa.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(api): regras puras do plano do mês e mês de vencimento da fatura`.

### Task 2: Banco — colunas, tabela e migrations

**Files:**

- Modify: `apps/api/src/db/schema.ts`
- Create: migration aditiva (`drizzle-kit generate`, revisada à mão), migration
  de acerto da categoria de lazer e migration de acerto do modelo de origem
  (`--custom`), e os testes em `apps/api/src/db/tests/`
- Modify: `apps/api/src/modules/familia/familia.service.ts` (família nova marca a
  categoria "Lazer" com `papel = 'lazer'`) e o seed em
  `apps/api/src/db/seeds/categorias-padrao.ts` se precisar

**Mudanças:**

- `usuario_familia.direito_lazer numeric(14,2) not null default 0` (check ≥ 0).
- `categorias.papel text` (check em `('lazer')`), índice único parcial
  `(familia_id) where papel = 'lazer'`.
- `transacoes.lazer_de_usuario_id uuid`, `transacoes.lazer_da_familia boolean not null default false`
  (check: não os dois ao mesmo tempo), `transacoes.template_id uuid`, com chaves
  compostas por família (`template_id` → `templates_transacao(id, familia_id)`;
  `lazer_de_usuario_id` → `usuario_familia(usuario_id, familia_id)`),
  `ON DELETE SET NULL` na coluna da referência, como `transacao_pai_id`.
- Tabela `liberacoes_lazer`: `id`, `familia_id`, `usuario_id`, `mes_referencia`,
  `direito`, `desconto`, `valor`, `transacao_id` (opcional, chave composta),
  `liberado_por`, `liberado_em`; único `(familia_id, usuario_id, mes_referencia)`.

- [ ] **Step 1: Escrever os testes PostgreSQL que falham:** banco limpo aplica
      tudo; checks e índices recusam o que devem (papel inválido, duas
      categorias de lazer na família, dono e "da família" juntos, referência de
      outra família, liberação duplicada, direito negativo); acerto da
      categoria marca "Lazer" de despesa, não marca categoria de receita nem
      família com duas "Lazer", e roda duas vezes; acerto do modelo de origem
      liga só o que bate exatamente, não toca outra família nem outro mês, e
      roda duas vezes. Teste de serviço: família nova tem a categoria de lazer
      marcada.
- [ ] **Step 2: Rodar e ver falhar** (`bash scripts/test-pg.sh`).
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar** a suíte PostgreSQL e a da API.
- [ ] **Step 5: Commit** `feat(api): colunas e tabela do plano do mês`.

### Task 3: Transações com dono do lazer e modelo de origem

**Files:**

- Modify: `packages/types/src/index.ts` (create e update de transação aceitam
  `lazerDeUsuarioId` e `lazerDaFamilia`; a resposta devolve os dois e
  `templateId`), `apps/api/src/modules/transacao/*` (types, repository,
  service), `apps/api/src/modules/template-transacao/template-transacao.service.ts`
  (grava `templateId`), `apps/api/src/shared/referencia-ownership/*` (membro da
  família como referência)
- Test: os testes de serviço, rota e ownership desses módulos

- [ ] **Step 1: Escrever os testes que falham:** criar e editar com dono e com
      "da família"; dono de outra família ou que não é membro atual → recusado
      no formato de ownership de hoje; dono e "da família" juntos → 400;
      aplicar modelos grava `templateId`; editar ou excluir a despesa de uma
      liberação → 409 `LANCAMENTO_DE_LIBERACAO_LAZER` (o repositório de
      liberações entra no serviço de transações como dependência injetada).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Marcar** a caixa "Backend: de quem é cada gasto de lazer".
- [ ] **Step 6: Commit** `feat(api): dono do lazer e modelo de origem nos lançamentos`.

### Task 4: Resumo do plano do mês

**Files:**

- Create: `apps/api/src/modules/plano-mes/` (types, schema, repository com
  InMemory e Drizzle, service, routes) e registro em `apps/api/src/app.ts`
- Modify: `packages/types/src/index.ts` (resposta do resumo)

**Rota:** `GET /api/plano-mes?mes=AAAA-MM` → `{ data: PlanoMes }` com:
`mes`, `passos.receitas | contasFixas | cofrinhos` (cada um: itens com
`templateId`, nome, valor padrão, `lancado`, valor lançado; contagem e
subtotal), `lazer` (`categoriaLazerConfigurada`, `mesVencimento`, pessoas com
direito, desconto, compras descontadas — descrição, data, cartão, valor —,
disponível, excedente e a liberação do mês, se houver; cartões `semDias`), e
`sobra`.

- [ ] **Step 1: Escrever os testes que falham** (serviço com InMemory e rota):
      cada regra da tabela de decisões, com uma família de duas pessoas, dois
      cartões (25/5 e 5/15), modelos dos três tipos, compras de lazer de cada
      um (uma parcelada em 3x, uma "da família", uma antiga sem dono) e uma
      família vizinha com dados parecidos; `mes` inválido → 400; sem família →
      a guarda de hoje.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** (rota fina, cálculo nas funções da Tarefa 1).
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(api): resumo do plano do mês`.

### Task 5: Direito de lazer e liberação

**Files:**

- Modify: módulo `plano-mes` e `packages/types`

**Rotas:**

- `PUT /api/plano-mes/direito-lazer/:usuarioId` `{ valor }` — admin; membro
  atual; valor ≥ 0.
- `POST /api/plano-mes/lazer` `{ mes, usuarioIds }` — libera ou refaz para cada
  pessoa, numa transação única, com `Idempotency-Key` (contrato de
  `docs/IDEMPOTENCIA.md`).
- `DELETE /api/plano-mes/lazer/:usuarioId?mes=AAAA-MM` — desfaz.

- [ ] **Step 1: Escrever os testes que falham:** direito (admin edita, membro
      não, valor negativo recusado, pessoa de outra família recusada); liberar,
      refazer e desfazer conforme a tabela de decisões; mês passado → 409;
      categoria de lazer ausente → 409; liberar duas vezes em paralelo deixa
      uma liberação e uma despesa (teste PostgreSQL); snapshot do mês marcado
      como divergente; reenvio com a mesma `Idempotency-Key` devolve a mesma
      resposta.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar** a suíte da API e a PostgreSQL.
- [ ] **Step 5: Marcar** a caixa "Backend: direito de lazer por membro".
- [ ] **Step 6: Commit** `feat(api): direito de lazer e liberação do lazer do mês`.

### Task 6: Validação pela API (quem valida, não quem desenvolveu)

No ambiente isolado do `docs/nova-ui/README.md`, só com `curl`: a família, os
cartões e as compras da Tarefa 4; `GET /api/plano-mes` em dois meses comparado
com contas feitas à mão no relatório; liberar duas vezes; mudar o direito e
refazer; desfazer; editar a despesa liberada pela rota de transações (409); e
as migrations aplicadas sobre um banco criado com a `main`.
