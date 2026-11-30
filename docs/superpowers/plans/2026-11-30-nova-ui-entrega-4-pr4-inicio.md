# Nova UI — Entrega 4, PR 4 (Início novo): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o Início deixa de ser o dashboard antigo e passa a seguir o roteiro
"Mês em foco": topo com a família e a pílula de mês, o saldo do mês como número
principal, a régua do mês, o cartão do plano, o aviso de limite estourado e os
últimos lançamentos. Fecha a Entrega 4.

**Architecture:** só `apps/web` (e E2E). Sem rota nova na API: o Início lê
`GET /api/dashboard` (resumo), `GET /api/dashboard/orcamento` (limites),
`GET /api/plano-mes` (pelo `usePlanoMes` do PR 2), as transações do mês (pelo
mesmo hook do Extrato) e as formas de pagamento (dia de fechamento dos cartões).

**Tech Stack:** React 19, `react-router` 7, Zustand, Tailwind 3,
`lucide-react`, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-17-nova-ui-entrega-4-design.md`
(Objetivo 5, "Telas" › Início, "O que fica para quem implementa"). Roteiro:
seção "Início" de `docs/nova-ui/telas.md`. Medidas: "Sistema visual" de
`docs/nova-ui/README.md` (Número principal, Régua do mês, Passo do plano,
Aviso, Linha de lançamento, Cartão, Pílula de mês).

## Global Constraints

- Só `apps/web`, `apps/e2e` e documentos. Nenhuma mudança na API nem em
  `packages/types`.
- O `familiaId` vem da sessão. Valores em centavos inteiros
  (`utils/valor-monetario.ts`); meses `AAAA-MM` e datas `AAAA-MM-DD` sem
  conversão de fuso.
- Tokens existentes; verde como única cor de ação; vermelho só para alerta;
  saída em texto neutro, entrada em verde; ícones só de `lucide-react`; sem
  emoji; alvos de 44px; `tabular-nums` em todo valor.
- Sem `any`. Arquivo até 500 linhas, função curta, sem prop drilling novo.
- TDD: o teste falha antes da mudança de produção.
- Um commit por tarefa. Fluxo: `git add <arquivos>` →
  `pnpm exec prettier --write <arquivos>` → `git add <arquivos>` →
  `CHANGED_FILES="$(git diff --cached --name-only)" pnpm quality` →
  `git commit`. Nunca `git add -A` nem `--no-verify`.
- Cada tarefa acrescenta uma linha ao Diário de `docs/nova-ui/README.md`; a
  caixa "Início: saldo, régua do mês, plano, aviso e últimos lançamentos" é
  marcada na tarefa que a conclui.

## Decisões deste PR

| Assunto             | Regra                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Topo                | Botão de família à esquerda (avatar quadrado 36×36 raio 10 com as iniciais em `accent-soft`/`success`, nome da família 15/700 com reticências, `ChevronDown`; alvo de 44px) que leva ao seletor de hoje (`/familias`). Pílula de mês à direita, como no `CabecalhoAba`. Nome da família de `GET /familias/minhas`, guardado por sessão; sem nome ainda, só o avatar genérico                                                                                                                                                            |
| Número principal    | "Saldo de novembro" (13/600 `text-dim`), o saldo em 46/800 (negativo com "−" U+2212, em `danger`), e a linha de apoio 14/600: "Entrou R$ X" em `success` e "saiu R$ Y" em `text`. Valores do `GET /api/dashboard`                                                                                                                                                                                                                                                                                                                       |
| Régua do mês        | Barra de 8px: `despesas ÷ receitas` do mês (trilho `#E0E5DD` via token existente ou novo token `regua-trilho`, preenchimento `warning-fill`), limitada a 100%; sem receitas, a barra vazia e a legenda "Sem receitas lançadas". Abaixo, uma marca por dia do mês (28 a 31), 3px de intervalo, 8px de altura: passados `#93A097`, futuros `#D5DBD2`, hoje `success` com 14px, dia de fechamento de cartão `info` com 11px. Cores novas viram tokens (`regua-passado`, `regua-futuro`, `regua-trilho`) com teste de contraste onde couber |
| Legenda da régua    | "Hoje, dia 14 de 30" e "Saiu 62% do que entrou". Fechamento: o próximo fechamento de cartão de crédito ativo com dia cadastrado a partir de hoje ("Dia 25 fecha o Nubank"); dois no mesmo dia, "Dia 25 fecham 2 cartões"; nenhum, sem a frase. Mês passado: todas as marcas passadas, sem "hoje", legenda "Novembro fechado"; mês futuro: todas futuras, legenda "Começa em 01/12"                                                                                                                                                      |
| Leitura da régua    | Nome acessível da régua: "Saiu 62% do que entrou; hoje é o dia 14 de 30 do mês". As marcas são decorativas (`aria-hidden`)                                                                                                                                                                                                                                                                                                                                                                                                              |
| Cartão do plano     | "Plano de novembro" e, à direita, "2 de 4 prontos". Uma linha por passo com marcador, nome, situação e subtotal, como no Planejar (reaproveitar `PassoDoPlano`/`textos-do-plano`), sem a sobra e sem "Acompanhar". O passo em andamento vem destacado (`accent-soft`) e a linha inteira é link para a tela do passo com o mês. Mês passado: sem destaque nem link. Falha do plano: o cartão mostra "Não foi possível carregar o plano" com "Tentar de novo", sem derrubar o resto da tela                                               |
| Aviso de limite     | Para cada limite com `status === 'exceeded'` do `GET /api/dashboard/orcamento`, o de maior excesso primeiro: aviso de 48px (raio 14, `danger-soft`, texto `danger` 14/700, ícone `AlertTriangle` à esquerda e `ChevronRight` à direita): "Alimentação passou do limite em R$ 284,55". Mais de um: "Alimentação e mais 2 passaram do limite". O aviso é link para Limites por categoria com o mês. Nenhum estourado: sem aviso                                                                                                           |
| Últimos lançamentos | Título "Últimos lançamentos" e o link "Ver extrato" à direita (`/extrato`, mesmo mês). Os dois lançamentos mais recentes do mês (data, depois criação), com a linha do Extrato (`LinhaDeLancamento`, ícone de categoria, metadado e valor); tocar abre a edição como no Extrato. Mês sem lançamentos: "Nenhum lançamento em novembro"                                                                                                                                                                                                   |
| O que sai do Início | Os cartões Receitas/Despesas com variação, o gráfico de pizza, a evolução diária, o bloco de orçamento e o bloco de cofrinhos. Continuam em Relatórios, Limites e Cofrinhos; nenhum dado some do app. Componentes e stores que ficarem sem uso saem (o knip reprova sobra)                                                                                                                                                                                                                                                              |
| Carregamento        | Cada bloco carrega e falha por conta própria. O número principal mostra um esqueleto enquanto o resumo carrega; erro do resumo mostra "Não foi possível carregar o saldo" com "Tentar de novo". Lançar, editar ou excluir recarrega o Início pela `versao` da store de transações, sem trocar a tela por "Carregando"                                                                                                                                                                                                                   |
| Mês                 | Pílula até o mês corrente (como era o dashboard); o mês não vai para o endereço                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Tour                | `TourBoasVindas` continua montado no Início                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Desktop             | Mesma coluna, com largura máxima de 48rem centrada (como o Extrato); o título da aba fica na TopBar                                                                                                                                                                                                                                                                                                                                                                                                                                     |

