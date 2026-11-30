/**
 * E2E do plano do mês: Planejar em quatro passos e os passos 1 a 3 (`/planejar/passo/...`).
 *
 * Estratégia: a categoria e os modelos de lançamento (uma receita e duas contas fixas) são
 * criados pela API antes de abrir o app, com valor padrão. O teste segue o botão "Continuar em
 * ...", lança cada passo pela interface e confere o passo pronto e a sobra do plano, que conta o
 * valor lançado no que já saiu e o valor padrão no que ainda falta.
 */

import { expect, test } from '../fixtures/base.js';
import * as api from '../helpers/api-client.js';
import { hojeEmSaoPaulo } from '../helpers/data.js';
import { lancar } from '../helpers/lancar.js';
import { aguardarEspacoNaJanela } from '../helpers/ritmo.js';
import { abrirInicio, barraPrincipal, esperarTela, irParaAba } from '../helpers/navegacao.js';

const cartaoDoPlano = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Plano do mês' });

/** Limpa os modelos padrão, cria a categoria de cada tipo e os três modelos: Salário 5.000, Aluguel 1.500 e Luz 200. */
async function criarModelos(token: string, familiaId: string): Promise<void> {
  // Sem os modelos padrão da família nova, as contagens "N de M" dependem só do que o teste cria.
  await api.removerTodosOsTemplates(token, familiaId);
  const receita = await api.criarCategoria(token, familiaId, {
    nome: 'Plano Receita E2E',
    tipo: 'receita',
  });
  const despesa = await api.criarCategoria(token, familiaId, {
    nome: 'Plano Moradia E2E',
    tipo: 'despesa',
  });
  await api.criarTemplate(token, familiaId, {
    nome: 'Salário Plano E2E',
    tipo: 'receita',
    categoriaId: receita.id,
    valorPadrao: '5000.00',
  });
  await api.criarTemplate(token, familiaId, {
    nome: 'Aluguel Plano E2E',
    tipo: 'despesa',
    categoriaId: despesa.id,
    valorPadrao: '1500.00',
  });
  await api.criarTemplate(token, familiaId, {
    nome: 'Luz Plano E2E',
    tipo: 'despesa',
    categoriaId: despesa.id,
    valorPadrao: '200.00',
  });
}

