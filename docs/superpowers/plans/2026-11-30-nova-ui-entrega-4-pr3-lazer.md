# Nova UI — Entrega 4, PR 3 (passo 4 e "Lazer de quem"): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o passo 4 do plano do mês (Lazer de cada um) ganha tela: por pessoa,
o direito, o lazer descontado da fatura que vence no mês (com as compras) e o
disponível; "Confirmar lazer" libera, e cada pessoa liberada pode refazer ou
desfazer. O Lançar pergunta "Lazer de quem" quando a categoria é a de lazer e
diz em que mês o gasto desconta; o Extrato mostra de quem é o gasto de lazer.

**Architecture:** o Web consome as rotas do PR #198 (`PUT
/plano-mes/direito-lazer/:usuarioId`, `POST /plano-mes/lazer`, `DELETE
/plano-mes/lazer/:usuarioId?mes=`) pelo `planoMesService`. Duas mudanças fora do
Web, pequenas e necessárias: a lista de categorias passa a devolver `papel`
(decisão 33: a categoria de lazer é marcada por papel, não pelo nome) e as
regras de mês de referência e de vencimento da fatura vão para
`packages/types`, para o Web e a API usarem a mesma função
(`.claude/rules/code-style.md`, "Duplicação de código").

**Tech Stack:** React 19, `react-router` 7, Zustand, Tailwind 3,
`lucide-react`, Vitest + Testing Library, Fastify + Zod (rota de categorias),
Playwright (E2E).

**Spec:** `docs/superpowers/specs/2026-11-17-nova-ui-entrega-4-design.md`
(Objetivos 3 e 4, "Telas", "Riscos"). Roteiro: seções "Passo 4 · Lazer de cada
um", "Lançar" e "Extrato" de `docs/nova-ui/telas.md`. Medidas: "Sistema visual"
de `docs/nova-ui/README.md` (Cabeçalho de passo, Cartão, Número principal, Chip,
Rodapé de passo, Aviso, Linha de lançamento).

## Global Constraints

- Diferente do PR 2, este PR toca `packages/types` e a API (só a resposta de
  categorias e a mudança de lugar das regras de mês). Depois de alterar
  `packages/types/src`, rodar `pnpm --filter @nossagrana/types build` antes dos
  testes de `api` e `web`.
- O `familiaId` vem da sessão. Valores somados em centavos inteiros
  (`utils/valor-monetario.ts`); meses `AAAA-MM` e datas `AAAA-MM-DD` sem
  conversão de fuso.
- Tokens existentes; verde como única cor de ação; vermelho só para alerta e
  exclusão; ícones só de `lucide-react`; sem emoji; alvos de 44px; campos em
  16px; confirmação em painel do app, nunca `window.confirm`.
- O histórico do painel de lançar e dos cabeçalhos não muda.
- Sem `any`. Arquivo até 500 linhas, função curta, sem prop drilling novo
  (estado compartilhado em Zustand).
- TDD: o teste falha antes da mudança de produção.
- Um commit por tarefa. Fluxo: `git add <arquivos>` →
  `pnpm exec prettier --write <arquivos>` → `git add <arquivos>` →
  `CHANGED_FILES="$(git diff --cached --name-only)" pnpm quality` →
  `git commit`. Nunca `git add -A` nem `--no-verify`.
- Cada tarefa acrescenta uma linha ao Diário de `docs/nova-ui/README.md`; as
  caixas "Passo 4: lazer de cada um" e "Lançar: 'Lazer de quem' e aviso do mês
  em que desconta" são marcadas nas tarefas que as concluem.

## Endereços

| Endereço                | Tela                       | Origem do voltar    |
| ----------------------- | -------------------------- | ------------------- |
| `/planejar/passo/lazer` | Passo 4 · Lazer de cada um | `CAMINHOS.planejar` |

Recebe `?mes=AAAA-MM` como os passos 1 a 3 (sem o parâmetro ou inválido, o mês
corrente). Tela de fluxo, sem barra inferior. O passo 4 **não** entra em
`PASSOS_POR_CHAVE`/`PASSOS_DO_PLANO` (que alimentam as telas 1 a 3): tem página
própria. `caminhoDoPasso` e `ehChaveDoPasso` (cujo comentário hoje exclui o
lazer) passam a reconhecê-lo.

## Decisões deste PR

| Assunto                        | Regra                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mês que escreve                | Só o mês corrente libera, refaz, desfaz e edita direito pela tela. Qualquer outro mês (passado **ou o seguinte**, que o Planejar alcança) é só leitura: sem rodapé de confirmar, sem Refazer/Desfazer, com a frase "Só o mês corrente pode liberar o lazer". A API responderia 409 `MES_FECHADO_PARA_LAZER`                                                                                                                                                  |
| Quem pode o quê                | Comportamento atual da API: qualquer membro libera, refaz e desfaz; só admin edita o direito (o botão de editar só aparece para admin). Continua na lista de decisões pendentes do Checkpoint                                                                                                                                                                                                                                                                |
| "Total a liberar"              | Soma dos disponíveis de quem ainda não tem liberação no mês, inclusive quem tem disponível zero (a liberação é gravada sem despesa, e é ela que deixa o passo pronto). "Confirmar lazer" envia essas pessoas em um `POST /plano-mes/lazer`; com todos liberados, o rodapé some                                                                                                                                                                               |
| Liberado                       | O cartão mostra "Liberado em 17/11" (data de `liberadoEm` em São Paulo) com o valor liberado e os botões "Refazer" e "Desfazer"                                                                                                                                                                                                                                                                                                                              |
| Liberado diferente do atual    | Se `liberacao.direito` ou `liberacao.desconto` diferem do direito e do desconto atuais, o cartão diz "O valor mudou desde a liberação: agora R$ X" em `warning`. "Refazer" envia só aquela pessoa no `POST` (a API trata como refazer)                                                                                                                                                                                                                       |
| Desfazer                       | Painel do app "Desfazer o lazer de <nome>?" com o valor, Cancelar (foco inicial) e Desfazer (`danger`); `useArmadilhaDeFoco` como na confirmação de exclusão                                                                                                                                                                                                                                                                                                 |
| Excedente                      | `excedente > 0`: "O cartão passou R$ X do direito" em `warning` no cartão da pessoa; disponível mostra R$ 0,00                                                                                                                                                                                                                                                                                                                                               |
| Cartão sem dias                | `cartoesSemDias` não vazio: aviso no topo "O cartão <nome> está sem dia de fechamento ou de vencimento: as compras dele contam no próprio mês", com link para Métodos de pagamento                                                                                                                                                                                                                                                                           |
| Sem categoria de lazer         | `categoriaLazerConfigurada: false`: aviso "A família não tem uma categoria de Lazer ativa" e "Confirmar lazer" desabilitado com o motivo por `aria-describedby`                                                                                                                                                                                                                                                                                              |
| Rótulo da fatura               | Uma fatura (todas as compras da pessoa de um cartão, ou nenhuma compra e a família com um só cartão de crédito com dias): "Lazer na fatura que vence em 05/11". Mais de um cartão: "Lazer nas faturas que vencem em novembro", com o cartão em cada compra. Sem compras: o valor "nenhum"                                                                                                                                                                    |
| Editar direito                 | Botão (44×44, ícone `Pencil`, nome acessível "Editar direito de <nome>") abre um painel de baixo para cima com o campo de valor (16px, decimal pt-BR) e "Salvar"; `PUT` e recarga do plano. Valor inválido trava o botão com a mensagem ligada ao campo                                                                                                                                                                                                      |
| Escritas                       | Liberar e refazer com `Idempotency-Key` por envio e botão travado por `ref` (como `useLancarDoPasso`); toda escrita bem-sucedida sinaliza `versao` da store de transações (o Extrato e o plano recarregam). Falha mostra o erro e mantém a tela                                                                                                                                                                                                              |
| Membros e admin                | Uma store por família (`membros.store.ts`) com a lista de `GET /api/familias/:id/membros` (nome e `role`), buscada uma vez por família e zerada em `limparDadosDaFamilia`. "Sou admin" = o `role` do usuário logado nessa lista                                                                                                                                                                                                                              |
| "Lazer de quem" no Lançar      | Só em despesa cuja categoria tem `papel === 'lazer'`. Chips: cada membro atual (o usuário logado primeiro, como "Eu") e "Da família". Lançamento novo: "Eu" marcado. Edição: o dono gravado; dono nulo e não da família = quem registrou (`usuarioRegistrouId`)                                                                                                                                                                                              |
| O que o Lançar envia           | Novo: `lazerDeUsuarioId` ou `lazerDaFamilia: true` só quando a categoria é a de lazer. Edição (`PATCH`): os campos de lazer só se o usuário mudou o chip (mandar o id de quem registrou criaria um dono novo, e se ele saiu da família a API responde 422); trocar para categoria que não é lazer envia `lazerDeUsuarioId: null` e `lazerDaFamilia: false` só se havia dono gravado                                                                          |
| Nota do Lançar                 | Categoria de lazer + cartão de crédito com os dois dias: "Entra na fatura que vence em 05/12 e desconta R$ 60,00 do lazer de Leo em dezembro" (parcelado: o valor da primeira parcela e "a primeira parcela entra…"). "Da família": "Entra na fatura que vence em 05/12 e não desconta do lazer de ninguém". Cartão sem dias: "desconta no mês de referência". Sem cartão: "Lazer fora do cartão sai da conta de lazer de cada um e não precisa ser lançado" |
| Regras de mês                  | `calcularMesReferencia`, `mesDeVencimento`, `proximoMes` e `mesAnterior` mudam para `packages/types/src/mes-referencia.ts`, com o teste; a API importa de `@nossagrana/types` (sem re-export no arquivo antigo). O Web chama com uma data `AAAA-MM-DD` construída em UTC (`new Date('2026-11-30T00:00:00Z')`), coberta por teste de virada de mês e de ano                                                                                                   |
| Despesa da liberação no Lançar | Editar ou excluir a despesa criada pela liberação responde 409 `LANCAMENTO_DE_LIBERACAO_LAZER`: o painel mostra "Este é o lazer liberado no plano do mês. Refaça ou desfaça no passo 4." com o link para `/planejar/passo/lazer?mes=`                                                                                                                                                                                                                        |
| Extrato                        | Linha de despesa de lazer acrescenta ao metadado "Lazer de <nome>" ou "Lazer da família" (dono nulo: quem registrou). Nome de quem saiu da família: "Lazer de ex-membro"                                                                                                                                                                                                                                                                                     |

## Review Focus

1. **Confirmar duas vezes rápido:** um `POST` só (botão travado e chave de
   idempotência por envio); a API já impede a segunda despesa.
2. **Mês seguinte no Planejar:** o passo 4 abre só leitura, sem botão que dê 409.
3. **Edição de lançamento antigo de lazer:** salvar sem mexer em "Lazer de quem"
   não envia os campos de lazer.
4. **Nota do mês:** fecha 25, vence 5: compra em 26/11 no cartão "vence em
   05/01" e desconta em janeiro; compra em 20/11, "vence em 05/12", dezembro.
   Cartão com vencimento depois do fechamento: o próprio mês de referência.
   Virada de ano.
5. **Família com mais de um membro:** o cartão de cada pessoa só mostra as
   compras dela; "Da família" não aparece em ninguém.
6. **Trocar de família:** a lista de membros e os chips não ficam com as pessoas
   da família anterior.

---

### Task 1: `papel` da categoria e regras de mês em `packages/types`

**Files:**

- Modify: `packages/types/src/index.ts` (`papel: z.enum(['lazer']).nullable()`
  na categoria da lista e nas respostas de criar e atualizar, se a rota as
  devolve), a rota e o schema de `apps/api/src/modules/categoria/` se preciso,
  com teste de rota (`categoria.http.test.ts` ou o equivalente) que confirma
  `papel` na resposta
- Create: `packages/types/src/mes-referencia.ts` (e o teste, movido de
  `apps/api/src/modules/transacao/mes-referencia.service.test.ts`)
- Delete: `apps/api/src/modules/transacao/mes-referencia.service.ts` e o teste
- Modify: os imports da API (`grep -rln "mes-referencia.service" apps/api/src`:
  `transacao.service.ts`, `transacao.plano-registro.ts`, `plano-mes.service.ts`,
  `plano-mes.liberacao.service.ts`, `plano-mes.lazer.ts`) e as fábricas e
  fixtures de categoria do Web que quebrarem no type-check (`grep -rn "criadoPor"