## Review Focus

1. **Régua:** dias do mês corretos (fevereiro, 30 e 31 dias), "hoje" no fuso
   local, porcentagem limitada a 100% e sem divisão por zero.
2. **Fechamento:** cartão inativo ou sem dia não entra; fechamento já passado
   no mês não é "o próximo".
3. **Plano:** o passo destacado e o link levam ao mês da pílula.
4. **Troca de família:** nenhum bloco mostra dado da família anterior
   (`limparDadosDaFamilia` cobre as stores novas).
5. **Lançar pelo "+" com o Início aberto:** saldo, régua, plano e últimos
   lançamentos atualizam sem recarregar a página.

---

### Task 1: Régua do mês

**Files:**

- Create: `apps/web/src/utils/regua-do-mes.ts` (e o teste): dias do mês, hoje,
  porcentagem, próximo fechamento e textos da legenda
- Create: `apps/web/src/components/inicio/regua-do-mes.tsx` (e o teste)
- Modify: tokens (`index.css`, `tailwind.config.ts`, `tokens.test.ts`) se as
  cores da régua virarem tokens

- [ ] **Step 1: Escrever os testes que falham:** fevereiro (28/29), 30 e 31
      dias; mês corrente, passado e futuro; sem receitas; despesas acima das
      receitas (100%); fechamento antes de hoje, hoje e depois; dois cartões no
      mesmo dia; cartão inativo e sem dia; o nome acessível.
