import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { planoMesService } from '../services/plano-mes.service';
import { itemDoPlano, passoDoPlano, planoDoMes } from '../test/fabricas-plano';

import { PassoRota } from './telas-logadas';

vi.mock('../services/plano-mes.service', () => ({ planoMesService: { obter: vi.fn() } }));
vi.mock('../services/template-transacao.service', () => ({
  templateTransacaoService: { listar: vi.fn(), aplicar: vi.fn() },
}));

const contexto = {
  familiaId: 'f1',
  onNovaTransacao: vi.fn(),
  onEditarTransacao: vi.fn(),
  onLogout: vi.fn(),
};

const montar = () =>
  render(
    <MemoryRouter initialEntries={['/planejar/passo/contas-fixas?mes=2099-01']}>
      <Link to="/planejar/passo/receitas?mes=2099-01">ir para receitas</Link>
      <Link to="/planejar/passo/contas-fixas?mes=2099-02">ir para fevereiro</Link>
      <Routes>
        <Route element={<Outlet context={contexto} />}>
          <Route path="/planejar/passo/:passo" element={<PassoRota />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.mocked(planoMesService.obter).mockImplementation(async (mes) =>
    planoDoMes({
      mes,
      receitas: passoDoPlano([itemDoPlano('Luz', { valorPadrao: '10.00' })]),
      contasFixas: passoDoPlano([itemDoPlano('Luz', { valorPadrao: '10.00' })]),
    }),
  );
});
afterEach(cleanup);

describe('PassoRota > estado do passo', () => {
  it('trocar de passo descarta os valores digitados', async () => {
    montar();
    fireEvent.change(await screen.findByLabelText('Luz'), { target: { value: '55' } });
    fireEvent.click(screen.getByRole('link', { name: 'ir para receitas' }));
    expect(await screen.findByRole('heading', { name: 'Receitas' })).toBeInTheDocument();
    expect(await screen.findByLabelText('Luz')).toHaveValue('');
  });

  it('trocar de mês descarta os valores digitados (não lançam no mês novo)', async () => {
    montar();
    fireEvent.change(await screen.findByLabelText('Luz'), { target: { value: '55' } });
    fireEvent.click(screen.getByRole('link', { name: 'ir para fevereiro' }));
    expect(await screen.findByText('Faltam lançar em fevereiro')).toBeInTheDocument();
    expect(await screen.findByLabelText('Luz')).toHaveValue('');
  });
});
