import type { PlanoMes } from '@nossagrana/types';

import { deCentavos } from '../cofrinho/cofrinho.centavos.js';
import { mesAnterior } from '../transacao/mes-referencia.service.js';
import { montarLazer } from './plano-mes.lazer.js';
import { montarPassos } from './plano-mes.passos.js';
import { sobraDoPlano } from './plano-mes.regras.js';
import type { CompraDeLazer, PlanoMesRepository } from './plano-mes.types.js';

/**
 * Resumo do plano do mês: passos 1 a 3 (modelos lançados), passo 4 (lazer de
 * cada pessoa, descontado da fatura que vence no mês) e a sobra. Leitura pura:
 * qualquer mês pode ser consultado, inclusive os passados.
 */
export class PlanoMesService {
  constructor(private readonly repository: PlanoMesRepository) {}

  /** @example await service.resumo({ familiaId, mes: '2026-11' }) */
  async resumo(input: { familiaId: string; mes: string }): Promise<PlanoMes> {
    const { familiaId, mes } = input;
    const [modelos, lancados, membros, categoriaLazerId, liberacoes] = await Promise.all([
      this.repository.listarModelosAtivos({ familiaId }),
      this.repository.somarLancadosPorModelo({ familiaId, mesReferencia: mes }),
      this.repository.listarMembros({ familiaId }),
      this.repository.buscarCategoriaLazerId({ familiaId }),
      this.repository.listarLiberacoes({ familiaId, mesReferencia: mes }),
    ]);
    const compras = await this.comprasDeLazer(familiaId, categoriaLazerId, mes);
    const passos = montarPassos(modelos, lancados);
    const lazer = montarLazer({ mes, membros, compras, liberacoes });
    const sobra = sobraDoPlano({
      receitas: passos.subtotaisCentavos.receitas,
      contasFixas: passos.subtotaisCentavos.contasFixas,
      cofrinhos: passos.subtotaisCentavos.cofrinhos,
      direitosLazer: lazer.direitosCentavos,
    });
    return {
      mes,
      passos: {
        receitas: passos.receitas,
        contasFixas: passos.contasFixas,
        cofrinhos: passos.cofrinhos,
      },
      lazer: {
        categoriaLazerConfigurada: categoriaLazerId !== null,
        mesVencimento: mes,
        cartoesSemDias: lazer.cartoesSemDias,
        pessoas: lazer.pessoas,
      },
      sobra: deCentavos(sobra),
    };
  }

  /**
   * A fatura que vence no mês M vem do mês de referência M ou M−1, conforme os
   * dias do cartão; o filtro fino por cartão é feito em `montarLazer`.
   */
  private async comprasDeLazer(
    familiaId: string,
    categoriaLazerId: string | null,
    mes: string,
  ): Promise<CompraDeLazer[]> {
    if (!categoriaLazerId) return [];
    return this.repository.listarComprasDeLazerNoCredito({
      familiaId,
      categoriaLazerId,
      mesesReferencia: [mesAnterior(mes), mes],
    });
  }
}
