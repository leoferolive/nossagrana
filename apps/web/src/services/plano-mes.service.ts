import type {
  PlanoMes,
  PlanoMesDireitoLazerResponse,
  PlanoMesLiberacaoResultado,
  PlanoMesLiberarLazerResponse,
  PlanoMesResponse,
} from '@nossagrana/types';

import type { ApiClient } from './api-client';
import { cabecalhoIdempotencia } from './idempotencia';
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

  /** Direito de lazer da pessoa (`valor` decimal "150.00"). Só admin; a API responde 403 aos demais. */
  async definirDireito(
    usuarioId: string,
    valor: string,
    familiaId: string,
  ): Promise<PlanoMesDireitoLazerResponse['data']> {
    const resposta = await this.api.request<PlanoMesDireitoLazerResponse>(
      `/api/plano-mes/direito-lazer/${usuarioId}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Familia-Id': familiaId },
        body: JSON.stringify({ valor }),
      },
    );
    return resposta.data;
  }

  /**
   * Libera o lazer do mês das pessoas (quem já tem liberação é refeito). `chaveIdempotencia` é uma
   * por envio: repetir a mesma requisição com ela não grava a despesa de novo.
   */
  async liberarLazer(
    mes: string,
    usuarioIds: string[],
    familiaId: string,
    chaveIdempotencia: string,
  ): Promise<PlanoMesLiberacaoResultado[]> {
    const resposta = await this.api.request<PlanoMesLiberarLazerResponse>('/api/plano-mes/lazer', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Familia-Id': familiaId,
        ...cabecalhoIdempotencia(chaveIdempotencia),
      },
      body: JSON.stringify({ mes, usuarioIds }),
    });
    return resposta.data.liberacoes;
  }

  /** Desfaz a liberação do lazer da pessoa no mês e apaga a despesa que ela criou. */
  async desfazerLazer(usuarioId: string, mes: string, familiaId: string): Promise<void> {
    await this.api.request(`/api/plano-mes/lazer/${usuarioId}?mes=${encodeURIComponent(mes)}`, {
      method: 'DELETE',
      headers: { 'X-Familia-Id': familiaId },
    });
  }
}

export const planoMesService = new PlanoMesService(lazyApiClient);
