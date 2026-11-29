# Nova UI — Entrega 4, PR 2 (Planejar e passos 1 a 3): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a tela Planejar passa a ser o plano do mês em quatro passos, com a
sobra; os passos 1 a 3 (receitas, contas fixas, cofrinhos) viram telas de fluxo
sobre os modelos de lançamento, que lançam em lote; a tela "Contas do mês" de
hoje é substituída por elas.

**Architecture:** o Web passa a consumir `GET /api/plano-mes?mes=` (PR #198)
por um serviço e um hook próprios. O lançamento em lote continua sendo o
`POST /api/templates-transacao/aplicar` de hoje. As telas novas usam os
componentes da nova UI (cabeçalho de aba, cabeçalho de passo novo, campo de
valor em lista, rodapé de passo).

**Tech Stack:** React 19, `react-router` 7, Zustand, Tailwind 3,
`lucide-react`, Vitest + Testing Library, Playwright (E2E).

**Spec:** `docs/superpowers/specs/2026-11-17-nova-ui-entrega-4-design.md`
(seções "Telas", "Objetivos" 1 e 2, "Decisões"). Roteiro: seções "Planejar" e
"Passo 2 · Contas fixas" de `docs/nova-ui/telas.md`. Medidas: "Sistema visual"
de `docs/nova-ui/README.md` (Cabeçalho de passo, Passo do plano, Campo de valor
em lista, Rodapé de passo, Cartão, Botão primário).

## Global Constraints

- Só `apps/web`, `apps/e2e` e documentos. Nenhuma mudança na API nem em
  `packages/types`.
- O `familiaId` vem da sessão. Valores somados em centavos inteiros; meses
  `AAAA-MM` sem conversão de fuso.
- Medidas do README: cabeçalho de passo com voltar de 44×44, título 20/800,
  "Passo N de 4" em 13/600 `text-dim` e quatro segmentos de 4px (`success`
  pronto, `text` atual, `border-strong` pendente); passo do plano com linha de
  48 a 56px e marcador de 26px (círculo `success` com check = pronto, anel de
  2px `success` com o número = em andamento, anel de 2px cinza com o número =
  pendente; passo em andamento com fundo `accent-soft`); campo de valor em
  lista com 124×44, raio 10, 16/700 à direita; rodapé de passo com resumo (rótulo
  12px, valor 18/800) e botão primário.
- Tokens existentes; verde como única cor de ação; ícones só de `lucide-react`;
  sem emoji; alvos de 44px; campos em 16px.
- O histórico do painel de lançar e dos cabeçalhos (PRs #188 e #189) não muda.
- Sem `any`. Arquivo até 500 linhas, função curta, sem prop drilling novo.
- TDD: o teste falha antes da mudança de produção.
- Um commit por tarefa. Fluxo: `git add <arquivos>` →
  `pnpm exec prettier --write <arquivos>` → `git add <arquivos>` →
  `CHANGED_FILES="$(git diff --cached --name-only)" pnpm quality` →
  `git commit`. Nunca `git add -A` nem `--no-verify`.
- Cada tarefa acrescenta uma linha ao Diário de `docs/nova-ui/README.md`; as
  caixas "Planejar com os quatro passos e a sobra do plano" e "Passos 1 a 3
  sobre os modelos de lançamento existentes" são marcadas nas tarefas que as
  concluem.

## Endereços

| Endereço                       | Tela                       | Origem do voltar    |
| ------------------------------ | -------------------------- | ------------------- |
| `/planejar`                    | Planejar (plano do mês)    | —                   |
| `/planejar/passo/receitas`     | Passo 1 · Receitas         | `CAMINHOS.planejar` |
| `/planejar/passo/contas-fixas` | Passo 2 · Contas fixas     | `CAMINHOS.planejar` |
| `/planejar/passo/cofrinhos`    | Passo 3 · Cofrinhos        | `CAMINHOS.planejar` |
| `/planejar/contas`             | redireciona para o passo 2 | —                   |

O mês vem da tela Planejar: os passos recebem `?mes=AAAA-MM` no endereço (sem
o parâmetro, o mês corrente; mês inválido, o mês corrente). As telas de passo
são de fluxo: sem barra inferior, como no roteiro. O passo 4 (lazer) é do
próximo PR: nesta entrega a linha dele aparece no plano, com a situação, mas
ainda não navega.

## Decisões deste PR

| Assunto                 | Regra                                                                                                                                                                                                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Passo pronto            | Passos 1 a 3: todos os itens lançados (`lancados === quantidade`, e passo sem itens conta como pronto). Passo 4: todas as pessoas com liberação no mês                                                                                                     |
| Passo em andamento      | O primeiro passo não pronto, na ordem 1 a 4                                                                                                                                                                                                                |
| Botão primário do plano | "Continuar em <passo>" para o passo em andamento (o passo 4 só a partir do próximo PR); com tudo pronto, sem botão                                                                                                                                         |
| Mês passado             | Planejar e passos mostram o plano, só leitura: sem campos nem botão de lançar                                                                                                                                                                              |
| Campo de valor do passo | Vazio, com o valor padrão do modelo como `placeholder`; lança só os campos preenchidos com valor maior que zero                                                                                                                                            |
| Lançar                  | `POST /api/templates-transacao/aplicar` com o mês do passo e os itens preenchidos, com `Idempotency-Key`; no sucesso recarrega o plano, sinaliza a mudança para o Extrato e mostra o aviso "N contas lançadas"; na falha mantém os valores e mostra o erro |
| "Já lançadas"           | Linha compacta de 44px com check, nome e valor lançado; não abre edição neste PR (a resposta do plano não traz o id do lançamento)                                                                                                                         |
| Modelos                 | Cada passo tem a ação "Gerenciar modelos" no cabeçalho, que abre o gerenciador de modelos que já existe                                                                                                                                                    |
| Sobra                   | O valor de `sobra` da API; negativa em `danger`                                                                                                                                                                                                            |

## Review Focus

1. **Lançar duas vezes rápido:** grava um lote só (botão travado durante a
   gravação e chave de idempotência por envio).
2. **Trocar de mês no Planejar e abrir um passo:** o passo lança no mês
   escolhido, não no corrente.
3. **Família sem modelos de um tipo:** o passo aparece pronto, com uma mensagem
   para criar modelos, sem quebrar o plano.
4. **Falha ao lançar:** os valores digitados continuam nos campos.
5. **Link antigo `/planejar/contas`:** chega ao passo 2 sem sair do app.

---

### Task 1: Serviço e hook do plano do mês

**Files:**

- Create: `apps/web/src/services/plano-mes.service.ts` (e o teste), seguindo o
  padrão de `core-financeiro.service.ts`
- Create: `apps/web/src/hooks/use-plano-mes.ts` (e o teste)
- Create: `apps/web/src/utils/plano-mes.ts` (e o teste): `situacaoDosPassos`

**Interfaces:**

- `planoMesService.obter(mes: string, familiaId: string): Promise<PlanoMes>`.
- `usePlanoMes(familiaId: string, mes: string): { plano: PlanoMes | null; carregando: boolean; erro: string | null; recarregar(): void }`
  — recarrega quando a `versao` da store de transações muda; resposta de um mês
  anterior que chega depois não substitui a do mês atual.
- `situacaoDosPassos(plano: PlanoMes): Array<{ passo: 1 | 2 | 3 | 4; estado: 'pronto' | 'andamento' | 'pendente' }>`.

- [ ] **Step 1: Escrever os testes que falham:** o serviço chama a rota com o
      mês e o cabeçalho da família; o hook carrega, recarrega com a `versao`,
      descarta resposta fora de ordem e expõe o erro; `situacaoDosPassos` para
      tudo pendente, passo 1 pronto, passo vazio, tudo pronto e passo 4 sem
      pessoas.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(web): serviço e hook do plano do mês`.

### Task 2: Planejar como plano do mês

**Files:**

- Modify: `apps/web/src/pages/planejar-page.tsx` (e o teste),
  `apps/web/src/hooks/use-planejar.ts` (o que deixar de ser usado sai)
- Create: `apps/web/src/components/plano/passo-do-plano.tsx` (e o teste)

- [ ] **Step 1: Escrever os testes que falham:** cabeçalho de aba com a pílula
      de mês; cartão do plano como conta de subtrair (Receitas em verde com o
      subtotal; Contas fixas, Cofrinhos e Lazer de cada um com "−" e subtotal;
      o subtotal do lazer é a soma dos direitos), cada linha com marcador no
      estado certo e situação ("3 de 5 lançadas"; no lazer, "1 de 2
      liberados"); linha divisória e "Sobra do plano" em 26/800 (negativa em
      `danger`); pendência em `warning` quando falta algo ("Ainda faltam 2
      contas fixas para lançar"); botão "Continuar em …" para o passo em
      andamento, levando ao passo com o mês no endereço; "Acompanhar" com as
      faturas e os limites de hoje; mês passado sem botão; estados de
      carregando e de erro com "Tentar de novo".
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar** a suíte do Web inteira.
- [ ] **Step 5: Marcar** a caixa "Planejar com os quatro passos e a sobra do
      plano".
- [ ] **Step 6: Commit** `feat(web): Planejar como plano do mês em quatro passos`.

### Task 3: Telas dos passos 1 a 3

**Files:**

- Create: `apps/web/src/pages/passo-do-plano-page.tsx` (uma página para os três
  passos, recebendo qual pelo endereço) e o teste;
  `apps/web/src/components/plano/cabecalho-de-passo.tsx`,
  `campo-de-valor-em-lista.tsx`, `rodape-de-passo.tsx` e os testes
- Modify: `apps/web/src/routes/caminhos.ts` (endereços novos e `caminhoDoPasso`),
  `apps/web/src/routes/app-rotas.tsx` / `telas-logadas.tsx` (rotas novas,
  redirecionamento de `/planejar/contas`, telas sem barra inferior),
  `apps/web/src/components/sidebar.tsx` (o item "Contas do mês" vai para o
  passo 2)
- Delete: `apps/web/src/pages/lancamentos-page.tsx`, `lancamentos-resumo.tsx` e
  o que mais ficar sem uso (o knip reprova sobra), mantendo o gerenciador de
  modelos

- [ ] **Step 1: Escrever os testes que falham:** para cada passo, o título, "Passo
      N de 4" e os segmentos; "Faltam lançar em novembro" com a contagem e uma
      linha por item pendente (nome como rótulo do campo, placeholder com o
      valor padrão); "Já lançadas" com contagem, total e as linhas; rodapé com
      "N contas preenchidas", a soma e o botão "Lançar" desabilitado sem campo
      preenchido; lançar envia o mês do endereço e só os preenchidos, trava o
      botão durante a gravação, no sucesso recarrega, sinaliza a mudança e
      mostra o aviso, na falha mantém os valores com o erro; mês passado só
      leitura; passo sem modelos com a mensagem e "Gerenciar modelos"; o
      endereço antigo `/planejar/contas` chega ao passo 2; o voltar de link
      direto vai para `/planejar`; a barra inferior não aparece nas telas de
      passo.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar** a suíte do Web inteira.
- [ ] **Step 5: Marcar** a caixa "Passos 1 a 3 sobre os modelos de lançamento
      existentes".
- [ ] **Step 6: Commit** `feat(web): passos 1 a 3 do plano do mês sobre os modelos`.

### Task 4: Testes E2E

**Files:**

- Modify: os specs de `apps/e2e/tests/` que usem a tela "Contas do mês" ou
  `/planejar/contas` (listar com `grep`); criar `apps/e2e/tests/plano-mes.spec.ts`

- [ ] **Step 1: Escrever o spec novo:** criar modelos de receita e de conta fixa
      pela API, abrir o Planejar, seguir "Continuar em …", preencher e lançar
      no passo, voltar e ver o passo pronto e a sobra atualizada.
- [ ] **Step 2: Ajustar os specs antigos** que dependiam da tela removida.
- [ ] **Step 3: Não rodar o Playwright.** Quem valida roda.
- [ ] **Step 4: Commit** `test(e2e): plano do mês e passos de lançamento`.

### Task 5: Validação no navegador (quem valida)

Em 390×844, no ambiente isolado, com uma família de duas pessoas, modelos dos
três tipos (parte já lançada) e direito de lazer definido pela API: números do
plano e da sobra contra a API e contra contas à mão; marcadores e botão
"Continuar"; lançar num passo e ver o plano atualizar; mês passado só leitura;
medidas do sistema visual; `/planejar/contas` antigo; histórico; suíte E2E
inteira.
