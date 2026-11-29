import type { PlanoMes, PlanoMesResponse } from '@nossagrana/types';

import type { ApiClient } from './api-client';
import { lazyApiClient } from './core-financeiro.service';

export class PlanoMesService {
  constructor(private readonly api: ApiClient) {}

  /** O plano do mês (AAAA-MM) da família: os quatro passos, o lazer por pessoa e a sobra. */
  async obter(mes: string, familiaId: string): Promise<PlanoMes> {
    const resposta = await this.api.request<PlanoMesResponse>(
      `/api/plano-mes?mes=${encodeURIComponent(mes)}`,
      { headers: { 'X-Familia-Id': familiaId } },
    );
    return resposta.data;
  }
}

export const planoMesService = new PlanoMesService(lazyApiClient);
