# Nova UI — Entrega 4, pontos menores: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** corrigir os pontos menores que ficaram dos PRs #202 e #203,
registrados em "Depois (sem data)" de `docs/nova-ui/README.md` ("Pontos menores
da Entrega 4"). Pedido do usuário em 2026-11-30, com deploy em dev e depois em
produção.

**Architecture:** quase tudo em `apps/web`. Uma mudança na API: sai a rota sem
uso `GET /api/dashboard/graficos`. Nenhuma migration.

**Tech Stack:** React 19, `react-router` 7, Zustand, Vitest + Testing Library,
Fastify, Playwright.

## Global Constraints

- TDD: o teste falha antes da mudança de produção. Sem `any`. Arquivo até 500
  linhas. Sem prop drilling novo.
- Um commit por tarefa. Fluxo: `git add <arquivos>` →
  `pnpm exec prettier --write <arquivos>` → `git add <arquivos>` →
  `CHANGED_FILES="$(git diff --cached --name-only)" pnpm quality` →
  `git commit`. Nunca `git add -A` nem `--no-verify`.
- Cada tarefa acrescenta uma linha ao Diário de `docs/nova-ui/README.md` e tira o
  item correspondente da lista "Pontos menores da Entrega 4" (a lista some
  quando ficar vazia).
- Lições do Codex neste repo: resposta de família anterior não grava em store
  global; caches revalidam sem piscar; meses e datas sem conversão de fuso.

## Tarefas

### Task 1: Código do erro da API no Web

- `ApiError` passa a guardar o `code` do envelope `{ error: { message, code } }`
  (opcional; resposta sem corpo JSON fica sem código). Teste no `api-client`.
- Passo 4: as mensagens de erro vêm do código, não só do status:
  `MES_FECHADO_PARA_LAZER` ("O mês virou: só o mês corrente libera o lazer"),
  `CATEGORIA_LAZER_AUSENTE`, `LIBERACAO_DUPLICADA`, `APENAS_ADMIN`; o desfazer
  não cita a categoria de Lazer; o 404 do desfazer (outra pessoa já desfez) diz
  "O lazer de <nome> já tinha sido desfeito" e recarrega o plano; código
  desconhecido mantém a mensagem genérica com "Tentar de novo".
- Lançar: o 409 de editar/excluir a despesa da liberação passa a ser reconhecido
  por `LANCAMENTO_DE_LIBERACAO_LAZER`, e não por qualquer 409.
- Commit `fix(web): erros da API pelo código no passo 4 e no Lançar`.

### Task 2: Mês corrente e hoje pelo fuso de São Paulo em todo o app

- `getCurrentMonth` e `getTodayLocalISO` passam a usar America/Sao_Paulo (o
  mesmo relógio da API e de `mesCorrenteEmSaoPaulo`); `mesCorrenteEmSaoPaulo`
  vira a única implementação (as outras chamam ou são substituídas, sem
  duplicar). Isso vale para a data padrão do Lançar, as pílulas de mês, o
  Início, a régua ("hoje"), o Extrato e as categorias mais usadas.
- Testes com `process.env.TZ = 'UTC'` e `vi.setSystemTime('2026-12-01T01:00Z')`:
  mês corrente `2026-11`, hoje `2026-11-30`; e o caso inverso de um fuso à
  frente de São Paulo.
- Commit `fix(web): mês corrente e hoje pelo fuso de São Paulo`.

### Task 3: Busca compartilhada com tempo limite

- As buscas de `services/cadastros-da-familia.ts` (categorias, formas de
  pagamento, famílias) param após 15 s (`AbortSignal.timeout` ou o equivalente no
  `ApiClient`), liberam a chave da busca em voo e mostram o erro que cada tela já
  trata. Se o `ApiClient` já aceitar `signal`, usar; senão, acrescentar o
  `signal` opcional sem mudar as outras chamadas.
- Teste com fake timers: busca pendurada rejeita após 15 s e a próxima chamada
  vai de novo à API.
- Commit `fix(web): busca de cadastros com tempo limite`.

### Task 4: Régua do mês

- Quando o fechamento de um cartão cai no dia de hoje, as duas informações
  aparecem: a marca de hoje (`success`, 14px) ganha um anel ou ponto `info`, e a
  legenda diz "Hoje fecha o <cartão>".
- Com o resumo em erro, a régua continua: as marcas dos dias e a legenda do dia
  e do fechamento aparecem; só a barra e a porcentagem somem (sem barra vazia
  enganosa). O nome acessível acompanha.
- Commit `fix(web): régua com fechamento de hoje e sem depender do saldo`.

### Task 5: Extrato com o mês no endereço

- Trocar de mês na pílula do Extrato substitui a entrada do histórico com
  `?mes=AAAA-MM` (como o Planejar), preservando `?lancar=` se houver; voltar do
  navegador não percorre os meses. Mês corrente pode ficar sem o parâmetro.
- Commit `fix(web): Extrato grava o mês no endereço`.

### Task 6: Família ativa preservada no 429 da abertura

- Em `services/sessao-bootstrap.ts` (e quem decide ir às boas-vindas), só uma
  resposta bem-sucedida de `/familias/minhas` sem a família persistida descarta a
  família. 429, 5xx, rede fora e tempo esgotado mantêm a família e seguem o
  caminho de "indisponível" ou "tentar de novo" que já existe.
- Testes para 200 sem a família (descarta), 429 e 503 (mantém).
- Commit `fix(web): família ativa mantida quando a abertura falha por limite`.

### Task 7: Testes que faltaram e rota sem uso

- Testes do Lançar: trocar de despesa para receita numa edição com dono do
  lazer (a categoria nova de receita é conhecida: o `PATCH` limpa o dono) e a
  lista de categorias que chega depois de o painel abrir (antes de chegar, nada
  de lazer no corpo; depois, o comportamento normal).
- API: sai `GET /api/dashboard/graficos` (rota, schema, serviço, repositório e
  testes que só servem a ela) e o tipo em `packages/types` se ficar sem uso.
  Conferir com `grep` em `apps/` e `apps/e2e/` que nada chama a rota.
- Commit `chore: testes do lazer no Lançar e remoção da rota de gráficos`.

### Task 8: Testes E2E e validação (quem valida)

- Não há spec novo obrigatório; quem valida roda a suíte inteira no SHA final e
  confere no navegador (390×844): mensagens do passo 4 por código, régua com
  fechamento hoje e com o resumo em erro, Extrato com `?mes=` e voltar,
  abertura com 429 mantendo a família (provocar com recargas seguidas), data
  padrão do Lançar.

## O que pode quebrar

- Mês e "hoje" mudam de fonte em todo o app: num aparelho fora do fuso de São
  Paulo, perto da meia-noite, o mês e a data padrão passam a ser os de São Paulo.
- A rota de gráficos some da API: algum cliente fora do Web que a use para de
  funcionar (não há conhecido).
