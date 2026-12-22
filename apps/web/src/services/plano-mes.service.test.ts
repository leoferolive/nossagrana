import type { PlanoMes } from '@nossagrana/types';
import { describe, expect, it, vi } from 'vitest';

import type { ApiClient } from './api-client';
import { PlanoMesService } from './plano-mes.service';

const plano = { mes: '2026-11', sobra: '10.00' } as PlanoMes;

describe('PlanoMesService', () => {
  it('pede o plano do mês com o cabeçalho da família e devolve o conteúdo de data', async () => {
    const request = vi.fn().mockResolvedValue({ data: plano });
    const service = new PlanoMesService({ request } as unknown as ApiClient);

    const resultado = await service.obter('2026-11', 'fam-1');

    expect(request).toHaveBeenCalledWith('/api/plano-mes?mes=2026-11', {
      headers: { 'X-Familia-Id': 'fam-1' },
    });
    expect(resultado).toBe(plano);
  });

  it('propaga o erro da API', async () => {
    const request = vi.fn().mockRejectedValue(new Error('falhou'));
    const service = new PlanoMesService({ request } as unknown as ApiClient);
    await expect(service.obter('2026-11', 'fam-1')).rejects.toThrow('falhou');
  });

  describe('lazer', () => {
    const familia = 'fam-1';
    const usuario = '11111111-1111-4111-8111-111111111111';

    it('define o direito com PUT, o valor no corpo e o cabeçalho da família', async () => {
      const request = vi
        .fn()
        .mockResolvedValue({ data: { usuarioId: usuario, direito: '150.00' } });
      const service = new PlanoMesService({ request } as unknown as ApiClient);

      const resultado = await service.definirDireito(usuario, '150.00', familia);

      expect(request).toHaveBeenCalledWith(`/api/plano-mes/direito-lazer/${usuario}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Familia-Id': familia },
        body: JSON.stringify({ valor: '150.00' }),
      });
      expect(resultado).toEqual({ usuarioId: usuario, direito: '150.00' });
    });

    it('libera o lazer com POST, o mês e os ids no corpo e a chave de idempotência', async () => {
      const liberacoes = [{ usuarioId: usuario, acao: 'liberada' }];
      const request = vi.fn().mockResolvedValue({ data: { mes: '2026-11', liberacoes } });
      const service = new PlanoMesService({ request } as unknown as ApiClient);

      const resultado = await service.liberarLazer('2026-11', [usuario], familia, 'chave-1');

      expect(request).toHaveBeenCalledWith('/api/plano-mes/lazer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Familia-Id': familia,
          'Idempotency-Key': 'chave-1',
        },
        body: JSON.stringify({ mes: '2026-11', usuarioIds: [usuario] }),
      });
      expect(resultado).toEqual(liberacoes);
    });

    it('desfaz o lazer de uma pessoa com DELETE e o mês na query', async () => {
      const request = vi.fn().mockResolvedValue(undefined);
      const service = new PlanoMesService({ request } as unknown as ApiClient);

      await service.desfazerLazer(usuario, '2026-11', familia);

      expect(request).toHaveBeenCalledWith(`/api/plano-mes/lazer/${usuario}?mes=2026-11`, {
        method: 'DELETE',
        headers: { 'X-Familia-Id': familia },
      });
    });
  });
});
