import { useEffect } from 'react';

import type { CartaoDoLazer } from '@/components/plano/textos-do-lazer';
import { metodoPagamentoService } from '@/services/core-financeiro.service';
import { useMetodoPagamentoStore } from '@/stores/metodo-pagamento.store';
import { aindaEhAFamiliaAtiva } from '@/utils/familia-ativa';

/**
 * Os cartões de crédito ativos da família, com fechamento e vencimento. Revalida as formas de
 * pagamento a cada vez que a tela monta (o dia de fechamento pode ter mudado em outra tela) e
 * mostra o que a store já tem enquanto isso; falha não derruba a tela: sem os cartões, os textos
 * dizem só o mês da fatura.
 */
export const useCartoesDeCredito = (familiaId: string): CartaoDoLazer[] => {
  const metodos = useMetodoPagamentoStore((s) => s.metodos);
  const setMetodos = useMetodoPagamentoStore((s) => s.setMetodos);

  useEffect(() => {
    if (!familiaId) return;
    metodoPagamentoService
      .listar(familiaId)
      .then((resposta) => {
        if (aindaEhAFamiliaAtiva(familiaId)) setMetodos(resposta.metodosPagamento);
      })
      .catch(() => {});
  }, [familiaId, setMetodos]);

  return metodos
    .filter((m) => m.tipo === 'credito' && m.ativo)
    .map(({ id, nome, dataFechamento, dataVencimento }) => ({
      id,
      nome,
      dataFechamento,
      dataVencimento,
    }));
};
