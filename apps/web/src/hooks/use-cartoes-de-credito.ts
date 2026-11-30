import { useEffect } from 'react';

import type { CartaoDoLazer } from '@/components/plano/textos-do-lazer';
import { metodoPagamentoService } from '@/services/core-financeiro.service';
import { useMetodoPagamentoStore } from '@/stores/metodo-pagamento.store';
import { aindaEhAFamiliaAtiva } from '@/utils/familia-ativa';

/**
 * Os cartões de crédito ativos da família, com fechamento e vencimento. Carrega as formas de
 * pagamento na store se ainda estiverem vazias (como o painel de lançar); falha não derruba a
 * tela: sem os cartões, os textos dizem só o mês da fatura.
 */
export const useCartoesDeCredito = (familiaId: string): CartaoDoLazer[] => {
  const metodos = useMetodoPagamentoStore((s) => s.metodos);
  const setMetodos = useMetodoPagamentoStore((s) => s.setMetodos);

  useEffect(() => {
    if (!familiaId || metodos.length > 0) return;
    metodoPagamentoService
      .listar(familiaId)
      .then((resposta) => {
        if (aindaEhAFamiliaAtiva(familiaId)) setMetodos(resposta.metodosPagamento);
      })
      .catch(() => {});
  }, [familiaId, metodos.length, setMetodos]);

  return metodos
    .filter((m) => m.tipo === 'credito' && m.ativo)
    .map(({ id, nome, dataFechamento, dataVencimento }) => ({
      id,
      nome,
      dataFechamento,
      dataVencimento,
    }));
};
