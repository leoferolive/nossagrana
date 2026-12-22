# Nova UI do NossaGrana

Redesenho mobile-first do frontend (`apps/web`). Este é o arquivo central: guarda a
direção fechada com o usuário e o **checkpoint** do que já foi feito. Toda sessão
retoma o trabalho por aqui.

## Como retomar

1. Leia este arquivo inteiro. Pronto quando você souber dizer qual é a próxima
   tarefa aberta no [Checkpoint](#checkpoint).
2. Trabalhe na entrega em andamento, na ordem das tarefas. Uma entrega só começa
   com um desenho curto aprovado pelo usuário e um plano, ambos em
   `docs/superpowers/` (`specs/` e `plans/`), e o código vai numa branch própria.
3. Antes de construir ou alterar uma tela, leia a seção dela em
   [`telas.md`](telas.md). Ao tocar em um arquivo citado na auditoria, leia
   [`auditoria.md`](auditoria.md).
4. Valide em 390×844 com o `agent-browser`, usando o
   [ambiente isolado](#ambiente-para-validar-no-navegador).
5. Feche a tarefa: marque a caixa no Checkpoint, acrescente uma linha ao
   [Diário](#diário) e registre decisão nova em
   [Decisões fechadas](#decisões-fechadas). Pronto quando a caixa está marcada, o
   diário tem a linha e `pnpm quality` passou.

As decisões desta página mudam só com o aval do usuário. Dúvida que muda o que
será construído vira item em [Perguntas em aberto](#perguntas-em-aberto).

## Checkpoint

**Estado em 2026-11-30:** Entregas 1, 2, 3 e 4 concluídas. A Entrega 4 saiu em
quatro PRs, todos mergeados e em dev (v1.0.71): backend do plano do mês (#198),
Planejar com os passos 1 a 3 (#201), passo 4 com "Lazer de quem" no Lançar (#202)
e o Início novo (#203). **Próximo passo:** escolher com o usuário o próximo item
de [Depois (sem data)](#depois-sem-data); uma entrega nova começa por um desenho
curto aprovado.

Decisões pendentes com o usuário:

- Hoje qualquer membro da família pode liberar e desfazer o lazer de todos; só o
  direito é restrito a admin.
- O cabeçalho de passo pinta cada segmento pelo estado do passo; o passo aberto
  não se destaca quando já está pronto.

Cada PR segue este fluxo: um subagente desenvolve, outro testa
e valida, outro revisa e abre o PR; com o review do Codex sem pendências e o CI
verde, o PR é mergeado e vai para dev.

### Descoberta

- [x] 2026-11-14 — Auditoria mobile de 18 das 19 telas (resultado em `auditoria.md`)
- [x] 2026-11-15 — Três propostas visuais comparadas (A, B e C)
- [x] 2026-11-15 — Direção escolhida: estrutura da A com a paleta clara da B
- [x] 2026-11-15 — Rotina mensal da família levantada e regra do lazer confirmada
- [x] 2026-11-15 — Ordem das entregas confirmada: 1 → 2 → 3 → 4 (escolha
      delegada pelo usuário)

### Entrega 1 — Base e tema claro

Sai em dois PRs em sequência: correções (as cinco primeiras tarefas) e base
visual (as demais). Desenho em
[`2026-11-15-nova-ui-entrega-1-design.md`](../superpowers/specs/2026-11-15-nova-ui-entrega-1-design.md).

- [x] 2026-11-15 — Desenho da Entrega 1 aprovado pelo usuário
- [x] 2026-11-15 — Data padrão do lançamento em horário local
- [x] 2026-11-15 — Primeira parcela com o valor da parcela, corrigindo também
      os parcelamentos já gravados
- [x] 2026-11-15 — "Vigente desde" do orçamento no mês certo
- [x] 2026-11-15 — Gráfico de pizza com uma única categoria
- [x] 2026-11-15 — Acentos nas categorias padrão e nos textos
- [x] 2026-11-15 — Tokens com os valores novos e os tokens adicionais
- [x] 2026-11-15 — Manrope carregada pelo próprio app
- [x] 2026-11-15 — Fundo do `body`, `theme-color` e manifest na paleta nova
- [x] 2026-11-15 — Altura do shell sem rolagem fantasma
- [x] 2026-11-15 — Área segura do iPhone na barra inferior
- [x] 2026-11-15 — Campos em 16px e alvos de toque com 44px
- [x] 2026-11-15 — Escala de z-index: barra, "+", painel/modal, aviso
- [x] 2026-11-15 — Valores do dashboard sem corte em 390px
- [x] 2026-11-15 — Emojis trocados por ícones lucide

### Entrega 2 — Navegação

Sai em três PRs em sequência: rotas com URL; barra de cinco, Mais, Planejar,
cabeçalhos e tour; E2E. Desenho em
[`2026-11-16-nova-ui-entrega-2-design.md`](../superpowers/specs/2026-11-16-nova-ui-entrega-2-design.md).

- [x] 2026-11-16 — Desenho da Entrega 2 aprovado pelo usuário
- [x] 2026-11-16 — Rotas com URL (voltar do Android, recarregar mantém a tela, link direto)
- [x] 2026-11-16 — Barra de cinco posições com o "+" dentro
- [x] 2026-11-16 — Cabeçalho único de aba e de passo/detalhe
- [x] 2026-11-16 — Tela Mais
- [x] 2026-11-16 — Planejar como entrada para orçamento, cartões, cofrinhos e contas do mês
- [x] 2026-11-16 — Um único tour de boas-vindas
- [x] 2026-11-16 — E2E ajustados à nova navegação (29 passam, 3 em `test.fixme`
      por defeitos do app; como rodar em `apps/e2e/README.md`)

### Entrega 3 — Extrato e Lançar

Sai em três PRs em sequência: correções, Extrato e Lançar. Desenho em
[`2026-11-16-nova-ui-entrega-3-design.md`](../superpowers/specs/2026-11-16-nova-ui-entrega-3-design.md).

- [x] 2026-11-16 — Desenho da Entrega 3 aprovado pelo usuário
- [x] 2026-11-16 — Correções: limite duplicado, membros que não recarregam e erro 500 no
      limite de login
- [x] 2026-11-17 — Extrato em ordem cronológica, agrupado por dia, com total do dia
- [x] 2026-11-17 — Lista do Extrato atualizada logo depois de salvar ou excluir um
      lançamento
- [x] 2026-11-17 — Resumo do período, filtros e busca
- [x] 2026-11-17 — Lançar com valor primeiro e chips de categoria, data e pagamento
- [x] 2026-11-17 — Salvar fixo no rodapé e "Mais opções" para descrição, parcelas e repetição
- [x] 2026-11-17 — Botão de voz visível
- [x] 2026-11-17 — Aviso "lançado" com desfazer e confirmação própria de exclusão

### Entrega 4 — Plano do mês e Início

Sai em quatro PRs em sequência: backend do plano do mês; Planejar com os passos
1 a 3; passo 4 e "Lazer de quem" no Lançar; Início. Desenho em
[`2026-11-17-nova-ui-entrega-4-design.md`](../superpowers/specs/2026-11-17-nova-ui-entrega-4-design.md).

- [x] 2026-11-29 — Desenho da Entrega 4 aprovado pelo usuário
- [x] 2026-11-29 — Backend: direito de lazer por membro
- [x] 2026-11-29 — Backend: de quem é cada gasto de lazer
- [x] 2026-11-29 — Planejar com os quatro passos e a sobra do plano
- [x] 2026-11-29 — Passos 1 a 3 sobre os modelos de lançamento existentes
- [x] 2026-11-30 — Passo 4: lazer de cada um
- [x] 2026-11-30 — Início: saldo, régua do mês, plano, aviso e últimos lançamentos
- [x] 2026-11-30 — Lançar: "Lazer de quem" e aviso do mês em que desconta
- [x] 2026-11-30 — Entrega 4 concluída: #198, #201, #202 e #203 mergeados e em dev
      (`v1.0.71`)

### Depois (sem data)

Telas ainda sem desenho (lista em `telas.md`), desktop, Análises (Relatórios +
Histórico em uma tela) e ícones PNG/maskable do PWA.

Achado na revisão do PR 1, sem relação com a interface: quando a divisão das
parcelas não é exata, a soma fica centavos abaixo do total (R$ 100,00 em 3x soma
R$ 99,99). A sobra deveria ir para a parcela 1.

Defeito do app achado ao ajustar os testes E2E (PR 3 da Entrega 2), ainda sem
correção:

- A API não tem rota para excluir a conta (`DELETE /auth/account`), que os
  testes E2E tentavam usar para limpar os usuários criados.

Pontos menores do PR do Lançar:

- Com o painel aberto, tocar no microfone e usar o voltar do navegador fecha o
  painel, mas deixa a gravação de voz aberta sobre a tela; ela só fecha tocando
  fora, e Escape não fecha.
- Os campos numéricos mostram o valor com ponto ("33.00"), e o Extrato usa
  vírgula.

Pontos menores do PR do Extrato:

- A linha tocada fica com fundo cinza depois do toque.
- A pílula de mês continua navegável durante o erro de carga.
- Salvar com a rede fora fechava o painel sem aviso; corrigido no PR do Lançar.

Pontos menores do PR de correções da Entrega 3:

- As solicitações de entrada pendentes, em Mais › Família, mostram o id do
  usuário em vez do nome.
- A pílula de mês não passa do mês atual, então um limite para o mês seguinte só
  pode ser criado pela API.

Pontos menores que ficaram do PR 2 da Entrega 2 (validação no navegador):

- O detalhe do cofrinho fica a três toques da barra (Planejar › Cofrinhos ›
  cofrinho).
- O seletor de família (`/familias`) não tem botão de voltar.
- No desktop em 1280×800, Perfil e Ajuda ficam abaixo da dobra do menu lateral.
- No Extrato, "Exportar CSV" ocupa uma linha própria.
- Em Planejar, "Contas do mês" mostrava só a quantidade de modelos: o app não
  registrava qual modelo já foi lançado no mês (resolvido na Entrega 4: o plano
  do mês mostra o que já foi lançado e a tela foi substituída pelos passos). A
  linha da fatura mostra os dias de fechamento e vencimento cadastrados, sem
  calcular a data.

Pontos menores que ficaram da Entrega 1 (revisão e validação do PR 2):

- Escape não fecha os modais de cofrinho.
- O mesmo orçamento aparece como 6% no dashboard e 7% na tela de orçamento
  (arredondamentos diferentes).
- Botão desabilitado com texto branco tem contraste entre 2,7:1 e 3,5:1.
- No modal de modelos, os ícones de editar e excluir ficaram afastados da borda
  direita.
- Nas telas de login, cadastro e onboarding, um elemento decorativo deixa o
  `<main>` 40px mais largo que a tela (sem rolagem visível).
- O campo de data nativo mede 48px, e não 44px.
- A área segura só é tratada embaixo; em paisagem, num iPhone com notch, a
  borda lateral pode ficar atrás dele.
- O desktop só foi validado no dashboard, em 1280px.
- A regra de lint contra símbolos reprova "×" usado como multiplicação e não
  pega `{'+ Texto'}` escrito como expressão.
- Os testes de `cores-saida.test.ts` conferem o texto dos arquivos, não a tela.

### Diário

- 2026-11-15 — Arquivo criado com a direção aprovada. Nada implementado.
- 2026-11-15 — O usuário delegou as respostas das perguntas em aberto; ordem das
  entregas, tema, primeira parcela e fonte decididas (decisões 13 a 16). Desenho
  da Entrega 1 escrito, aguardando aprovação.
- 2026-11-15 — Desenho da Entrega 1 aprovado pelo usuário. Plano do PR 1
  (Correções) escrito.
- 2026-11-15 — Data padrão do lançamento passa a usar o dia local
  (`getTodayLocalISO`); os testes do Web rodam com o fuso fixo em São Paulo.
- 2026-11-15 — O pai de um parcelamento passa a valer a parcela; a migration
  `0013_parcela_pai_valor` corrige os já gravados e marca como divergentes os
  snapshots dos meses afetados.
- 2026-11-15 — "Vigente desde" do orçamento e a data fim do aporte recorrente
  do cofrinho deixam de voltar um dia por causa do fuso (`formatMesCurto`,
  `formatDataBR`).
- 2026-11-15 — Gráfico de pizza desenha o anel completo quando há uma única
  categoria e deixa de listar categorias zeradas.
- 2026-11-15 — Categorias padrão com acento (seed e migration
  `0014_categorias_padrao_acentos` para as famílias existentes) e textos de
  cofrinho e onboarding acentuados.
- 2026-11-15 — PR 1 validado no navegador em 390×844 (dashboard, orçamento,
  categorias, cofrinho, extrato e formulário de lançamento). Os specs E2E de
  onboarding, família e transações não serviram de validação: já estão
  desatualizados na `main` (esperam o texto "Como deseja entrar", que não existe
  mais no app, e usam `selectOption` num seletor que deixou de ser `<select>`).
  O acerto fica para a tarefa "E2E ajustados à nova navegação" da Entrega 2.
- 2026-11-15 — PR 1 (#183) revisado por subagente e pelo Codex, sem pendências,
  e mergeado. Plano do PR 2 (Base visual) escrito.
- 2026-11-15 — Paleta clara aplicada nos tokens (tema escuro removido), seis tokens novos (`accent-soft`, `danger-soft`, `warning-soft`, `warning-fill`, `border-strong`, `border-soft`), `shadow-soft` vira anel de 1px e as cores de gráfico passam para `chart-colors.ts`; teste de contraste dos tokens.
- 2026-11-15 — Manrope vem do pacote `@fontsource-variable/manrope` (importada em `main.tsx`), com números tabulares no `body`; só o subconjunto latino entra no precache do service worker (conferido no build: `sw.js` lista o `woff2`).
- 2026-11-15 — `<body>` sem o fundo slate, `theme-color` e manifest em `#F2F4EF`, `viewport-fit=cover`.
- 2026-11-15 — `pb-safe` passa a existir (`spacing.safe`); o `<main>`, o "+" e o rodapé dos painéis de baixo para cima somam `env(safe-area-inset-bottom)`.
- 2026-11-15 — `AppShell` em `h-dvh` com `overflow-hidden` (o `<main>` é a única área que rola); páginas do shell trocam `min-h-screen` por `min-h-full` e as telas de autenticação usam `min-h-dvh`.
- 2026-11-15 — `CAMPO_CLASSES` (16px, 44px de altura, raio 10, anel de foco em `success`) vira a definição única dos 43 campos e do `CustomSelect`; `ALVO_TOQUE_CLASSES` dá 44x44 a fechar de modal, setas do mês, filtros do extrato e editar/desativar em categorias. Medição no navegador fica para a validação.
- 2026-11-15 — Escala nomeada de z-index no Tailwind (`z-barra` 40, `z-lancar` 45, `z-painel` 50, `z-aviso` 60, este só reservado); o "+" passa a ficar abaixo de modais e painéis.
- 2026-11-15 — Dashboard com Saldo em cartão de largura total e Receitas/Despesas em duas colunas abaixo (`grid-cols-2`; no desktop volta a três colunas na ordem antiga); valores com `tabular-nums` e sem `truncate`.
- 2026-11-15 — Emojis e símbolos de texto (✕ ◀ ▶ ← → ↑ ↓ ⚠) viram ícones de `lucide-react` com `aria-hidden`, e o botão que era só símbolo mantém nome acessível; o tour passa a receber ícones; regra `no-restricted-syntax` no ESLint (`eslint.config.mjs`) barra emoji e esses símbolos em texto de interface; o emoji escolhido pelo usuário no cofrinho segue como está.
- 2026-11-16 — Rodada de correção do PR 2 após validação no navegador: regra base de 44px para botão, aba, select e rádio; "+" não cobre mais o fim da rolagem; saída em texto neutro e verde como única cor de ação; o "+" de texto dos botões virou ícone `Plus` (a regra de lint também barra isso).
- 2026-11-16 — Ajustes da revisão do PR 2: selo de variação do dashboard com nome acessível ("subiu/caiu N%"), campo desabilitado e `py-2.5` em `CAMPO_CLASSES`, mês em "Novembro de 2026" e alvo de toque nas setas de Lançamentos, `bg-info/10` no `auth-shell`.
- 2026-11-16 — Campos com 44px de altura (`py-2` em `CAMPO_CLASSES`). PR 2 (#186)
  validado em duas rodadas no navegador (todas as telas e modais em 390×844),
  revisado por subagente e pelo Codex, sem pendências. Entrega 1 concluída.
- 2026-11-16 — PR 2 (#186) mergeado. Desenho da Entrega 2 (Navegação) escrito,
  aguardando aprovação do usuário.
- 2026-11-16 — Desenho da Entrega 2 aprovado pelo usuário (decisões 17 a 23).
  Plano do PR 1 da entrega (Rotas com URL) escrito.
- 2026-11-16 — Entrega 2, PR 1: entra o mapa de endereços das telas em `apps/web/src/routes/caminhos.ts`, com a tradução nos dois sentidos entre os identificadores de tela de hoje e o endereço.
- 2026-11-16 — Entrega 2, PR 1: entra o `react-router` 7 (modo declarativo) e a tela passa a vir do endereço. O `App.tsx` (454 linhas) vira uma casca de 8 linhas; a árvore de rotas fica em `apps/web/src/routes/` e o fluxo de sessão, o lançar e a voz em hooks. As páginas e o `AppShell` seguem com as mesmas propriedades de navegação. Os quatro testes do `App` passam a usar `renderApp` (roteador em memória) com os mesmos cenários.
- 2026-11-16 — Entrega 2, PR 1: guardas de rota (`routes/guardas.tsx`). Sem login, endereço protegido leva a `/entrar` guardando o endereço pedido no `state` da entrada de histórico; depois do login o app volta a ele (só endereço interno: `//` e `/\` são descartados). Sair substitui a entrada do histórico e não deixa a tela deixada como endereço pedido.
- 2026-11-16 — Entrega 2, PR 1: cofrinho e fatura passam a ser identificados pelo endereço (`useParams`/`useSearchParams`); `mes` fora de AAAA-MM vale como ausente (mês corrente) e o nome do cartão vem da store de métodos (`useNomeDoMetodo`). O detalhe do cofrinho ganhou estado de erro e não mostra mais o detalhe guardado de outro cofrinho. Trocar de família num endereço com id leva ao Início.
- 2026-11-16 — Entrega 2, PR 1: o painel de lançar passa a viver no endereço (`?lancar=nova` ou `?lancar=<id>`, hook `usePainelLancar`). Abrir acrescenta um passo ao histórico, então o voltar do navegador fecha só o painel e a tela de baixo não muda; fechar pelo botão desfaz esse passo; link direto ou recarga só removem o parâmetro. Transação em edição que não está em memória (recarga) fecha o painel em vez de abrir vazio.
- 2026-11-16 — Entrega 2, PR 1: `navigateFallbackDenylist` no service worker deixa `/api/` e `/health` fora do retorno de navegação para `index.html` (conferido no build: `dist/sw.js` registra `NavigationRoute` com `denylist:[/^\/api\//,/^\/health/]`). Rotas com URL fechadas; falta a validação no navegador.
- 2026-11-16 — Entrega 2, PR 1, correções após a validação no navegador: o "Voltar" da tela volta uma entrada do histórico (`voltarPara` em `use-navegacao.ts`) e só vai à origem do mapa, substituindo a entrada, quando a tela foi aberta por link direto; recarregar com `?lancar=<id>` desconhecido só remove o parâmetro, sem andar no histórico (idempotente no StrictMode); fatura com erro não mostra o estado vazio.
- 2026-11-16 — Entrega 2, PR 1, segunda correção: depois do login (e em toda guarda) o app vai ao destino substituindo a entrada, para a tela de login não ficar atrás da tela pedida; o "Voltar" da tela decide pela posição no histórico (`idx` do `window.history.state`, em `routes/historico-do-app.ts`) e não pela `key`, que `replace` troca; recarregar com `?lancar=<id>` desconhecido volta uma entrada (uma vez por entrada) em vez de deixar duas telas iguais seguidas.
- 2026-11-16 — Entrega 2, PR 1, correções da revisão de código: encerrar o painel de lançar (X, salvar, excluir, envio que termina, toque duplo) anda no histórico uma só vez por abertura; `usePainelLancar` e a área logada em funções menores; a escolha de família limpa a store de métodos de pagamento, e entradas de cofrinho/fatura guardam a família em que foram abertas (`state.familiaId`), então voltar do navegador a uma delas, já em outra família, vai ao Início.
- 2026-11-16 — Entrega 2, PR 1: `limparDadosDaFamilia` (`stores/limpar-dados-da-familia.ts`) zera as stores globais com dado de família (categorias, cofrinhos, dashboard, métodos, modelos e transações) na escolha de família, ao sair e ao entrar; sessão e websocket ficam de fora. Antes o Início mostrava o cofrinho da família ou conta anterior até a nova resposta chegar.
- 2026-11-16 — Entrega 2, PR 1, achado do Codex: o rascunho de voz agora é descartado sempre que o painel de lançar passa a fechado (inclusive pelo voltar do histórico), e não só nos callbacks do modal; antes ele sobrescrevia o lançamento seguinte.
- 2026-11-16 — PR 1 da Entrega 2 (#188) mergeado. Plano do PR 2 (barra de cinco,
  Mais, Planejar, cabeçalhos e tour) escrito.
- 2026-11-16 — Entrega 2, PR 2, barra de cinco: `BottomNav` com Início, Extrato, "+", Planejar e Mais (links; `abaDoCaminho` marca a aba também em telas de segundo nível), "+" de 58px dentro da barra em `z-lancar`; o botão flutuante saiu do `AppShell` e o toque longo para voz virou o hook `useToqueLongo`, que agora também solta a marca do toque longo se o dedo sai do botão sem clique (antes o próximo toque era engolido). Reserva do `<main>` passou a 112px mais a área segura.
- 2026-11-16 — Entrega 2, PR 2, cabeçalhos únicos: `CabecalhoAba` (Início, Extrato; título 26/800 que some no desktop, pílula de mês à direita) e `CabecalhoDetalhe` (voltar 44×44 por `voltarPara(origem)`, título 20/800, subtítulo e ação opcionais) substituem os cabeçalhos próprios; `MonthNav` virou a pílula de mês. As páginas deixam de receber `onBack`/`onNavigate`/`onVerDetalhe`/`onVerFatura` e falam com o roteador por `useNavegacao`. `FamilySettingsPage` perdeu o ramo `AuthShell` (a única rota que a monta é `/mais/familia`, sempre dentro da casca). Em Relatórios e Lançamentos do mês a pílula fica numa linha abaixo do cabeçalho, porque no celular não cabe ao lado do título. Início passa a se chamar "Início" no cabeçalho (era "NossaGrana"). Testes de página usam `renderPagina` (`src/test/render-pagina.tsx`).
- 2026-11-16 — Entrega 2, PR 2, tela Mais: `MaisPage` (Análises, Família, Cadastros, Conta, com Sair em `danger`) no lugar de `ConfiguracoesPage`, que foi apagada. Os grupos vivem em `components/grupos-de-mais.ts` e o menu lateral do desktop lê a mesma lista, mais um grupo Planejar (Contas do mês, Limites por categoria, Cofrinhos); o menu e o `AppShell` deixaram de receber `currentScreen`/`onNavigate` (itens viraram links, marcados pelo endereço). Id de tela `configuracoes` virou `mais` e entrou `planejar` em `caminhos.ts`.
- 2026-11-16 — Entrega 2, PR 2, tela Planejar: `PlanejarPage` com Contas do mês, Limites por categoria, uma linha de fatura por cartão de crédito ativo e Cofrinhos; o redirecionamento de `/planejar` para as contas saiu. Resumos por `usePlanejar`, sem chamada nova à API: contas "lançadas" são os modelos cujo nome aparece como descrição de transação do mês (é como a API grava o que "Salvar Lançamentos" cria; não existe marca persistida), limites "estourados" vêm de `getDashboardOrcamento` do mês, o vencimento sai de `vencimentoDaFatura` (vencimento no dia do fechamento ou antes cai no mês seguinte) e cofrinhos "ativos" de `cofrinhoService.listar`. Falha de um resumo deixa só aquela linha sem resumo e mostra um aviso; as linhas navegam sempre.
- 2026-11-16 — Entrega 2, PR 2, tour único: `TourBoasVindas` (quatro passos: Início, Lançar, Planejar, Mais) montado só no Início, com a chave nova `tour-boas-vindas` (`utils/tour.ts`); quem só tem as marcas dos oito tours antigos vê o novo uma vez. Os tours de Extrato, Relatórios, Orçamento, Histórico, Cofrinhos e Perfil saíram (o de Configurações foi junto com a página), e "Rever tutorial", em Ajuda, apaga a marca nova e leva ao Início. Um teste de guarda (`sem-tour-por-tela.test.ts`) impede que outra página volte a montar tour.
- 2026-11-16 — Entrega 2, PR 2, ajuste em Planejar: saíram duas regras que eu tinha inventado. A fatura mostra os dias cadastrados no cartão ("fecha dia X · vence dia Y", só o que existir; `vencimentoDaFatura` foi apagada, a conversão em data é decisão da Entrega 4) e Contas do mês mostra só "M contas no mês", porque a tela Lançamentos do mês não calcula quais modelos já foram lançados (casar transação com modelo pelo nome não é confiável).
- 2026-11-16 — Entrega 2, PR 2, correções da validação no navegador: o "+" agora sobe 28px acima da barra (a coluna dele estava sem altura e o `-top-7` contava a partir do meio da barra; ganhou `self-stretch`); `CabecalhoDetalhe` não corta mais o título (quebra em duas linhas) e Cartões e Pagamentos virou "Métodos de pagamento"; se a lista de famílias falha, quem tem família ativa fica no seletor com aviso (antes ia ao onboarding), e o seletor marca a família "Atual"; Planejar não mostra "0 de 0" em mês sem orçamento e mantém o título da linha em uma linha, com o resumo descendo quando não couber.
- 2026-11-16 — Entrega 2, PR 2, correções da revisão de código: a área logada passou a carimbar a família em toda entrada de histórico com id (fatura aberta por Planejar escapava; os chamadores deixaram de passar `state`), com `semEntradaAnterior` no state para o Voltar de link direto; o aviso de falha da lista de famílias some ao tentar de novo; títulos alinhados à navegação ("Contas do mês", "Limites por categoria") e a Ajuda descreve o "+" da barra; no desktop o título da aba fica na TopBar e o de detalhe no próprio cabeçalho (a TopBar não o repete), e o menu lateral ganhou o link Planejar; nome de cartão comprido quebra linha em Planejar.
- 2026-11-16 — Entrega 2, PR 3: os seis specs do E2E rodam na navegação nova, em 390×844, e a suíte cabe no limite de requisições da API (um login por teste, janela deslizante gravada em arquivo, cerca de 10 minutos, 30 cadastros e 32 logins por execução). Passam 29; três ficam em `test.fixme`, um por defeito do app: o Extrato não atualiza a lista depois de salvar na própria tela (Entrega 3), editar o limite de uma categoria na mesma vigência duplica a categoria na lista de limites e aprovar uma solicitação de entrada não mostra o novo membro sem recarregar. Também anotado: a API não tem rota de exclusão de conta.
- 2026-11-16 — Entrega 3, PR 1, limite de categoria: editar o limite na mesma vigência atualiza a linha existente em vez de encerrar e inserir outra (`atualizarValor` no repositório); em vigência nova o limite anterior continua sendo encerrado e o histórico mostra os dois. A migration `0015_orcamento_vigencia_unica` move as duplicatas exatas já gravadas (mesma família, categoria e `vigencia_inicio`) para `orcamento_categoria_duplicados`, mantendo a mais recente, e cria o índice único `orcamento_categoria_vigencia_uq`; limites de outros meses não são tocados. Uma violação do índice (corrida entre duas requisições) refaz a gravação uma vez, atualizando a linha que a outra criou; vigência já encerrada responde 409 `LIMITE_VIGENCIA_DUPLICADA`. Teste na suíte PostgreSQL.
- 2026-11-16 — Entrega 3, PR 1, tela da família: aprovar uma solicitação recarrega a lista de membros (o novo membro aparece sem recarregar a página); se a recarga falhar, a tela mostra o erro e mantém a lista anterior. Rejeitar só tira a solicitação dos pendentes e não busca os membros de novo.
- 2026-11-16 — Entrega 3, PR 1, limite de requisições: estourar o limite (por exemplo, o do login) devolve 429 com `{ error: { message: "Muitas tentativas. Tente novamente em N segundos.", code: "LIMITE_REQUISICOES" } }` e o cabeçalho `retry-after`, em vez de 500. O `@fastify/rate-limit` 10.3.0 lança o que o `errorResponseBuilder` devolve; ele agora devolve um `ErroComEnvelopeHttp` (`LimiteRequisicoesError`), que o handler central já serializa. `buildApp` ganhou a opção `limiteDeRequisicoes` para os testes ligarem o limite.
- 2026-11-16 — Entrega 3, PR 1, testes E2E: os specs `orcamento` e `familia` rodam sem `test.fixme` (limite sem duplicar e membro novo sem recarregar); a suíte passa a ter 31 testes rodando e 1 em `test.fixme` (o Extrato, da Entrega 3 PR 2).
- 2026-11-16 — Entrega 3, PR 1, ajustes da revisão: pedir um limite com início anterior ao do limite vigente responde 409 `LIMITE_VIGENCIA_ANTERIOR` (mês pedido e início vigente na mensagem) antes de qualquer escrita, em vez de encerrar o vigente e criar uma segunda linha válida no mesmo mês; a leitura do erro do PostgreSQL embrulhado pelo Drizzle (`cause`) virou `encontrarErroPostgres`, em `shared/postgres/`, usada pela tradução de FK composta e pelo índice de vigência.
- 2026-11-16 — Entrega 3, PR 1, sem estado parcial ao trocar o limite vigente: o serviço confere antes de escrever se já existe linha da mesma família e categoria com a vigência pedida (409 `LIMITE_VIGENCIA_DUPLICADA`, caso de linha encerrada deixada pelo defeito antigo) e a troca (encerrar o vigente e inserir o novo) roda numa transação única em `substituirVigente`; se a inserção falhar, o vigente continua aberto. Teste no PostgreSQL.
- 2026-11-17 — Entrega 3, PR 2 (Extrato), cálculo: `utils/extrato.ts` agrupa por dia (do mais recente ao mais antigo), totaliza em centavos inteiros, monta o rótulo do dia ("Hoje · seg, 16 nov") a partir de `getTodayLocalISO` e resume o período, sem converter fuso.
- 2026-11-17 — Entrega 3, PR 2 (Extrato), lista viva: a store de transações ganhou `versao` e `sinalizarMudanca`; `useLancamento` sinaliza depois de registrar, editar e excluir com sucesso (falha não sinaliza) e o Extrato recarrega o mês em silêncio, sem trocar a lista por "Carregando". A resposta de mês ou família que já mudou é descartada, então gravar em outro mês não põe o lançamento na lista errada. O histórico do painel de lançar não mudou. Falha ao gravar segue sem tratamento visual no modal (rejeição sem captura), fora do escopo deste PR.
- 2026-11-17 — Entrega 3, PR 2 (Extrato), ícone de categoria: `IconeCategoria` (38×38, raio 12) escolhe a família pelo nome sem acento (alimentação, saúde, lazer, compras, outros) e as categorias padrão fora delas (moradia, transporte, educação, assinaturas, salário, bônus, investimentos, cofrinho) ganham ícone próprio na família "outros". As dez cores entraram como tokens `cat-*-bg` e `cat-*-ink` (CSS e Tailwind), com teste de contraste de 4,5:1 em `tokens.test.ts`.
- 2026-11-17 — Entrega 3, PR 2 (Extrato), tela: lista por dia do mais recente ao mais antigo (cabeçalho "Hoje · seg, 16 nov" com o total do dia), cartão de resumo (Entradas, Saídas, Saldo), chips Tudo/Saídas/Entradas com `aria-pressed`, busca que abre pelo botão e recebe o foco, menu "Mais ações" com Exportar CSV (mesmo CSV, agora montado por `montarCsv`) e linhas de 52px com ícone de categoria. A tabela do desktop saiu: a mesma lista serve nos dois tamanhos (largura máxima de 48rem no desktop). Estados: carregando, erro com "Tentar de novo" (antes a falha virava lista vazia), mês vazio ("Nenhum lançamento em novembro") e busca sem resultado ("Nada encontrado para 'xyz'"), mais "Nenhuma entrada/saída neste mês" para o filtro de tipo. A linha também diz "Recorrente" no metadado, para não perder o selo da tela antiga; o modal de detalhe sem edição saiu e `onEditarTransacao` passou a obrigatório. O metadado de lazer (de quem é o gasto) fica para a Entrega 4, que traz o dado do backend.
- 2026-11-17 — Entrega 3, PR 2 (Extrato), E2E: `transacoes.spec.ts` sai do `test.fixme` em "lançar com o Extrato aberto atualiza a lista" (agora também confere o resumo do período) e passa a esperar o sinal "−" (U+2212) nas saídas e a mensagem "Nenhum lançamento em <mês>" no mês vazio. Specs não rodados por quem desenvolveu (ambiente isolado em uso); a validação roda `transacoes.spec.ts`.
- 2026-11-17 — Entrega 3, PR 2 (Extrato), correções da revisão: o estado da busca (aberta ou não, e o texto) passa a viver na página, então sobrevive a trocar de mês e a "Tentar de novo" (campo reaberto com o texto, botão "Limpar busca"); a carga do mês só marca a chave como boa no sucesso (`hooks/use-transacoes-do-mes.ts`) e toda falha, inclusive a recarga depois de gravar, mostra o erro com "Tentar de novo" em vez de lista vazia ou velha; menu "Mais ações" fecha com Escape de qualquer elemento do menu, leva o foco ao primeiro item ao abrir e devolve ao botão ao fechar; o nome acessível da linha inclui o metadado; nomes de categoria e forma de pagamento e a ação de abrir descem por um contexto do Extrato (`extrato-contexto.ts`) e não por props; `familiaDaCategoria` deixou de ser exportada.
- 2026-11-17 — Entrega 3, PR 2 (Extrato): o teste de falha de carga sob StrictMode passou a montar o `<StrictMode>` na raiz (opção `strict` do `renderPagina`), porque dentro do roteador o efeito rodava uma vez só e o teste não pegava o defeito. Com a lógica antiga da chave de carga ele falha mostrando "Nenhum lançamento em novembro"; com a correção, mostra "Tentar de novo".
- 2026-11-17 — Entrega 3, PR 3 (Lançar), categorias mais usadas: `categoriasMaisUsadas` conta os lançamentos dos últimos 60 dias (hoje incluído, futuro de fora), só de categorias ativas do tipo, e completa com as primeiras da lista até seis; `useCategoriasMaisUsadas` busca o mês atual e os dois anteriores uma vez por família (a busca fica guardada e `limparDadosDaFamilia` a esquece; falha não fica guardada). `somarDias` em `utils/date.ts` faz a conta de datas com ano, mês e dia numéricos.
- 2026-11-17 — Entrega 3, PR 3 (Lançar), painel novo: `TransacaoModal` virou a composição de partes em `components/lancar/` (valor com microfone, chips de categoria com "Todas", chips de data, chips de pagamento, "Mais opções" e rodapé), com os campos em `useFormularioLancamento`. O painel só monta quando aberto (campos limpos a cada abertura e a busca das categorias mais usadas só roda com ele aberto). O botão fica fixo num rodapé fora da área que rola e o painel usa a altura do `visualViewport` (`useViewportVisivel`), porque o teclado virtual encolhe só ele e o `dvh` deixaria o botão atrás do teclado. Mudanças de comportamento: salvar exige valor maior que zero (antes só a categoria), parcelas só existem com cartão de crédito (trocar para outra forma desfaz o parcelamento), o painel espera a gravação terminar (botão "Salvando...", um envio só) e, se ela falhar, fica aberto com "Não foi possível salvar. Tente de novo."; o "Cancelar" saiu (o X fecha) e o título virou texto só para leitor de tela. O campo de valor é a exceção documentada em `base-visual.test.ts` ao estilo padrão de campo. A confirmação de exclusão ainda é a do navegador, e sai na próxima tarefa.
- 2026-11-17 — Entrega 3, PR 3 (Lançar), aviso e exclusão: `useAvisoStore` guarda o aviso e a contagem de 6 segundos (um aviso novo substitui o anterior), então "Desfazer" continua valendo depois de trocar de tela; `AvisoLancado` fica na área logada, acima da barra (`z-aviso`, 48px, `role="status"`). Depois de lançar, "Despesa lançada" ou "Receita lançada"; "Desfazer" só para lançamento simples (excluir o pai não leva as parcelas nem as repetições, que ficam com `transacao_pai_id` nulo) e exclui exatamente o id devolvido pela API, uma vez só; se falhar, "Não foi possível desfazer". Editar mostra "Alterações salvas" e excluir, "Lançamento excluído", sem desfazer. `limparDadosDaFamilia` fecha o aviso, porque o desfazer pertence à família em que o lançamento foi criado. O `window.confirm` saiu: "Excluir lançamento?" é um painel do app (`z-painel`, acima do de lançar) com nome, valor e os botões Cancelar e Excluir (`danger`); se a exclusão falha, o painel fica aberto com aviso.
- 2026-11-17 — Entrega 3, PR 3 (Lançar), E2E: o passo a passo do painel novo (valor, tipo, chips de categoria com "Todas", data, pagamento, "Mais opções", salvar) foi para `apps/e2e/helpers/lancar.ts`, e os seis cenários de `transacoes.spec.ts` que lançam pela tela passaram a usá-lo; `abrirPainelLancar` e `salvarLancamento` saíram de `navegacao.ts`. Dois cenários novos: lançar uma despesa e desfazer pelo aviso (a linha some do Extrato aberto) e excluir pelo painel de confirmação (com Cancelar antes de confirmar). Specs não rodados por quem desenvolveu (ambiente isolado em uso); a validação roda `transacoes.spec.ts`.
- 2026-11-17 — Entrega 3, PR 3 (Lançar), correções da revisão: o botão de salvar só volta a habilitar na falha (no sucesso fica travado até o painel fechar, porque o voltar do histórico é assíncrono e um toque nessa janela gravava de novo); durante a gravação o X e o fundo ficam desabilitados, e se a gravação falha depois de o painel fechar pelo voltar do navegador (que não dá para bloquear) o erro vira o aviso "Não foi possível salvar"; abrir o painel fecha o aviso de 6 segundos, que ficava por cima dele. `PainelDeLancar` foi dividido (`useDadosDoPainel`, `useGravacao`, `CabecalhoDoPainel`, `CamposDoLancamento`) e o teste do modal, que passava de 500 linhas, virou quatro arquivos por assunto com apoio em `src/test/painel-de-lancar.tsx`; os mocks `as never` deram lugar a fábricas tipadas (`src/test/fabricas-transacao.ts`).
- 2026-11-17 — Entrega 3, PR 3 (Lançar), correção de revisão do Codex: a busca das categorias mais usadas passou a incluir o mês de referência seguinte (mês seguinte, atual e os dois anteriores), porque compra no cartão depois do fechamento tem `mesReferencia` do mês seguinte e a API filtra por ele; o filtro de 60 dias continua pela `data`, e a virada de ano (dezembro para janeiro) está coberta.
- 2026-11-17 — Entrega 3, PR 3 (Lançar), foco do teclado: `useArmadilhaDeFoco` prende Tab e Shift+Tab num painel, trata o Escape e devolve o foco a quem o tinha (ou ao botão indicado, porque o Safari não foca botão no clique). A confirmação "Excluir lançamento?" abre com o foco em "Cancelar", cancela no Escape e deixa o painel de trás inerte (`inert`) enquanto está aberta; ao fechar o foco volta ao botão "Excluir lançamento". O próprio painel de lançar tinha o mesmo problema em relação à tela de trás (`aria-modal` não tira o fundo do Tab): agora também prende o foco, fecha no Escape (não durante a gravação) e devolve o foco a quem o abriu; a lista "Todas" ganhou o mesmo tratamento.
- 2026-11-17 — Entrega 3, PR 3 (Lançar), Escape: `useArmadilhaDeFoco` passou a devolver `{ ref, onKeyDown }` e a tratar Tab e Escape no `onKeyDown` do React (borbulhamento, depois dos filhos), e não num ouvinte nativo que corria antes dos controles internos; com isso o Escape de "Frequência" aberta fechava o painel e descartava o rascunho. O `CustomSelect` aberto consome o Escape (`preventDefault` e `stopPropagation`), e a lista "Todas" e a confirmação de exclusão também: o mais interno consome e o de fora não reage; o segundo Escape fecha o painel.
- 2026-11-17 — Entrega 3, PR 3 (Lançar), forma de pagamento inativa: na edição, a forma de pagamento que o lançamento já tem aparece como chip mesmo desativada ("Nome (inativo)", ou "Forma de pagamento (inativa)" quando a lista só traz as ativas), e tocar nela a desmarca (`metodoPagamentoId: null`); o bloco "Pago com" aparece sempre que houver forma ativa ou essa. A API aceita as duas coisas (`PATCH` mantém o mesmo vínculo inativo e aceita nulo; só vínculo novo ou alterado exige método ativo). Lançamento novo continua sem oferecer forma inativa.
- 2026-11-17 — Entrega 3 concluída: #191, #192 e #193 mergeados e em dev
  (`v1.0.63`).
- 2026-11-17 — O usuário respondeu as duas perguntas do plano do mês (lazer e
  fatura que vence no mês). Desenho da Entrega 4 escrito, aguardando aprovação.
- 2026-11-29 — Desenho da Entrega 4 aprovado pelo usuário (decisões 29 a 35).
  Plano do PR 1 da entrega (backend do plano do mês) escrito.
- 2026-11-29 — Entrega 4, PR 1 (Backend), tarefa 1: regras puras do plano do mês. `mesDeVencimento` (em `mes-referencia.service.ts`) diz em que mês vence a fatura de um mês de referência (vencimento no dia do fechamento ou antes: mês seguinte; depois: o próprio mês; cartão sem os dois dias: o próprio mês); `donoDoLazer`, `disponivelDoLazer` e `sobraDoPlano` (em `modules/plano-mes/plano-mes.regras.ts`) trabalham em centavos inteiros.
- 2026-11-29 — Entrega 4, PR 1 (Backend), tarefa 2: banco do plano do mês. `0016_plano_mes_colunas` acrescenta `usuario_familia.direito_lazer`, `categorias.papel` (índice único parcial: uma categoria de lazer por família), `transacoes.lazer_de_usuario_id`, `lazer_da_familia` e `template_id` (FK composta por família, SET NULL só na coluna do modelo) e a tabela `liberacoes_lazer` (única por família + pessoa + mês). O dono do lazer e a pessoa da liberação referenciam `users`, não `usuario_familia`: remover um membro apaga só o vínculo, e uma FK composta bloquearia a saída (ou, com SET NULL, passaria o gasto dele para quem lançou); ser membro atual é validado na escrita. `0017_categoria_lazer_papel` marca a categoria de despesa "Lazer" ativa de cada família que tem uma só; `0018_template_origem_lancamentos` liga ao modelo os lançamentos do mês corrente que batem exatamente com um único modelo (aporte de cofrinho pelo cofrinho). Família nova marca a "Lazer" padrão com o papel.
- 2026-11-29 — Entrega 4, PR 1 (Backend), tarefa 3: lançamentos com dono do lazer e modelo de origem. `POST` e `PATCH /transacoes` aceitam `lazerDeUsuarioId` e `lazerDaFamilia` (juntos: 400); o dono precisa ser membro atual (`membro` no `ReferenciaOwnershipValidator`, 422 `REFERENCIA_INVALIDA`), exceto o mesmo dono já gravado numa edição; parcelas e repetições herdam o dono; na edição, campo não enviado mantém o gravado, `null` remove o dono e enviar um limpa o outro. A resposta devolve `lazerDeUsuarioId`, `lazerDaFamilia` e `templateId`. O `aplicar` dos modelos grava `templateId` no lançamento e no aporte de cofrinho. Editar ou excluir a despesa de uma liberação de lazer responde 409 `LANCAMENTO_DE_LIBERACAO_LAZER` (consulta injetada no serviço; a tabela de liberações é preenchida na tarefa 5).
- 2026-11-29 — Entrega 4, PR 1 (Backend), tarefa 4: resumo do plano do mês. `GET /api/plano-mes?mes=AAAA-MM` devolve `{ data }` com os passos 1 a 3 (modelos ativos de receita, de despesa sem cofrinho e com cofrinho; cada item diz se tem lançamento do modelo com o mês de referência do plano e o valor lançado, que soma se o modelo foi aplicado mais de uma vez; o subtotal usa o lançado ou o padrão do que falta), o passo 4 (cada membro atual com direito, desconto, compras descontadas, disponível, excedente e a liberação do mês) e a sobra (`receitas − fixas − cofrinhos − soma dos direitos`, em centavos inteiros). O desconto soma as compras de lazer no crédito cuja fatura vence no mês (`mesDeVencimento`, conferido por cartão); cartão sem os dois dias conta no próprio mês e vem em `cartoesSemDias`; sem categoria de lazer, `categoriaLazerConfigurada: false` e nenhum desconto. Qualquer mês é legível (a regra de só o mês corrente vale para liberar, na tarefa 5). Os testes cobrem o serviço com InMemory (duas famílias), a rota e o repositório Drizzle no PostgreSQL.
- 2026-11-29 — Entrega 4, PR 1 (Backend), tarefa 5: direito e liberação do lazer. `PUT /plano-mes/direito-lazer/:usuarioId` (admin da família; membro atual; valor ≥ 0; senão 403 `APENAS_ADMIN` ou 422). `POST /plano-mes/lazer` `{ mes, usuarioIds }` libera ou refaz cada pessoa numa transação só, com `Idempotency-Key`: lança uma despesa na categoria de lazer com o disponível (direito − lazer do cartão na fatura que vence no mês), dono = a pessoa, data de hoje em São Paulo, sem forma de pagamento. Disponível zero grava a liberação sem despesa. Refazer atualiza a mesma despesa e a mesma liberação (X→Y, X→0 apaga a despesa depois de desligá-la, 0→X cria a despesa e liga) e guarda `liberado_por` e `liberado_em` da última vez; a data da despesa não muda. `DELETE /plano-mes/lazer/:usuarioId?mes=` apaga a liberação e depois a despesa (a FK da liberação a protege). Só o mês corrente escreve (409 `MES_FECHADO_PARA_LAZER`); sem categoria de lazer, 409 `CATEGORIA_LAZER_AUSENTE`. A corrida de duas liberações da mesma pessoa é serializada travando a linha de `usuario_familia` (`FOR UPDATE`, pessoas em ordem de id): a segunda vê a liberação já gravada e vira refazer, e o índice único fica como última barreira (409 `LIBERACAO_DUPLICADA`). Snapshot do mês vira divergente depois do commit, só em execução nova. As liberações têm uma fonte só nos testes de rota (`liberacoesLazer`), lida pelo resumo, pela liberação e pela guarda de editar/excluir.
- 2026-11-29 — Entrega 4, PR 1 (Backend), revisão: a 0018 compara tudo como texto (sem cast de `mes_referencia` que pudesse derrubar a subida da API; linha malformada é ignorada); a categoria de lazer desativada conta como não configurada (resumo e 409 `CATEGORIA_LAZER_AUSENTE`); a tradução do 23505 em `LIBERACAO_DUPLICADA` ganhou teste PostgreSQL.
- 2026-11-29 — Entrega 4, PR 1 (Backend), revisão: `docs/security/OWNERSHIP-REFERENCIAS.md` registra `lazerDeUsuarioId`, os `usuarioIds` do plano do mês, as chaves compostas novas e a exceção da chave simples para o dono do lazer e `liberacoes_lazer.usuario_id`, com o motivo e onde a posse é validada.
- 2026-11-29 — Entrega 4, PR 1 (Backend), revisão do Codex: o valor monetário que o plano do mês lê (direito de lazer, valor de transação, valor padrão e valor do aplicar dos modelos) passou a ter no máximo 10 dígitos inteiros, a faixa do `paraCentavos`, num schema só (`valorMonetarioSchema`, mensagem com o valor recebido e o esperado); 11 dígitos dão 400 em vez de 500.
- 2026-11-29 — Entrega 4, PR 2, serviço e hook do plano do mês: `planoMesService.obter` (`GET /api/plano-mes?mes=`), `usePlanoMes` (recarrega com a `versao` das transações, descarta resposta de mês anterior e não mostra o plano de outro mês enquanto carrega), `situacaoDosPassos` (primeiro passo não pronto em andamento; passo sem itens e passo 4 sem pessoas contam como prontos) e `utils/valor-monetario.ts` (pt-BR para decimal da API e centavos inteiros, sem `parseFloat`).
- 2026-11-29 — Entrega 4, PR 2, Planejar: `PlanejarPage` mostra o plano do mês como conta de subtrair (`CartaoDoPlano` e `PassoDoPlano`: marcador de 26px pronto/andamento/pendente, subtotais com "−", sobra em 26/800 e `danger` se negativa, pendências em `warning`), o botão "Continuar nas/nos …" para o passo em andamento (só nos passos 1 a 3 e fora de mês passado) e "Acompanhar" com limites, faturas e cofrinhos (a linha "Contas do mês" saiu; "Cofrinhos" fica porque é o caminho no celular até a gestão deles). `caminhoDoPasso` entra em `caminhos.ts`; as telas dos passos chegam na tarefa seguinte. `decimalParaCentavos` aceita sinal para a sobra.
- 2026-11-29 — Entrega 4, PR 2, passos 1 a 3: `/planejar/passo/{receitas,contas-fixas,cofrinhos}?mes=` (`PassoDoPlanoPage`, uma página para os três) com `CabecalhoDePasso` (voltar 44×44, "Passo N de 4", quatro segmentos), "Faltam lançar em <mês>" com `CampoDeValorEmLista` (124×44, valor padrão como placeholder), "Já lançadas" (linhas de 44px, sem edição: a resposta do plano não traz o id do lançamento) e `RodapeDePasso` com a soma e o botão "Lançar". `useLancarDoPasso` lança só os campos com valor maior que zero em `POST /templates-transacao/aplicar` com o mês do endereço, trava o botão por `ref`, usa uma `Idempotency-Key` por envio, sinaliza a mudança no sucesso e mantém os valores na falha. Telas de fluxo (`ehTelaDeFluxo`) saem sem barra inferior. `/planejar/contas` redireciona ao passo 2, o item do menu lateral virou "Contas fixas" e `LancamentosPage`, `TemplateGrupo`, `TemplateValorInput`, `LancamentosResumo` e o lançamento em lote da store de modelos saíram. Em `base-visual.test.ts`, a checagem do `<main>` passou a aceitar `className` em expressão (o padding da barra é condicional), ainda exigindo `overflow-y-auto`.
- 2026-11-29 — Entrega 4, PR 2, E2E: `apps/e2e/tests/plano-mes.spec.ts` (dois testes: lançar os passos 1 e 2 pelo "Continuar em …" e ver o passo pronto e a sobra mudarem; o endereço antigo `/planejar/contas` chega ao passo 2) e `criarTemplate` em `helpers/api-client.ts`. Nenhum spec antigo usava a tela "Contas do mês". Escritos e conferidos só por tipos e lint; ainda não rodados (a validação roda a suíte).
- 2026-11-29 — Entrega 4, PR 2, mês no endereço: o mês do Planejar passa a vir de `/planejar?mes=AAAA-MM` (`mesOuCorrente`; sem parâmetro ou inválido vale o mês corrente, sem gravar o parâmetro). Trocar o mês na pílula substitui a entrada do histórico, então o voltar do navegador não percorre cada mês; o "Voltar" dos passos, de link direto, vai a `/planejar?mes=` do passo. Fecha a limitação anotada na tarefa dos passos.
- 2026-11-29 — Entrega 4, PR 2, revisão: campo com valor inválido (ex.: "12,345") trava o "Lançar" e mostra a mensagem do formato ligada ao campo por `aria-describedby`, em vez de ser descartado em silêncio; `PassoDoPlanoPage` ganha `key` por passo e mês (o digitado não segue para outro passo ou mês); teste do mês do lançamento com mês diferente do corrente (RED conferido trocando por `getCurrentMonth()`).
- 2026-11-29 — Entrega 4, PR 2, revisão (baixos): segmentos do cabeçalho de passo seguem o estado do passo no plano (posição só enquanto o plano carrega); botão "Modelos" com `min-h-11`; "Lançar" desabilitado com o motivo ligado por `aria-describedby`; o cartão do Planejar fica na tela durante a recarga pela `versao` (carregando só na primeira carga do mês); a menção a "Contas do mês" nos pontos menores da Entrega 1 aponta para a substituição.
- 2026-11-29 — Entrega 4, PR 2, achados da validação: o E2E `plano-mes` apaga os 19 modelos padrão da família nova (`removerTodosOsTemplates`) antes de criar os seus, para as contagens "N de M" não dependerem deles; a linha do passo no plano passou de 58-59px para 54px (`py-1.5`); a sobra negativa usa o mesmo "−" (U+2212) dos subtotais (`valorComSinal`); o botão do cabeçalho do passo diz "Gerenciar modelos", como a mensagem do passo vazio, e quebra linha em vez de cortar.
- 2026-11-30 — Entrega 4, PR 2, validação 2: o ritmo do E2E (`helpers/ritmo.ts`) passa a contar TODA requisição à API numa janela de 60 s (helpers, `page.request` e navegador) e espera antes de cada teste a janela ter espaço (teto de 90, reserva de 30 por teste), porque os dois testes novos levaram a suíte acima do limite global de 100 por minuto (429 em `plano-mes` e `relatorios`); o README do E2E deixa de dizer "sem 429" e descreve o que o ritmo controla. Zero nunca leva sinal (`valorComSinal`, e o subtotal de passo sem modelos é "R$ 0,00").
- 2026-11-30 — Entrega 4, PR 2, achados do Codex: o Planejar avança um mês além do corrente (`mesLimite` em `CabecalhoAba`; as outras telas seguem travadas no corrente), como a tela "Contas do mês" que saiu permitia, e a pílula deixou de ser decisão pendente; lançar um passo limpa só os campos enviados, e o que foi digitado durante a gravação continua nos campos.
- 2026-11-30 — Entrega 4, PR 3, tarefa 1: a lista de categorias (e criar, editar e desativar) passa a devolver `papel` (`categoriaPapelSchema`), porque o Web acha a categoria de lazer pelo papel e não pelo nome (decisão 33); `calcularMesReferencia`, `mesDeVencimento`, `proximoMes` e `mesAnterior` saem de `apps/api/.../mes-referencia.service.ts` para `packages/types/src/mes-referencia.ts`, para Web e API usarem a mesma regra. O teste ficou em `apps/api` (o pacote `types` não tem executor de testes) e ganhou os casos de virada de ano.
- 2026-11-30 — Entrega 4, PR 3, tarefa 2: `planoMesService` ganha `definirDireito` (PUT), `liberarLazer` (POST com `Idempotency-Key` por envio) e `desfazerLazer` (DELETE com `?mes=`); `membros.store.ts` guarda os membros da família ativa (busca uma vez por família, não guarda falha, descarta resposta de família anterior e é zerada por `limparDadosDaFamilia`); `useMembrosDaFamilia` diz se o usuário logado é admin pelo papel dele na lista. O id do usuário logado vem do `sub` do access token (`usuarioIdDoToken`), porque a sessão do Web não guarda o id e isso evita uma ida a `/auth/me`.
- 2026-11-30 — Entrega 4, PR 3, tarefa 3: passo 4 em `/planejar/passo/lazer?mes=` (página `PassoLazerPage`, fora de `PASSOS_POR_CHAVE`; `ehPassoDoLazer` separa o endereço do lazer dos passos de lista). Um cartão por pessoa (`CartaoDeLazer`) com disponível em 26/800, direito, rótulo da fatura (`rotuloDaFatura`: o dia vem do cartão em `metodos-pagamento`, porque a compra do plano traz só o nome do cartão), compras em sublinhas, liberação com Refazer e Desfazer; "Confirmar lazer" envia em um POST só quem não tem liberação (inclusive disponível zero); só o mês corrente escreve, o passado e o seguinte são leitura; painéis do app para editar o direito (admin) e desfazer (foco inicial em Cancelar). A data "Liberado em" usa o fuso de São Paulo porque `liberadoEm` chega em UTC. `EstadoDoPlano` saiu do passo 1 a 3 para `components/plano/` e a linha 4 do Planejar passou a navegar, com "Continuar no lazer" no mês corrente.
- 2026-11-30 — Entrega 4, PR 3, tarefa 4: o Lançar pergunta "Lazer de quem" (`ChipsDeLazer`: "Eu" primeiro, os outros membros e "Da família") só em despesa cuja categoria tem `papel === 'lazer'` (não pelo nome), e a nota diz a fatura e o mês em que desconta (`mesDoLazer`, que chama `calcularMesReferencia` e `mesDeVencimento` de `@nossagrana/types` com a data lida em UTC; parcelado usa o valor da primeira parcela). Lançamento novo marca "Eu" e envia o dono; na edição o dono só vai se a pessoa mexeu no chip, e trocar para categoria sem lazer limpa o dono gravado (`lazerNaCriacao` e `lazerNaEdicao`). Editar ou excluir a despesa da liberação responde 409 e o painel mostra a mensagem com o link para o passo 4: o Web detecta pelo status 409, porque `ApiError` não guarda o corpo (409 é o único conflito de `PATCH` e `DELETE` em `/transacoes/:id`). Os membros só são buscados quando o painel mostra os chips.
- 2026-11-30 — Entrega 4, PR 3, tarefa 5: a linha de despesa de lazer no Extrato diz de quem é, logo depois da categoria no metadado (`rotuloDoLazer`: "Lazer de Leo" do dono ou de quem registrou, "Lazer da família", "Lazer de ex-membro" para quem saiu); o rótulo fica de fora enquanto a lista de membros não chega, para não chamar de ex-membro quem só ainda não carregou. O contexto do Extrato ganhou `rotuloDoLazer` e a tela busca os membros pela mesma store do passo 4 e do Lançar.
- 2026-11-30 — Entrega 4, PR 3, tarefa 6: o E2E `plano-mes` ganha o passo 4 com um membro só (ritmo do limite de cadastros): lança pelo Lançar uma despesa de lazer "Eu" e outra "Da família" num cartão (fecha 10, vence 20, compras no dia 1 do mês corrente), confere a nota do painel e o "de quem" no Extrato, define o direito pela tela, confere que só o gasto "Eu" desconta, confirma, vê "Liberado em" e o passo pronto no Planejar, refaz depois de mudar o direito e desfaz. O helper `lancar` aceita `lazerDe`. O Playwright não foi rodado aqui (só type-check e lint); o cenário de duas pessoas e dois cartões fica para a validação no navegador.
- 2026-11-30 — Entrega 4, PR 3, ajustes da validação do passo 4: o rodapé volta a dizer "Total a liberar" (a contagem de pessoas vai depois do rótulo); o painel de desfazer diz o efeito real (a despesa de lazer da pessoa é apagada do mês, sem falar da sobra, que só depende dos direitos); o Extrato não repete "Lazer de Ana" no metadado quando o título da despesa da liberação já é igual; os chips "Lazer de quem" avisam quando a lista de membros falha e oferecem "Tentar de novo"; o E2E do passo 4 espera a janela global entre as fases (`aguardarEspacoNaJanela` em `ritmo.ts`) em vez de estourar os 100 req/min.
- 2026-11-30 — Entrega 4, PR 3, correções da revisão: editar uma despesa de lazer não apaga mais o dono gravado quando a categoria não está na lista do painel (lista que não carregou ou categoria inativa); o dono só é limpo quando a pessoa troca o tipo ou a categoria e a nova categoria é conhecida e não é de lazer (`trocouParaCategoriaConhecida`). O 409 do passo 4 (mês virou, categoria de Lazer ausente ou disputa) mostra mensagem acionável e recarrega o plano, porque o `ApiError` não guarda o código; o painel de desfazer de uma liberação de R$ 0,00 diz que a liberação é desfeita, sem falar de despesa; o teste do Extrato foi dividido por assunto (`extrato-page.lazer.test.tsx` e apoio em `test/extrato-de-teste.tsx`).
- 2026-11-30 — Entrega 4, PR 3, achados do Codex: aprovar solicitação e remover membro em Configurações da família invalidam a store de membros (`invalidar`), então Lançar, Extrato e passo 4 buscam a lista de novo ao voltar e não deixam selecionar quem saiu; o passo 4 avisa "Não foi possível carregar a lista de pessoas." com "Tentar de novo" quando `/membros` falha, em vez de tratar a falha como não-admin e esconder o editar direito.
- 2026-11-30 — Entrega 4, PR 3, achados do Codex (2ª rodada): `buscar` da store de membros revalida a cada chamada (cada tela que monta), mantém a lista na tela durante a recarga, não mostra erro se a revalidação falha com lista já carregada e só evita busca duplicada quando uma está em voo (um número de geração descarta resposta de família anterior); `useCartoesDeCredito` e `useDadosDoPainel` ignoram a resposta de categorias e formas de pagamento quando a família ativa mudou no meio do pedido (`aindaEhAFamiliaAtiva`), que antes gravava dados da família anterior na store global.
- 2026-11-30 — Entrega 4, PR 3, achado do Codex (3ª rodada): o mês em que o passo 4 escreve e o "Continuar no lazer" do Planejar passam a usar `mesCorrenteEmSaoPaulo()` (utils/date.ts, `Intl` com America/Sao_Paulo), o mesmo relógio da API, em vez do fuso do aparelho; na virada do mês, um aparelho em UTC oferecia o mês novo (409) e travava o que a API ainda aceita. As outras telas seguem com `getCurrentMonth`.
- 2026-11-30 — Entrega 4, PR 4, tarefa 1: a régua do mês (`utils/regua-do-mes.ts` e `components/inicio/regua-do-mes.tsx`) calcula tudo sobre o texto AAAA-MM-DD, sem conversão de fuso: dias do mês (fevereiro 28/29), marcas passadas, "hoje" e futuras, barra de despesas sobre receitas limitada a 100% (sem receitas, barra vazia e "Sem receitas lançadas"; acima de 100% a legenda diz "Saiu mais do que entrou", em vez de repetir um número que a barra não mostra) e o próximo fechamento a partir de hoje (cartão sem dia não entra; dia 31 num mês de 30 dias fecha no último dia; mês passado e futuro não têm a frase). Marcas de fechamento só aparecem de hoje em diante. Cores novas viram os tokens `regua-trilho`, `regua-passado` e `regua-futuro` (sem teste de contraste: são decorativas e a régua tem nome acessível).
- 2026-11-30 — Entrega 4, PR 4, tarefa 2: `dashboard-page` virou `inicio-page` e segue o roteiro "Mês em foco": `TopoDoInicio` (botão da família para `/familias`, nome de `/familias/minhas` na `useNomeDaFamiliaStore`, pílula de mês até o corrente; o título "Início" fica `sr-only`), `SaldoDoMes` (46/800, "−" e `danger` no negativo, esqueleto e erro "Não foi possível carregar o saldo"), `ReguaDoMes`, `CartaoDoPlanoInicio` (as quatro linhas do Planejar, extraídas para `LinhasDoPlano`, sem sobra nem "Continuar"; todas as linhas são links, a em andamento é destacada; mês passado sem link nem destaque), `AvisoDeLimite` (maior excesso primeiro; "X e mais N passaram do limite") e `UltimosLancamentos` (dois mais recentes por data e criação, com a `LinhaDeLancamento` do Extrato). Saíram cartões Receitas/Despesas com variação, pizza, evolução diária, bloco de orçamento e de cofrinhos. A `useDashboardStore` guarda só resumo e limites do mês, por `familiaId|mês`: recarregar o mesmo mês mantém os dados na tela, trocar de mês os zera, cada bloco falha sozinho e a resposta de carga superada ou de família que deixou de ser a ativa é descartada (`aindaEhAFamiliaAtiva`); o `useDashboardDoMes` recarrega pela `versao` de transações. A store de nome da família entra em `limparDadosDaFamilia`. `useCartoesDeCredito` passou a revalidar as formas de pagamento a cada montagem (a régua precisa do dia de fechamento atual) e as cargas de categorias e formas de pagamento do Extrato (agora em `useDadosDoExtratoDaTela`, compartilhado com o Início) ignoram resposta de família anterior. Desvios do plano: "Ver extrato" leva a `/extrato?mes=AAAA-MM` e o Extrato passou a abrir no mês do endereço (inválido ou futuro vale o corrente), porque o plano pede o mesmo mês; o aviso leva a `/planejar/limites` sem mês, porque Limites por categoria lista os limites vigentes e não tem mês na tela (o link do Planejar também não leva); o `mockSessao` dos testes de App passou a manter a store real de sessão em sincronia com o `useAuth` falso.
- 2026-11-30 — Entrega 4, PR 4, tarefa 3: o novo spec `inicio.spec.ts` lança uma receita (R$ 1.000,00) e uma despesa (R$ 250,50) pela API e confere saldo (R$ 749,50), "Entrou"/"saiu", o nome acessível da régua ("Saiu 25% do que entrou; hoje é o dia N de M do mês"), o cartão do plano (quatro linhas, sem sobra), os dois últimos lançamentos e o "Ver extrato" com `?mes=`; um segundo teste lança pelo "+" e vê o saldo cair para R$ 649,50 sem recarregar. Os specs que dependiam do dashboard antigo foram ajustados: `auth` e `onboarding` (saldo, "Entrou"/"saiu" e "Nenhum lançamento em ..." no lugar de Receitas/Despesas e da pizza) e `orcamento` (o teste do cartão "Orçamento" do Início virou o do aviso de limite estourado, que leva a `/planejar/limites`). Playwright não foi rodado (só type-check e lint); a suíte inteira fica para a validação.
- 2026-11-30 — Entrega 4, PR 4, correções da validação: o Início fazia cargas duplicadas de categorias, formas de pagamento e `/familias/minhas` (blocos diferentes pedindo o mesmo cadastro, mais o StrictMode do dev), perto do limite de 100 requisições por minuto; `services/cadastros-da-familia.ts` dá busca única em voo por recurso e família (Início, Extrato, painel de lançar e nome da família usam as mesmas funções), e o teste da página confere uma chamada por recurso (no StrictMode, no máximo duas). A pílula do Início usa o mês curto ("nov. 2026") e nunca quebra linha (`whitespace-nowrap` no `MonthNav`), e o botão da família fica com o espaço que sobra; falha nos limites mostra "Não foi possível conferir os limites" com "Tentar de novo" em vez de sumir.
- 2026-11-30 — Entrega 4, PR 4, achados do Codex: o aviso remoto `transacao:alterada` do WebSocket agora chama `sinalizarMudanca` da store de transações em vez de recarregar só o dashboard, então saldo, plano, últimos lançamentos e o Extrato aberto recarregam todos pela `versao` (e o resumo não recarrega duas vezes); o aviso de limite leva a `/planejar/limites?mes=AAAA-MM` e a tela de limites abre nesse mês (`getOrcamentos` com o mês; ausente, inválido ou futuro vale o corrente, regra `mesDoEnderecoAteOCorrente` compartilhada com o Extrato; fora do mês corrente o subtítulo diz "Limites de setembro de 2026"). Menores: `limparDadosDaFamilia` zera as buscas em voo dos cadastros (e uma busca antiga não apaga a nova da chave); saíram `getDashboardGraficos` e o export de `SituacaoDoPasso`, sem uso.
- 2026-11-30 — Entrega 4, PR 4, achado do Codex (2ª rodada): a tela de limites fora do mês corrente é só leitura (sem "Configurar Orçamento", "Adicionar Categoria" nem "editar limite"), porque salvar grava a vigência a partir do mês corrente e vendo outubro mudaria novembro em silêncio; a tela diz "Limites de outubro, só leitura. Para mudar, volte ao mês atual." com o link "Ir para o mês atual" (`/planejar/limites`). A tela não tem desativar.
- 2026-11-30 — Entrega 4, PR 4, achado do Codex (3ª rodada): o aviso de limite deixa de olhar o `status` da API (que arredonda o percentual a 1 casa e marca `exceeded` a partir de 100) e só inclui a categoria com excesso positivo em centavos (`totalGasto − valorLimite > 0`): R$ 999,60 de R$ 1.000,00 e gasto igual ao limite não avisam, R$ 1.000,01 avisa "em R$ 0,01". A ordem pelo maior excesso e a contagem de "e mais N" usam só os que excedem de verdade.
- 2026-11-30 — Entrega 4, PR 4, achado do Codex (4ª rodada): o E2E do aviso de limite confere `/planejar/limites?mes=AAAA-MM` do mês corrente (a asserção antiga exigia a URL terminando em `/limites`); os demais specs já tratam o `?mes=` do Extrato (`inicio.spec.ts`) ou chegam a Limites pelo Planejar, sem mês.
- 2026-11-30 — Entrega 4 concluída: #202 (passo 4 e "Lazer de quem") e #203
  (Início novo) mergeados e em dev (`v1.0.71`), depois de validação no navegador,
  revisão, rodadas do Codex até nenhum achado e a suíte E2E inteira (39 testes) no
  commit final. Os pontos menores que ficaram estão em "Depois (sem data)".
- 2026-11-30 — Entrega 4, pontos menores: o `ApiError` guarda o `code` do envelope de erro da API; o passo 4 mostra a mensagem por código (mês virou, categoria de Lazer ausente, liberação duplicada, só admin), o desfazer não cita a categoria e o 404 diz "O lazer de <nome> já tinha sido desfeito" e recarrega o plano; o Lançar só trata como lazer liberado o 409 `LANCAMENTO_DE_LIBERACAO_LAZER`. Código desconhecido mantém a mensagem genérica; um 409 sem código (disputa de lock) também, e recarrega o plano.
- 2026-11-30 — Entrega 4, pontos menores: `getCurrentMonth` e `getTodayLocalISO` passam a ler o relógio de America/Sao_Paulo, e `mesCorrenteEmSaoPaulo` é a única implementação do mês corrente (a cópia local da página de métodos de pagamento saiu); o Lançar, as pílulas de mês, o Início, a régua, o Extrato, as categorias mais usadas e a data de "hoje" da entrada por voz seguem o mesmo relógio da API.
- 2026-11-30 — Entrega 4, pontos menores: a busca compartilhada de cadastros (categorias, formas de pagamento, famílias) rejeita após 15 s e libera a chave em voo, então a próxima chamada vai de novo à API. Desvio do plano: o tempo limite é uma corrida no próprio `cadastros-da-familia.ts` (sem mexer nas assinaturas dos serviços), então a requisição pendurada não é abortada, só deixa de segurar as telas.
- 2026-11-30 — Entrega 4, pontos menores: a marca de hoje leva o fechamento do cartão (anel `info` sobre o verde) e a legenda diz "Hoje fecha o <cartão>" ou "Hoje fecham N cartões"; com o resumo em erro a régua continua com as marcas e as legendas do dia e do fechamento, sem a barra nem a porcentagem, e o nome acessível acompanha ("Hoje é o dia 14 de 30 do mês").
- 2026-11-30 — Entrega 4, pontos menores: o mês do Extrato mora no endereço: trocar de mês na pílula substitui a entrada do histórico com `?mes=AAAA-MM` (o mês corrente sai do endereço e `?lancar=` é preservado), então o voltar do navegador não percorre os meses.
- 2026-11-30 — Entrega 4, pontos menores: conferido que a abertura já mantinha a família ativa em 429, 5xx, rede fora e tempo esgotado de `/familias/minhas` (só uma resposta 200 sem a família persistida a descarta) e que o 429 no refresh deixa a família intacta no storage; o item estava defasado, então esta tarefa só acrescentou os testes que travam o comportamento (200 sem a família, 429, 503, 500, 429 real do `ApiClient`, 429 no refresh). Nenhum código de produção mudou.
- 2026-11-30 — Entrega 4, pontos menores: testes do Lançar para a troca de despesa de lazer para receita (o PATCH limpa o dono) e para a lista de categorias que chega depois de o painel abrir (antes, nada de dono no corpo nem chips de lazer; depois, o comportamento normal). Saiu `GET /api/dashboard/graficos` com serviço, repositório (InMemory e Drizzle), schema, testes e os tipos de `packages/types` que só ela usava; nenhuma chamada em `apps/web`, `apps/e2e` nem nos manifests. Nenhuma migration.
- 2026-11-30 — Entrega 4, pontos menores, achados da validação: o desfazer do passo 4 que responde 404 (já desfeito por outra pessoa) fecha o painel, devolve o foco e mostra "O lazer de <nome> já tinha sido desfeito." fora dele, com o plano recarregado; o nome acessível da régua do mês passa a incluir a frase de fechamento da legenda ("Dia 25 fecha o Nubank" / "Hoje fecha o ...").
- 2026-11-30 — Entrega 4, pontos menores, achado da revisão: `POST /api/plano-mes/lazer` listava como 409 só o mês fechado, a categoria de Lazer ausente e o conflito de lock, então `LIBERACAO_DUPLICADA` virava 500 de serialização e o Web nunca via o código; o schema passa a declarar o código e um teste de rota força a duplicata (409 com `code`). As demais respostas do plano do mês e as de PATCH/DELETE de transação já declaravam seus códigos. No Web, `FAMILIA_SEM_ACESSO` no direito diz que falta acesso à família (não "só quem administra") e os comentários de "relógio local" falam do fuso de São Paulo.

## Decisões fechadas

| #   | Decisão                                                                                                                                                                | Por quê                                                                                                                                                                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Celular primeiro, tela de referência 390×844                                                                                                                           | É onde a família lança e consulta                                                                                                                                                                                                                     |
| 2   | Estrutura "Mês em foco": um número principal por tela, régua do mês, cartões                                                                                           | Proposta A, escolhida pelo usuário                                                                                                                                                                                                                    |
| 3   | Paleta clara: papel esverdeado, tinta verde-escura, um acento verde                                                                                                    | Paleta da proposta B, escolhida pelo usuário                                                                                                                                                                                                          |
| 4   | Fonte Manrope em tudo, com números tabulares                                                                                                                           | Já é a fonte declarada no app; hoje ela nunca é carregada                                                                                                                                                                                             |
| 5   | Barra inferior: Início · Extrato · + · Planejar · Mais                                                                                                                 | O "+" flutuante cobria valores e modais                                                                                                                                                                                                               |
| 6   | Toda tela tem URL                                                                                                                                                      | Hoje o voltar do Android sai do app e recarregar cai no dashboard                                                                                                                                                                                     |
| 7   | Planejar é o **plano do mês** em quatro passos: receitas, contas fixas, cofrinhos, lazer de cada um                                                                    | É a ordem em que a família preenche a planilha                                                                                                                                                                                                        |
| 8   | Lazer disponível = direito fixo da pessoa − lazer dela no cartão, na fatura que vence no mês                                                                           | Regra da planilha, confirmada pelo usuário                                                                                                                                                                                                            |
| 9   | Verde é a única cor de ação; vermelho só para alerta; saída em texto neutro, entrada em verde                                                                          | Na auditoria, verde, azul, laranja e vermelho disputavam a ação principal                                                                                                                                                                             |
| 10  | Os nomes dos tokens Tailwind ficam (`bg-bg`, `bg-panel`, `text-text-muted`…); mudam os valores                                                                         | `.claude/rules/code-style.md` já os define; evita renomear o app inteiro                                                                                                                                                                              |
| 11  | Ícones só de `lucide-react`; nenhum emoji na interface                                                                                                                 | Regra do projeto de uma biblioteca de ícones                                                                                                                                                                                                          |
| 12  | Alvos de toque com 44px, campos em 16px, texto com contraste mínimo de 4,5:1                                                                                           | Campos em 14px dão zoom no iPhone; botão verde com texto branco tinha 2,3:1                                                                                                                                                                           |
| 13  | Ordem das entregas: 1 → 2 → 3 → 4                                                                                                                                      | Planejar é uma aba da barra nova e seus passos têm URL, então a 4 depende da 2                                                                                                                                                                        |
| 14  | Só o tema claro; o tema escuro deixa de existir                                                                                                                        | O app nunca teve alternador; os tokens são variáveis CSS, dá para voltar depois                                                                                                                                                                       |
| 15  | Primeira parcela com o valor total é bug: o pai passa a valer a parcela e os já gravados são corrigidos, com os snapshots dos meses afetados marcados como divergentes | Os totais somam `valor`; R$ 1.299,90 em 10x pesava R$ 2.469,81                                                                                                                                                                                        |
| 16  | Manrope pelo pacote `@fontsource-variable/manrope`, no build do app e no cache offline                                                                                 | O app é um PWA e a fonte precisa funcionar sem rede                                                                                                                                                                                                   |
| 17  | Rotas com `react-router` 7, no modo declarativo                                                                                                                        | Padrão de fato, com rotas aninhadas e parâmetros prontos; o servidor já devolve o `index.html` para qualquer endereço. Ficamos na versão 7, que segue mantida: a 8 (de 2026-06) exige Node 22.22 ou mais novo, e a imagem de build do Web usa Node 20 |
| 18  | Endereços em português, agrupados pela aba (`/extrato`, `/planejar/cofrinhos`, `/mais/categorias`)                                                                     | O endereço diz onde a tela fica na navegação                                                                                                                                                                                                          |
| 19  | Abrir o painel de lançar acrescenta um passo ao histórico                                                                                                              | O voltar do Android fecha o painel em vez de sair da tela                                                                                                                                                                                             |
| 20  | A barra inferior aparece nas quatro abas e nas telas de segundo nível, com a aba de origem marcada                                                                     | Trocar de aba não exige voltar antes                                                                                                                                                                                                                  |
| 21  | Um único tour de boas-vindas, mostrado uma vez a todos                                                                                                                 | Eram oito tours, um por tela; a navegação mudou para todo mundo                                                                                                                                                                                       |
| 22  | O mês selecionado não vai para o endereço; só a fatura leva o mês                                                                                                      | O mês identifica a fatura; nas outras telas seria custo sem ganho agora                                                                                                                                                                               |
| 23  | Troca de família em Mais › Família; a troca rápida no topo do Início vem com o Início novo (Entrega 4)                                                                 | O topo do Início é redesenhado na Entrega 4                                                                                                                                                                                                           |
| 24  | Extrato do mais recente para o mais antigo, agrupado por dia, com o total do dia                                                                                       | É como a família confere o mês; hoje a lista vem na ordem de criação                                                                                                                                                                                  |
| 25  | "Mais usadas" no Lançar: as seis categorias com mais lançamentos nos últimos 60 dias, calculadas no app                                                                | Não muda a API; família nova vê as seis primeiras categorias padrão                                                                                                                                                                                   |
| 26  | Aviso "lançado" com "Desfazer" por 6 segundos; exclusão confirmada num painel do app                                                                                   | Hoje nada avisa que salvou, e a exclusão usa a confirmação nativa do navegador                                                                                                                                                                        |
| 27  | Microfone visível ao lado do valor, além do toque longo no "+"                                                                                                         | O toque longo ninguém descobre sozinho                                                                                                                                                                                                                |
| 28  | "Lazer de quem" fica para a Entrega 4                                                                                                                                  | Depende do direito de lazer por pessoa, que é backend da Entrega 4                                                                                                                                                                                    |
| 29  | O lazer é uma despesa da família tirada do saldo do mês para cada pessoa; gasto de lazer fora do cartão sai da conta de lazer de cada um e não é lançado               | Decisão do usuário (2026-11-17)                                                                                                                                                                                                                       |
| 30  | A fatura que vence no mês M é a do mês de referência M−1 quando o vencimento é no dia do fechamento ou antes; senão, a do próprio mês M                                | Decisão do usuário (2026-11-17); exemplo: fecha 25, vence 5 → a que vence em 05/11 é a de referência outubro                                                                                                                                          |
| 31  | "Confirmar lazer" lança, por pessoa, uma despesa de Lazer no valor disponível (direito − lazer dela no cartão), nunca negativa                                         | Somado ao lazer do cartão, sai do saldo exatamente o direito                                                                                                                                                                                          |
| 32  | De quem é um gasto de lazer: uma pessoa, "da família" (não desconta de ninguém) ou, sem indicação, quem lançou                                                         | O lazer no cartão é de quem usou, que nem sempre é quem lançou                                                                                                                                                                                        |
| 33  | A categoria de lazer é marcada por papel, não pelo nome                                                                                                                | Nome de categoria muda (a migration 0014 renomeou as padrão)                                                                                                                                                                                          |
| 34  | Direito de lazer fixo por pessoa, editável por admin; uma liberação por pessoa e mês, só no mês corrente, com refazer e desfazer                                       | Espelha a planilha e evita lançar o lazer duas vezes                                                                                                                                                                                                  |
| 35  | O lançamento guarda o modelo de origem; é isso que diz se uma conta do mês já foi lançada                                                                              | Casar pelo nome erra quando o modelo é renomeado                                                                                                                                                                                                      |

As decisões 13 a 16 foram escolhidas pelo Claude em 2026-11-15, por delegação do
usuário. As decisões 17 a 23 foram propostas pelo Claude no desenho da Entrega 2,
que o usuário aprovou em 2026-11-16. As decisões 24 a 28 vieram do desenho da Entrega 3,
aprovado no mesmo dia. As decisões 29 e 30 são do usuário; as 31 a 35 vieram do
desenho da Entrega 4, aprovado em 2026-11-29.

`docs/AUDIT-UX.md` (2026-03) e `docs/wireframes/` são anteriores a esta direção;
onde divergirem, vale este arquivo.

## Sistema visual

### Tokens

Valores de partida para `apps/web/src/index.css` (formato `R G B`). Confira o
contraste ao aplicar.

| Token            | Valor     | RGB           | Uso                                         |
| ---------------- | --------- | ------------- | ------------------------------------------- |
| `bg`             | `#F2F4EF` | `242 244 239` | Fundo do app                                |
| `panel`          | `#FFFFFF` | `255 255 255` | Cartões, painéis, barra inferior            |
| `sidebar`        | `#F2F4EF` | `242 244 239` | Menu lateral do desktop, igual ao fundo     |
| `surface`        | `#ECEFE9` | `236 239 233` | Campos e trilhos de barra                   |
| `surface-hover`  | `#E2E6DE` | `226 230 222` | Hover e pressionado                         |
| `card-alt`       | `#F8F9F6` | `248 249 246` | Cartão secundário                           |
| `border`         | `#D9DED6` | `217 222 214` | Anel de cartão e divisórias                 |
| `text`           | `#17211C` | `23 33 28`    | Texto principal                             |
| `text-muted`     | `#45524A` | `69 82 74`    | Texto de apoio                              |
| `text-dim`       | `#5A675F` | `90 103 95`   | Rótulos e metadados (5,3:1 sobre o fundo)   |
| `success`        | `#0F6B3E` | `15 107 62`   | Ação principal, entradas, passo pronto      |
| `success-strong` | `#0B5330` | `11 83 48`    | Pressionado                                 |
| `primary`        | `#0F6B3E` | `15 107 62`   | Passa a ser o mesmo verde (antes era azul)  |
| `danger`         | `#B3261E` | `179 38 30`   | Alerta e exclusão                           |
| `warning`        | `#8A5A00` | `138 90 0`    | Texto de atenção                            |
| `info`           | `#1F5F8B` | `31 95 139`   | Marcação neutra (dia de fechamento, cartão) |

Tokens a criar: `accent-soft` `#DDEBE2` (linha do passo em andamento, avatar),
`danger-soft` `#F7E1DE` (fundo de aviso), `warning-soft` `#F6ECCD`, `warning-fill`
`#C98A00` (preenchimento de barra), `border-strong` `#C9D0C8` (anel de campo e
chip), `border-soft` `#E6EAE3` (divisória dentro de cartão). Texto sobre `success`
é branco.

Ícone de categoria: quadrado com fundo claro e tinta escura da mesma família.
Definidos: outros `#E6E9E3`/`#45524A`, compras `#E1ECF5`/`#1F5F8B`, lazer
`#ECE6F6`/`#5B3FA6`, alimentação `#F6ECCD`/`#8A5A00`, saúde `#F7E1DE`/`#B3261E`.
As demais seguem o mesmo padrão.

### Tipografia, espaço e profundidade

- **Escala:** 11 (rótulo da barra), 12 (metadado), 13, 14 (chip, apoio), 15
  (corpo), 16 (botão, campo), 20 (título de passo), 26 (título de aba), 46 (número
  principal). Pesos 500, 600, 700 e 800. Títulos com `letter-spacing` de −0,02em;
  número principal com −0,035em.
- **Números:** `tabular-nums` em todo valor.
- **Espaço:** base de 4px. Margem lateral de 20px para conteúdo solto e 14px para
  cartões.
- **Raio:** 10 campo, 12–14 linha e aviso, 16 botão, 18 cartão, 28 topo do painel,
  999 chip e pílula.
- **Profundidade:** troca de superfície mais anel de 1px (`box-shadow: 0 0 0 1px`
  na cor `border`). Sem sombra projetada.

### Componentes

| Componente                | Medidas                                                                                                                                                                                                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Barra inferior            | 84px mais a área segura; fundo `panel`, linha superior `border`; 5 colunas; aba com ícone 24 e rótulo 11px (ativa 700 `success`, inativa 600 `text-dim`)                                                       |
| "+" central               | Círculo de 58px, fundo `success`, ícone branco de 28px, 28px acima da barra, anel de 6px na cor `bg`                                                                                                           |
| Cabeçalho de aba          | Título 26/800 à esquerda; pílula de mês à direita                                                                                                                                                              |
| Pílula de mês             | Dois botões de 44×44 com seta e o mês em 14/700; fundo `panel`, anel `border`, raio 999                                                                                                                        |
| Cabeçalho de passo        | Voltar 44×44, título 20/800, "Passo N de 4" em 13/600 `text-dim`; abaixo, 4 segmentos de 4px: `success` pronto, `text` atual, `border-strong` pendente                                                         |
| Número principal          | 46/800, um por tela, com rótulo de 13/600 `text-dim` acima e uma linha de apoio de 14/600 abaixo                                                                                                               |
| Cartão                    | Fundo `panel`, anel `border`, raio 18, padding de 14 a 16                                                                                                                                                      |
| Passo do plano            | Linha de 48 a 56px; marcador de 26px: círculo `success` com check (pronto), anel de 2px `success` com o número (em andamento), anel de 2px cinza com o número (pendente); passo em andamento com `accent-soft` |
| Linha de lançamento       | Mínimo de 52px; ícone de categoria 38×38 raio 12; título 15/600 com reticências; metadado 12px `text-dim`; valor 15/700 à direita                                                                              |
| Cabeçalho de dia          | 34px; 12/700 em caixa alta, `text-dim`; total do dia à direita                                                                                                                                                 |
| Chip                      | Altura 44, padding 0 12–14, 14/600, anel `border-strong`; selecionado: fundo `success`, texto branco 700                                                                                                       |
| Botão primário            | Altura 56 (54 em rodapé com resumo), raio 16, fundo `success`, texto branco 16/800                                                                                                                             |
| Campo de valor em lista   | 124×44, raio 10, 16/700 alinhado à direita; vazio: fundo `bg`, anel `border-strong`; em foco: fundo `panel`, anel de 2px `success`                                                                             |
| Valor do lançamento       | Campo de 56/800 sem borda, altura 64, prefixo "R$" em 22/700 `text-dim`; microfone circular de 52px ao lado                                                                                                    |
| Painel de baixo para cima | Raio 28 no topo, padding 10/20, alça de 40×4, rodapé fixo com o botão                                                                                                                                          |
| Aviso                     | Altura 48, raio 14, fundo `danger-soft`, texto `danger` 14/700, ícone à esquerda e seta à direita                                                                                                              |
| Rodapé de passo           | Fundo `panel`, linha superior `border`; resumo à esquerda (rótulo 12px, valor 18/800) e botão primário à direita                                                                                               |

**Régua do mês** (assinatura do produto, fica no Início): barra de 8px mostrando
quanto da renda já saiu (trilho `#E0E5DD`, preenchimento `warning-fill`) e, logo
abaixo, 30 marcas, uma por dia, com 3px de intervalo e 8px de altura. Dias
passados `#93A097`, futuros `#D5DBD2`, hoje `success` com 14px, dia de fechamento
do cartão `info` com 11px. Legenda em 12/600. A comparação entre a barra e a
marca de hoje diz se o gasto está à frente do mês.

## Navegação

| Tela de hoje                     | Onde fica                                   |
| -------------------------------- | ------------------------------------------- |
| Dashboard                        | **Início**                                  |
| Extrato                          | **Extrato**                                 |
| Nova transação (botão flutuante) | **+** na barra                              |
| Lançamentos do mês               | **Planejar**, como os passos 1 a 3 do plano |
| Orçamento                        | Planejar › Acompanhar › Limites             |
| Cartões e fatura                 | Planejar › Acompanhar › Fatura              |
| Cofrinhos                        | Planejar › passo 3                          |
| Relatórios e Histórico           | **Mais** › Análises                         |
| Família e Alternar família       | Mais › Família; troca rápida no Início      |
| Categorias, Métodos de pagamento | Mais › Cadastros                            |
| Perfil, Ajuda, Sair              | Mais › Conta                                |
| Configurações                    | Deixa de existir; vira a tela Mais          |

## Plano do mês

Os quatro passos espelham a planilha da família. Cada passo mostra quantos itens
já foram lançados e o subtotal.

1. **Receitas** — salários e outras entradas.
2. **Contas fixas** — luz, financiamento, condomínio, gás e as demais que se
   repetem todo mês.
3. **Cofrinhos** — o que tem de ser guardado em cada cofrinho.
4. **Lazer de cada um** — o direito de cada pessoa no mês, menos o lazer dela no
   cartão, na fatura que vence no mês.

`Sobra do plano = receitas − contas fixas − cofrinhos − direito de lazer`.

O que já existe: a tela Lançamentos do mês e os modelos de lançamento
(`templates_transacao`), que ela já separa em receitas, despesas e cofrinhos
(`apps/web/src/pages/lancamentos-page.tsx`); `transacoes.usuario_registrou_id`
guarda quem lançou.

O que é novo: o direito de lazer por membro, a indicação de quem é o dono de um
gasto de lazer (pode ser outra pessoa que não quem lançou, ou "da família") e a
tela do passo 4.

Ponto de atenção: "fatura que vence no mês" não é o `mes_referencia` do
lançamento quando o vencimento cai no mês seguinte ao fechamento. No cartão de
teste (fecha dia 25, vence dia 5), a fatura que vence em 05/11 fechou em 25/10.
Definido em 2026-11-17 pelo usuário: quando o vencimento é no dia do fechamento
ou antes, a fatura que vence no mês M é a do mês de referência M−1; quando é
depois, é a do próprio mês M.

## Ambiente para validar no navegador

Suba o app contra o banco isolado do E2E, e não com `pnpm dev` direto:

- `apps/api/.env` aponta o banco para o cluster do Pi, e a API roda migrations ao
  subir.
- A porta 5432 local pertence a outro projeto.
- A porta 5173 costuma estar ocupada fora do WSL.

```bash
pnpm --filter @nossagrana/e2e setup:db
DATABASE_URL="postgresql://nossagrana_e2e:nossagrana_e2e@localhost:5433/nossagrana_e2e" pnpm --filter api dev
VITE_API_URL="" VITE_WS_URL="" pnpm --filter web exec vite --host 0.0.0.0 --port 5180 --strictPort
```

Numa worktree não existe `apps/api/.env`: passe também `JWT_SECRET`,
`REFRESH_TOKEN_SECRET` e `ADMIN_SECRET` (32 caracteres ou mais; valores
descartáveis servem), `REFRESH_COOKIE_SECURE=false` e
`CORS_ORIGIN=http://localhost:5180` no comando da API. A API responde em
`/api/health`.

Para rodar o E2E contra esse ambiente, use `BASE_URL=http://localhost:5180` e
`API_URL=http://localhost:3000`. O servidor não sobe com `NODE_ENV=test`, então o
limite de requisições fica ligado (3 cadastros e 5 logins por minuto); a suíte
espera a vez sozinha e leva cerca de 10 minutos. Comandos, variáveis e o porquê do
ritmo estão em [`apps/e2e/README.md`](../../apps/e2e/README.md).

Ao terminar, encerre os processos e rode
`docker compose -f apps/e2e/docker-compose.e2e.yml down -v`.

## Perguntas em aberto

1. **Emoji do cofrinho** (Entrega 4): o emoji que a família escolhe para cada
   cofrinho (`cofrinhos.emoji`) continua, ou vira um seletor de ícones lucide? A
   Entrega 1 não mexe nele.

Respondida em 2026-11-16, na decisão 17: biblioteca de rotas.
Respondidas em 2026-11-17 pelo usuário: o que é o lazer (despesa da família tirada
do saldo do mês; gasto de lazer fora do cartão sai da conta de lazer de cada um
e não é lançado) e qual fatura vence no mês (mês de referência anterior quando o
vencimento é no dia do fechamento ou antes). Estão no desenho da Entrega 4.

Respondidas em 2026-11-15 e movidas para as decisões 13 a 16: ordem das
entregas, tema escuro, primeira parcela e fonte.

## Referências

Canvases no claude.ai do usuário (privados; abra com a ferramenta de artifacts
quando disponível). Este arquivo e `telas.md` bastam sem eles.

- Direção escolhida, seis telas: https://claude.ai/artifact/Y5wKE9uDjH439rZUHtuPp3
- As três propostas comparadas: https://claude.ai/artifact/Vbo9mf4yKdC6LpHmztpiFj
- Auditoria com capturas: https://claude.ai/artifact/GCiyQtihzWzHeLgig6udun