apps/web/src`)

- [ ] **Step 1: Escrever os testes que falham:** a rota de categorias devolve
      `papel: 'lazer'` na categoria de lazer e `null` nas outras; o teste das
      regras de mês importa de `@nossagrana/types` (mesmos casos de hoje, mais a
      virada de ano em `calcularMesReferencia`).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** e rodar `pnpm --filter @nossagrana/types build`.
- [ ] **Step 4: Rodar e ver passar** as suítes da API e do Web.
- [ ] **Step 5: Commit** `refactor(types): papel da categoria na resposta e regras de mês compartilhadas`.

### Task 2: Serviço do lazer e store de membros

**Files:**

- Modify: `apps/web/src/services/plano-mes.service.ts` (e o teste):
  `definirDireito(usuarioId, valor, familiaId)`,
  `liberarLazer(mes, usuarioIds, familiaId, idempotencyKey)`,
  `desfazerLazer(usuarioId, mes, familiaId)`
- Create: `apps/web/src/stores/membros.store.ts` (e o teste) e o hook
  `useMembrosDaFamilia` (membros, `souAdmin`, carregando, erro)
- Modify: `apps/web/src/stores/limpar-dados-da-familia.ts` (e o teste)

- [ ] **Step 1: Escrever os testes que falham:** as três chamadas com caminho,
      método, corpo, `X-Familia-Id` e `Idempotency-Key`; a store busca uma vez
      por família, não guarda falha, calcula `souAdmin` pelo usuário logado e é
      zerada por `limparDadosDaFamilia`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(web): serviço do lazer do plano e membros da família`.