- [ ] **Step 2: Rodar e ver falhar.** **Step 3: Implementar.** **Step 4: Ver
      passar.**
- [ ] **Step 5: Commit** `feat(web): régua do mês`.

### Task 2: Início novo

**Files:**

- Modify: `apps/web/src/pages/dashboard-page.tsx` (renomear para
  `inicio-page.tsx` se couber sem quebrar as rotas; testes junto)
- Create: `apps/web/src/components/inicio/` — `topo-do-inicio.tsx`,
  `saldo-do-mes.tsx`, `cartao-do-plano-inicio.tsx` (ou um modo compacto do
  `CartaoDoPlano`), `aviso-de-limite.tsx`, `ultimos-lancamentos.tsx` e os testes
- Modify: `apps/web/src/stores/dashboard.store.ts` (só o que o Início usa;
  recarga pela `versao`), `limpar-dados-da-familia.ts`, e o que ficar sem uso sai

- [ ] **Step 1: Escrever os testes que falham:** a ordem dos blocos do roteiro;
      topo com o nome e o link ao seletor; saldo com sinal e cor; linha de
      apoio; cartão do plano com "N de 4 prontos", destaque e link do passo em
      andamento (e sem link no mês passado); aviso com um e com vários limites
      estourados, e sem aviso; últimos dois lançamentos, "Ver extrato" e o
      estado vazio; erros independentes por bloco com "Tentar de novo";
      recarga pela `versao`; troca de família sem dado antigo.
- [ ] **Step 2: Rodar e ver falhar.** **Step 3: Implementar.** **Step 4: Rodar
      e ver passar** a suíte do Web inteira.
- [ ] **Step 5: Marcar** a caixa "Início: saldo, régua do mês, plano, aviso e
      últimos lançamentos" e atualizar o "Estado" do Checkpoint (Entrega 4
      concluída quando o PR for mergeado; o texto diz o que entrou).
- [ ] **Step 6: Commit** `feat(web): Início com saldo, régua, plano, aviso e últimos lançamentos`.

### Task 3: Testes E2E

**Files:**

- Modify: os specs que dependem do dashboard antigo (`grep -rn "Receitas\|Despesas\|Despesas por categoria\|Evolução" apps/e2e/tests`) e
  `apps/e2e/tests/plano-mes.spec.ts` ou um spec novo `inicio.spec.ts`

- [ ] **Step 1: Ajustar** os specs antigos ao Início novo.
- [ ] **Step 2: Escrever:** lançar uma receita e uma despesa pela API, abrir o
      Início, conferir saldo, linha de apoio, os dois últimos lançamentos e o
      cartão do plano; lançar pelo "+" e ver o saldo mudar. Caber no ritmo
      (`helpers/ritmo.ts`).
- [ ] **Step 3: Não rodar o Playwright.** Quem valida roda.
- [ ] **Step 4: Commit** `test(e2e): Início novo`.

### Task 4: Validação (quem valida)

Em 390×844 e 1280×800, no ambiente isolado, com uma família com receitas,
despesas, dois cartões com fechamentos diferentes, um limite estourado e o plano
pela metade: números contra a API, régua contra a conta à mão (porcentagem e
marcas), legenda do fechamento, links do plano, do aviso e de "Ver extrato",
lançar pelo "+" e ver o Início atualizar, mês passado, troca de família,
medidas do sistema visual e suíte E2E inteira.
