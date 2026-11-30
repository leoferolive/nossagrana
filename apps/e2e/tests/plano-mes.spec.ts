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
    // O passo 4 (lazer) é do próximo PR: nada de botão "Continuar" depois do passo 3.
    await expect(page.getByRole('link', { name: /^Continuar/ })).toHaveCount(0);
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
});