### Task 3: Tela do passo 4

**Files:**

- Create: `apps/web/src/pages/passo-lazer-page.tsx` (e o teste);
  `apps/web/src/components/plano/cartao-de-lazer.tsx`,
  `painel-de-direito.tsx`, `confirmar-desfazer-lazer.tsx` e os testes;
  `apps/web/src/hooks/use-lazer-do-passo.ts` (liberar, refazer, desfazer,
  definir direito) e o teste
- Modify: `apps/web/src/routes/caminhos.ts`, as rotas (`app-rotas.tsx` /
  `telas-logadas.tsx`, tela de fluxo sem barra), `components/plano/passos.ts`
  (`ehChaveDoPasso`), `cartao-do-plano.tsx` / `planejar-page.tsx` (a linha 4
  navega e "Continuar no lazer" aparece para o passo 4 em andamento, no mês
  corrente)

- [ ] **Step 1: Escrever os testes que falham:** cabeçalho "Lazer de cada um",
      "Passo 4 de 4" e segmentos; frase de regra com o mês; um cartão por pessoa
      (avatar com a inicial, nome, "Disponível em novembro" em 26/800, "Direito
      do mês", rótulo da fatura no singular e no plural, compras em sublinhas,
      "nenhum"); excedente; aviso de cartão sem dias; sem categoria de lazer;
      editar direito só para admin, com o painel e o `PUT`; "Total a liberar"
      com quem não tem liberação (inclui disponível zero) e "Confirmar lazer"
      enviando esses ids, travado durante a gravação, com uma chave por envio;
      liberado com "Liberado em", Refazer (só a pessoa) e Desfazer (painel com
      Cancelar focado; Escape cancela); aviso de valor mudado; mês passado e mês
      seguinte só leitura; carregando e erro com "Tentar de novo"; no Planejar,
      a linha 4 navega e "Continuar no lazer" leva ao passo com o mês.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar** a suíte do Web inteira.
