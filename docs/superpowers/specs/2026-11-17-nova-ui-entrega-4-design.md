# Nova UI — Entrega 4: plano do mês e Início

**Estado:** aprovado pelo usuário em 2026-11-29. **Data:** 2026-11-17.
Direção e sistema visual: [`docs/nova-ui/README.md`](../../nova-ui/README.md)
(seção "Plano do mês"). Roteiro das telas: [`docs/nova-ui/telas.md`](../../nova-ui/telas.md),
seções "Início", "Planejar", "Passo 2 · Contas fixas" e "Passo 4 · Lazer de cada
um".

## Por quê

A família fecha o mês numa planilha, sempre na mesma ordem: receitas, contas
fixas, cofrinhos e o lazer de cada um. O app tem os modelos de lançamento, mas
não tem o ritual: não mostra o que falta lançar, não sabe o direito de lazer de
cada pessoa nem desconta o lazer que já entrou no cartão. O Início também ainda
é o dashboard antigo.

A Entrega 4 leva a planilha para dentro do app: Planejar vira o plano do mês em
quatro passos com a sobra, e o Início passa a mostrar o saldo, a régua do mês e
o andamento do plano.

## O que o usuário decidiu

| Assunto                   | Decisão                                                                                                                                                                      |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que é o lazer           | Um valor que a família tira do saldo do mês para cada pessoa usar em lazer; conta como despesa da família                                                                    |
| Lazer pago fora do cartão | Pix, débito ou dinheiro de lazer saem da conta de lazer de cada um, que o NossaGrana não acompanha: esses gastos não são lançados no app                                     |
| Fatura que vence no mês   | Quando o vencimento do cartão é no dia do fechamento ou antes, a fatura que vence no mês M é a do mês de referência M−1; quando é depois do fechamento, é a do próprio mês M |

## Decisões que este desenho assume

Escolhas do Claude a partir das decisões acima, aprovadas com este desenho; estão
em "Decisões fechadas" do README (itens 31 a 35). O plano do PR 1 detalha o
que o desenho deixou em aberto (dono do lazer em três estados, categoria de
lazer por papel, despesa liberada protegida).

| Assunto                   | Escolha                                                                                                                                                                                                    |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Confirmar lazer"         | Lança, para cada pessoa, uma despesa na categoria Lazer no valor **disponível** (direito − lazer dela no cartão, na fatura que vence no mês). Somado ao lazer do cartão, sai do saldo exatamente o direito |
| Lazer no cartão           | Continua sendo um lançamento comum na categoria Lazer; ganha "Lazer de quem" (uma pessoa da família, ou "da família", que não desconta de ninguém). Padrão: quem lançou                                    |
| Direito de lazer          | Um valor fixo por pessoa, por família, editável por qualquer admin da família                                                                                                                              |
| Confirmação               | Uma por pessoa e por mês; enquanto o mês não tem snapshot, dá para refazer (o valor da despesa é atualizado) ou desfazer. A data da despesa é o dia da confirmação                                         |
| Contas do mês já lançadas | Os lançamentos criados a partir de um modelo passam a guardar o modelo de origem; "já lançada no mês" = existe lançamento daquele modelo com o mês de referência do plano                                  |
| Sobra do plano            | `receitas − contas fixas − cofrinhos − direito de lazer`, com os valores lançados, e com o valor padrão dos modelos para o que ainda falta lançar                                                          |
| Meses passados            | O plano de meses passados é só leitura; o passo 4 confirma só o mês corrente                                                                                                                               |

## Objetivos

1. Planejar mostra o plano do mês como conta de subtrair, com a situação de cada
   passo e a sobra do plano.
2. Os passos 1 a 3 mostram o que falta lançar e o que já foi lançado a partir
   dos modelos, e lançam em lote.
3. O passo 4 mostra, por pessoa, o direito, o lazer descontado da fatura que
   vence no mês (com as compras) e o disponível, e confirma o lazer.
4. O Lançar pergunta "Lazer de quem" quando a categoria é Lazer e diz em que mês
   o gasto desconta.
5. O Início mostra o saldo do mês, a régua do mês, o cartão do plano, o aviso de
   limite estourado e os últimos lançamentos.

## Fora do escopo

- Conta de lazer de cada pessoa, saldo de lazer, gastos de lazer fora do cartão.
- Redesenho do desktop, Análises e as telas da lista "Depois (sem data)".
- Troca rápida de família no topo do Início, se o seletor de hoje bastar (ver
  "O que fica para quem implementa").

## O que seria um fracasso

