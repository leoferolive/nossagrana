import type { PlanoMes, PlanoMesPasso } from '@nossagrana/types';
import { describe, expect, it } from 'vitest';

import { situacaoDosPassos } from './plano-mes';

const passo = (quantidade: number, lancados: number): PlanoMesPasso => ({
  itens: [],
  quantidade,
  lancados,
  subtotal: '0.00',
});

const pessoa = (liberada: boolean) => ({
  usuarioId: 'u',
  nome: 'Pessoa',
  direito: '100.00',
  desconto: '0.00',
  compras: [],
  disponivel: '100.00',
  excedente: '0.00',
  liberacao: liberada
    ? {
        id: 'l',
        direito: '100.00',
        desconto: '0.00',
        valor: '100.00',
        transacaoId: null,
        liberadoEm: '2026-11-17',
      }
    : null,
});

const plano = (
  passos: [PlanoMesPasso, PlanoMesPasso, PlanoMesPasso],
  pessoas: ReturnType<typeof pessoa>[] = [],
): PlanoMes => ({
  mes: '2026-11',
  passos: { receitas: passos[0], contasFixas: passos[1], cofrinhos: passos[2] },
  lazer: { categoriaLazerConfigurada: true, mesVencimento: '2026-11', cartoesSemDias: [], pessoas },
  sobra: '0.00',
});

const estados = (p: PlanoMes) => situacaoDosPassos(p).map((s) => s.estado);

describe('situacaoDosPassos', () => {
  it('tudo pendente: o primeiro passo fica em andamento', () => {
    const p = plano([passo(2, 0), passo(5, 0), passo(1, 0)], [pessoa(false)]);
    expect(estados(p)).toEqual(['andamento', 'pendente', 'pendente', 'pendente']);
  });

  it('passo 1 pronto: o 2 passa a andamento', () => {
    const p = plano([passo(2, 2), passo(5, 3), passo(1, 0)], [pessoa(false)]);
    expect(estados(p)).toEqual(['pronto', 'andamento', 'pendente', 'pendente']);
  });

  it('passo sem itens conta como pronto', () => {
    const p = plano([passo(2, 2), passo(0, 0), passo(1, 0)], [pessoa(false)]);
    expect(estados(p)).toEqual(['pronto', 'pronto', 'andamento', 'pendente']);
  });

  it('tudo pronto: nenhum em andamento', () => {
    const p = plano([passo(2, 2), passo(5, 5), passo(1, 1)], [pessoa(true), pessoa(true)]);
    expect(estados(p)).toEqual(['pronto', 'pronto', 'pronto', 'pronto']);
  });

  it('passo 4 sem pessoas fica pronto (nada a liberar)', () => {
    const p = plano([passo(2, 2), passo(5, 5), passo(1, 1)], []);
    expect(estados(p)[3]).toBe('pronto');
  });

  it('passo 4 com uma pessoa sem liberação fica em andamento', () => {
    const p = plano([passo(2, 2), passo(5, 5), passo(1, 1)], [pessoa(true), pessoa(false)]);
    expect(estados(p)).toEqual(['pronto', 'pronto', 'pronto', 'andamento']);
  });

  it('numera os passos de 1 a 4', () => {
    const p = plano([passo(1, 0), passo(1, 0), passo(1, 0)]);
    expect(situacaoDosPassos(p).map((s) => s.passo)).toEqual([1, 2, 3, 4]);
  });
});