- [ ] **Step 5: Marcar** a caixa "Passo 4: lazer de cada um".
- [ ] **Step 6: Commit** `feat(web): passo 4 do plano do mês, lazer de cada um`.

### Task 4: "Lazer de quem" e nota do mês no Lançar

**Files:**

- Create: `apps/web/src/components/lancar/chips-de-lazer.tsx`,
  `nota-do-lazer.tsx` e os testes; `apps/web/src/utils/mes-do-lazer.ts` (e o
  teste: a data e o cartão viram fatura e mês que desconta, usando as funções de
  `@nossagrana/types`)
- Modify: `hooks/use-formulario-lancamento.ts` (campo do dono do lazer e se foi
  mexido), `campos-do-lancamento.tsx`, `hooks/use-gravacao.ts` /
  `use-lancamento.ts` (o que enviar, a mensagem do 409
  `LANCAMENTO_DE_LIBERACAO_LAZER` ao salvar e ao excluir),
  `components/lancar/tipos-lancar.ts` (`TransacaoParaEditar` com
  `lazerDeUsuarioId`, `lazerDaFamilia`, `usuarioRegistrouId`)

- [ ] **Step 1: Escrever os testes que falham:** os chips aparecem só com
      despesa na categoria de papel lazer (não pelo nome); novo marca "Eu";
      edição marca o dono, "Da família" ou quem registrou; o corpo do `POST` e
      do `PATCH` segue a tabela "O que o Lançar envia"; as notas dos casos do
      Review Focus 4 (inclusive parcelado e "Da família") e sem cartão; o 409
      mostra a mensagem com o link ao passo 4.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar** a suíte do Web inteira.