- O lazer de uma pessoa ser descontado duas vezes, ou de quem não gastou.
- Confirmar o lazer duas vezes no mesmo mês lançar duas despesas.
- A sobra do plano não bater com a soma das linhas mostradas.
- Dado de uma família aparecer no plano de outra (`familia_id` em toda query).
- Um mês já fechado (com snapshot) mudar em silêncio: editar ou desfazer o lazer
  confirmado num mês com snapshot marca o snapshot como divergente, como hoje.

## Backend (novo)

| Mudança                        | Onde                                                                                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Direito de lazer por pessoa    | Coluna `direito_lazer` (numérico, padrão 0) em `usuario_familia`; rota para listar e editar (admin)                                       |
| De quem é o gasto de lazer     | Coluna `lazer_de_usuario_id` (opcional) em `transacoes`, validada como membro da família                                                  |
| Modelo de origem do lançamento | Coluna `template_id` (opcional) em `transacoes`, gravada pelo "aplicar" dos modelos                                                       |
| Lazer confirmado               | Tabela `liberacoes_lazer` (família, pessoa, mês, direito, desconto, valor, `transacao_id`), única por família + pessoa + mês              |
| Resumo do plano do mês         | Rota `GET /plano-mes?mes=AAAA-MM`: os quatro passos (itens, lançados, subtotal), o lazer por pessoa com as compras descontadas, e a sobra |
| Confirmar e desfazer o lazer   | Rotas `POST` e `DELETE /plano-mes/lazer?mes=AAAA-MM`, numa transação única, com `Idempotency-Key`                                         |

As colunas novas são opcionais e com padrão: as migrations não reescrevem dados
existentes. Lançamentos antigos ficam sem modelo de origem (aparecem como
"lançados por fora" no passo, sem contar como conta do modelo).

## Telas

Seguem o roteiro de `telas.md` (Início, Planejar, Passo 2, Passo 4), com estas
mudanças:

- **Planejar:** o cartão de hoje (contas do mês, limites, faturas, cofrinhos)
  vira o cartão do plano em quatro passos com a sobra; "Acompanhar" mantém
  faturas e limites.
- **Passos 1 a 3:** um desenho só, trocando a lista (receitas, contas fixas,
  aportes de cofrinho), sobre os modelos de lançamento. A tela "Contas do mês"
  de hoje é substituída por eles.
- **Passo 4:** como no roteiro. O rodapé mostra "Total a liberar" e "Confirmar
  lazer"; depois de confirmar, cada cartão mostra "Liberado em 17/11" com
  "Refazer" e "Desfazer".
- **Lançar:** com a categoria Lazer, aparecem os chips "Lazer de quem" (cada
  pessoa e "Da família"); com cartão de crédito escolhido, uma nota diz em que
  mês desconta ("Entra na fatura que vence em 05/12 e desconta do lazer do Leo
  em dezembro"). Sem cartão, a nota lembra que gasto de lazer fora do cartão sai
  da conta de lazer e não precisa ser lançado.
- **Início:** como no roteiro (topo, saldo, régua do mês, cartão do plano,
  aviso, últimos lançamentos).

## Como sai

Quatro PRs em sequência, pelo fluxo do Checkpoint:

1. **Backend do plano do mês** — colunas, tabela, rotas, migrations e testes
   (InMemory, PostgreSQL e isolamento entre famílias).
2. **Planejar e passos 1 a 3.**
3. **Passo 4 e "Lazer de quem" no Lançar.**
4. **Início novo.**

## Validação

- `pnpm quality` em cada commit; `bash scripts/test-pg.sh` no PR 1.
- Navegador em 390×844 no ambiente isolado, com uma família de duas pessoas,
  dois cartões (um que vence antes e outro depois do fechamento) e compras de
  lazer de cada uma: conferir o desconto, a sobra e a confirmação contra uma
  conta feita à mão.
- E2E novos para o plano do mês e o lazer, no ritmo do `apps/e2e/README.md`.

## Riscos

| Risco                                                    | Tratamento                                                                                               |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Cartão sem dia de fechamento ou de vencimento cadastrado | A compra entra no mês de referência dela (regra de hoje) e o passo 4 avisa que o cartão está sem os dias |
| Lançamentos de lazer antigos sem "lazer de quem"         | Contam para quem lançou (o padrão); o passo 4 mostra cada compra para a família conferir                 |
| Direito alterado depois de confirmar                     | O cartão da pessoa mostra que o valor confirmado está diferente e oferece "Refazer"                      |
| Mês com snapshot                                         | Confirmar, refazer ou desfazer num mês com snapshot marca o snapshot como divergente                     |

## O que fica para quem implementa

- Nomes de rotas, tipos e componentes; a divisão do serviço do plano.
- O texto exato das notas e avisos.
- Se a troca rápida de família no topo do Início é um botão para o seletor de
  hoje (o mais simples) ou um menu próprio.
