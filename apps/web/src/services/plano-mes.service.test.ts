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
});