test.describe('Plano do mês', () => {
  test('lançar os passos 1 e 2 atualiza o plano e a sobra', async ({
    page,
    authContext,
    familiaId,
  }) => {
    await criarModelos(authContext.accessToken, familiaId);
    await abrirInicio(page, authContext, familiaId);
    await irParaAba(page, 'Planejar');

    // Antes de lançar: tudo pendente e a sobra feita com os valores padrão (5.000 - 1.500 - 200).
    await expect(cartaoDoPlano(page)).toContainText('0 de 1 lançada');
    await expect(cartaoDoPlano(page)).toContainText('0 de 2 lançadas');
    await expect(cartaoDoPlano(page)).toContainText(/R\$\s*3\.300,00/);
    await expect(page.getByText('Ainda faltam 2 contas fixas para lançar')).toBeVisible();

    // Passo 1: receitas. O botão leva ao passo em andamento, sem a barra inferior.
    await page.getByRole('link', { name: 'Continuar nas receitas' }).click();
    await esperarTela(page, 'Receitas');
    await expect(page).toHaveURL(/\/planejar\/passo\/receitas\?mes=\d{4}-\d{2}$/);
    await expect(page.getByText('Passo 1 de 4')).toBeVisible();
    await expect(barraPrincipal(page)).toHaveCount(0);

    await page.getByLabel('Salário Plano E2E').fill('5200');
    await expect(page.getByText('1 receita preenchida')).toBeVisible();
    await page.getByRole('button', { name: 'Lançar', exact: true }).click();
    await expect(page.getByText('Já lançadas')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Tudo lançado em', { exact: false })).toBeVisible();

    // Volta ao plano: passo 1 pronto, e o botão passa para as contas fixas.
    await page.getByRole('button', { name: 'Voltar' }).click();
    await esperarTela(page, 'Planejar');
    await expect(cartaoDoPlano(page)).toContainText('1 de 1 lançada');
    await expect(cartaoDoPlano(page)).toContainText(/R\$\s*5\.200,00/);

    // Passo 2: contas fixas, com valores diferentes do padrão na Luz.
    await page.getByRole('link', { name: 'Continuar nas contas fixas' }).click();
    await esperarTela(page, 'Contas fixas');
    await page.getByLabel('Aluguel Plano E2E').fill('1500');
    await page.getByLabel('Luz Plano E2E').fill('250,50');
    await expect(page.getByText('2 contas preenchidas')).toBeVisible();
    await page.getByRole('button', { name: 'Lançar', exact: true }).click();
    await expect(page.getByText('Já lançadas')).toBeVisible({ timeout: 10_000 });

    // De volta ao plano: contas fixas prontas e a sobra com os valores lançados (5.200 - 1.750,50).
    await page.getByRole('button', { name: 'Voltar' }).click();
    await esperarTela(page, 'Planejar');
    await expect(cartaoDoPlano(page)).toContainText('2 de 2 lançadas');
    await expect(cartaoDoPlano(page)).toContainText(/R\$\s*3\.449,50/);
    await expect(page.getByText(/Ainda falt/)).toHaveCount(0);
    // Depois do passo 3, o que falta é o lazer de cada um (passo 4), no mês corrente.
    await expect(page.getByRole('link', { name: 'Continuar no lazer' })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Continuar n[oa]s? (?!lazer)/ })).toHaveCount(0);
  });

  test('o endereço antigo /planejar/contas chega ao passo de contas fixas', async ({
    page,
    authContext,
    familiaId,
  }) => {
    await criarModelos(authContext.accessToken, familiaId);
    await abrirInicio(page, authContext, familiaId);

    await page.goto('/planejar/contas');

    await esperarTela(page, 'Contas fixas');
    await expect(page).toHaveURL(/\/planejar\/passo\/contas-fixas$/);
    await expect(page.getByLabel('Aluguel Plano E2E')).toBeVisible();
  });

  test('passo 4: lazer de cada um, do Lançar à liberação, ao refazer e ao desfazer', async ({
    page,
    authContext,
    familiaId,
  }) => {
    // As esperas de `aguardarEspacoNaJanela` (a janela do limite global é de 60 s) contam no tempo do
    // teste: cinco esperas no pior caso, mais o trabalho das fases. Só este teste ganha mais tempo;
    // o timeout global do Playwright e o limite da API ficam como estão.
    test.setTimeout(6 * 60_000);
    const { nome } = authContext.user;
    // Fecha dia 10 e vence dia 20: uma compra no dia 1 entra na fatura que vence no próprio mês.
    await api.criarMetodoPagamento(authContext.accessToken, familiaId, {
      nome: 'Cartão Lazer E2E',
      tipo: 'credito',
      dataFechamento: 10,
      dataVencimento: 20,
    });
    const primeiroDoMes = `${hojeEmSaoPaulo().slice(0, 7)}-01`;
    const noCartao = {
      categoria: 'Lazer',
      pagamento: 'Cartão Lazer E2E',
      data: { outra: primeiroDoMes },
    };
    await abrirInicio(page, authContext, familiaId);

    // Lançar: "Eu" desconta do lazer; "Da família" não. A nota diz a fatura e o mês.
    await lancar(page, {
      ...noCartao,
      valor: '60.00',
      descricao: 'Cinema lazer E2E',
      lazerDe: 'Eu',
      antesDeSalvar: async (painel) => {
        await expect(
          painel.getByText(/Entra na fatura que vence em 20\/\d{2} e desconta/),
        ).toBeVisible();
      },
    });
    await lancar(page, {
      ...noCartao,
      valor: '25.00',
      descricao: 'Pizza lazer E2E',
      lazerDe: 'Da família',
      antesDeSalvar: async (painel) => {
        await expect(painel.getByText(/e não desconta do lazer de ninguém/)).toBeVisible();
      },
    });

    // Cada fase abaixo cabe na reserva do ritmo; entre elas o teste espera a janela global esvaziar.
    await aguardarEspacoNaJanela();
    // Extrato: de quem é cada gasto de lazer.
    await irParaAba(page, 'Extrato');
    await expect(page.getByRole('button', { name: /Cinema lazer E2E.*Lazer de/ })).toBeVisible({
      timeout: 10_000,
    });
    await expect(
      page.getByRole('button', { name: /Pizza lazer E2E.*Lazer da família/ }),
    ).toBeVisible();

    await aguardarEspacoNaJanela();
    // Passo 4: o desconto soma só o gasto "Eu" (60), e o admin define o direito pela tela.
    await irParaAba(page, 'Planejar');
    await page.getByRole('link', { name: /Lazer de cada um/ }).click();
    await esperarTela(page, 'Lazer de cada um');
    await expect(page.getByText('Passo 4 de 4')).toBeVisible();
    await expect(barraPrincipal(page)).toHaveCount(0);
    const cartao = page.getByRole('region', { name: `Lazer de ${nome}` });
    await expect(cartao).toContainText('Cinema lazer E2E');
    await expect(cartao).not.toContainText('Pizza lazer E2E');

    await cartao.getByRole('button', { name: `Editar direito de ${nome}` }).click();
    await page.getByLabel('Direito do mês').fill('500');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(cartao.getByText(/^R\$\s*440,00$/)).toBeVisible();

    // Confirmar lazer: libera o disponível, mostra a data e o rodapé some.
    await expect(page.getByText('Confirmar lazer')).toBeVisible();
    await page.getByRole('button', { name: 'Confirmar lazer' }).click();
    await expect(cartao.getByText(/^Liberado em \d{2}\/\d{2}$/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Confirmar lazer' })).toHaveCount(0);

    await aguardarEspacoNaJanela();
    // O plano reconhece o passo 4 pronto.
    await page.getByRole('button', { name: 'Voltar' }).click();
    await esperarTela(page, 'Planejar');
    await expect(cartaoDoPlano(page)).toContainText('1 de 1 liberado');
    await page.getByRole('link', { name: /Lazer de cada um/ }).click();
    await esperarTela(page, 'Lazer de cada um');

    await aguardarEspacoNaJanela();
    // Direito maior depois da liberação: o cartão avisa, e Refazer atualiza o valor liberado.
    await cartao.getByRole('button', { name: `Editar direito de ${nome}` }).click();
    await page.getByLabel('Direito do mês').fill('600');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(cartao.getByText(/O valor mudou desde a liberação/)).toBeVisible();
    await cartao.getByRole('button', { name: `Refazer o lazer de ${nome}` }).click();
    await expect(cartao.getByText(/O valor mudou desde a liberação/)).toHaveCount(0);
    await expect(cartao.getByText(/R\$\s*540,00 liberados/)).toBeVisible();

    await aguardarEspacoNaJanela();
    // Desfazer pede confirmação em painel e devolve o "Confirmar lazer".
    await cartao.getByRole('button', { name: `Desfazer o lazer de ${nome}` }).click();
    const painelDesfazer = page.getByRole('dialog', { name: `Desfazer o lazer de ${nome}?` });
    await expect(painelDesfazer).toBeVisible();
    await painelDesfazer.getByRole('button', { name: 'Desfazer', exact: true }).click();
    await expect(painelDesfazer).toHaveCount(0);
    await expect(cartao.getByText(/Liberado em/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Confirmar lazer' })).toBeVisible();
  });
});
