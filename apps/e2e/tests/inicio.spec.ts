/**
 * E2E do Início ("Mês em foco"): saldo do mês, linha de apoio, régua, cartão do plano e últimos
 * lançamentos.
 *
 * Estratégia: a categoria e os lançamentos de apoio são criados pela API antes de abrir o app; o
 * teste confere o resultado na interface e depois lança pelo "+" para ver o saldo mudar sem
 * recarregar a página. Os valores são exatos porque a família do teste nasce vazia; o Início usa o
 * mês corrente, o mesmo dos lançamentos (`hojeEmSaoPaulo`).
 */

import { expect, test } from '../fixtures/base.js';
import * as api from '../helpers/api-client.js';
import { hojeEmSaoPaulo } from '../helpers/data.js';
import { lancar } from '../helpers/lancar.js';
import { abrirInicio, esperarTela } from '../helpers/navegacao.js';

/** Cria a categoria de cada tipo e uma receita de R$ 1.000,00 e uma despesa de R$ 250,50 hoje. */
async function lancarReceitaEDespesa(token: string, familiaId: string): Promise<void> {
  const receita = await api.criarCategoria(token, familiaId, {
    nome: 'Salário Início E2E',
    tipo: 'receita',
  });
  const despesa = await api.criarCategoria(token, familiaId, {
    nome: 'Mercado Início E2E',
    tipo: 'despesa',
  });
  const data = hojeEmSaoPaulo();
  await api.criarTransacao(token, familiaId, {
    tipo: 'receita',
    valor: '1000.00',
    categoriaId: receita.id,
    descricao: 'Salário Início E2E',
    data,
  });
  await api.criarTransacao(token, familiaId, {
    tipo: 'despesa',
    valor: '250.50',
    categoriaId: despesa.id,
    descricao: 'Mercado Início E2E',
    data,
  });
}

const saldoDoMes = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Saldo do mês' });

test.describe('Início', () => {
  test('mostra o saldo, o que entrou e saiu, a régua, o plano e os últimos lançamentos', async ({
    page,
    authContext,
    familiaId,
  }) => {
    await lancarReceitaEDespesa(authContext.accessToken, familiaId);
    await abrirInicio(page, authContext, familiaId);

    // Número principal e linha de apoio: 1.000,00 - 250,50 = 749,50.
    await expect(saldoDoMes(page).getByText(/^Saldo de /)).toBeVisible({ timeout: 10_000 });
    await expect(saldoDoMes(page).getByText(/^R\$\s*749,50$/)).toBeVisible();
    await expect(saldoDoMes(page).getByText(/^Entrou R\$\s*1\.000,00$/)).toBeVisible();
    await expect(saldoDoMes(page).getByText(/^saiu R\$\s*250,50$/)).toBeVisible();

    // Régua: 250,50 de 1.000,00 saiu (25%) e a marca de hoje está no mês.
    await expect(
      page.getByRole('img', {
        name: /^Saiu 25% do que entrou; hoje é o dia \d{1,2} de \d{2} do mês$/,
      }),
    ).toBeVisible();

    // Cartão do plano: os quatro passos, sem a sobra e sem botão de continuar.
    const plano = page.getByRole('region', { name: /^Plano de / });
    await expect(plano.getByText(/^\d de 4 prontos$/)).toBeVisible();
    await expect(plano.getByRole('listitem')).toHaveCount(4);
    await expect(plano.getByText('Sobra do plano')).toHaveCount(0);

    // Últimos lançamentos: os dois, com a linha do Extrato, e o link para o extrato do mês.
    const ultimos = page.getByRole('region', { name: 'Últimos lançamentos' });
    await expect(ultimos.getByRole('button', { name: /^Mercado Início E2E,/ })).toBeVisible();
    await expect(ultimos.getByRole('button', { name: /^Salário Início E2E,/ })).toBeVisible();

    await ultimos.getByRole('link', { name: 'Ver extrato' }).click();
    await esperarTela(page, 'Extrato');
    await expect(page).toHaveURL(/\/extrato\?mes=\d{4}-\d{2}$/);
  });

  test('lançar pelo "+" com o Início aberto atualiza o saldo sem recarregar a página', async ({
    page,
    authContext,
    familiaId,
  }) => {
    await lancarReceitaEDespesa(authContext.accessToken, familiaId);
    await abrirInicio(page, authContext, familiaId);
    await expect(saldoDoMes(page).getByText(/^R\$\s*749,50$/)).toBeVisible({ timeout: 10_000 });

    await lancar(page, {
      valor: '100.00',
      categoria: 'Mercado Início E2E',
      descricao: 'Feira E2E',
    });

    // 749,50 - 100,00 = 649,50; a despesa nova entra nos últimos lançamentos.
    await expect(saldoDoMes(page).getByText(/^R\$\s*649,50$/)).toBeVisible({ timeout: 10_000 });
    await expect(saldoDoMes(page).getByText(/^saiu R\$\s*350,50$/)).toBeVisible();
    await expect(
      page
        .getByRole('region', { name: 'Últimos lançamentos' })
        .getByRole('button', { name: /^Feira E2E,/ }),
    ).toBeVisible();
  });
});