- [ ] **Step 5: Marcar** a caixa "Lançar: 'Lazer de quem' e aviso do mês em que
      desconta".
- [ ] **Step 6: Commit** `feat(web): lazer de quem e mês do desconto no Lançar`.

### Task 5: De quem é o lazer no Extrato

**Files:**

- Modify: a linha do Extrato e `extrato-contexto.ts` (nome do membro pela store
  de membros), com os testes

- [ ] **Step 1: Escrever os testes que falham:** "Lazer de Leo", "Lazer da
      família", dono nulo = quem registrou, ex-membro, e nada em despesa que não
      é de lazer; o nome acessível da linha inclui o metadado.
- [ ] **Step 2 a 4:** ver falhar, implementar, ver passar.
- [ ] **Step 5: Commit** `feat(web): extrato mostra de quem é o gasto de lazer`.

### Task 6: Testes E2E

**Files:**

- Modify: `apps/e2e/tests/plano-mes.spec.ts` e `apps/e2e/helpers/api-client.ts`
  (definir direito, lançar despesa de lazer no cartão)

Um membro só, para caber no ritmo (cadastro e aprovação de um segundo membro
custam requisições do limite de 3 cadastros por minuto). O cenário de duas
pessoas e dois cartões fica para a validação no navegador.

- [ ] **Step 1: Escrever:** definir direito pela tela (admin), lançar pelo
      Lançar uma despesa de lazer no cartão com "Eu" e outra com "Da família",
      abrir o passo 4 e conferir desconto e disponível (só a primeira desconta),
      confirmar, ver "Liberado em" e o passo pronto no Planejar, refazer depois
      de mudar o direito e desfazer.
- [ ] **Step 2: Não rodar o Playwright.** Quem valida roda.
- [ ] **Step 3: Commit** `test(e2e): passo 4 do plano do mês e lazer de quem`.

### Task 7: Validação (quem valida)

Em 390×844, no ambiente isolado, com uma família de duas pessoas (admin e
membro), dois cartões (fecha 25 e vence 5; fecha 5 e vence 15), compras de
lazer de cada pessoa nos dois cartões em datas antes e depois do fechamento, uma
"da família" e uma no Pix:

- desconto, disponível, excedente, "Total a liberar" e sobra do plano contra uma
  conta feita à mão e contra a API;
- confirmar, refazer depois de mudar o direito, desfazer; o Extrato e o plano
  atualizam; o membro não vê o botão de editar direito;
- mês seguinte e mês passado só leitura;
- Lançar: chips, notas (casos do Review Focus 4), edição de lançamento antigo
  sem mexer no lazer (conferir o corpo do `PATCH`), 409 da despesa liberada;
- medidas do sistema visual, foco e Escape dos painéis;
- suíte E2E inteira (~16 min).
