import { useCallback, useEffect } from 'react';

import { useDashboardStore } from '@/stores/dashboard.store';
import { useTransacaoStore } from '@/stores/transacao.store';

/**
 * O resumo e os limites do mês para o Início. Recarrega ao montar, ao trocar de mês ou de família
 * e quando uma gravação sinaliza mudança (`versao`), sem trocar a tela por "Carregando": os dados
 * do mês seguem visíveis enquanto a resposta nova chega. Dados de outro mês ou família nunca saem
 * daqui (`resumo` e `orcamento` ficam `null` até a primeira resposta da chave atual).
 */
export const useDashboardDoMes = (familiaId: string, mes: string) => {
  const versao = useTransacaoStore((s) => s.versao);
  const daChave = useDashboardStore((s) => s.chave === `${familiaId}|${mes}`);
  const resumo = useDashboardStore((s) => (daChave ? s.resumo : null));
  const orcamento = useDashboardStore((s) => (daChave ? s.orcamento : null));
  const erroResumo = useDashboardStore((s) => (daChave ? s.erroResumo : null));
  const erroOrcamento = useDashboardStore((s) => (daChave ? s.erroOrcamento : null));

  useEffect(() => {
    void useDashboardStore.getState().fetchAll(familiaId, mes);
  }, [familiaId, mes, versao]);

  const recarregar = useCallback(
    () => void useDashboardStore.getState().fetchAll(familiaId, mes),
    [familiaId, mes],
  );
  return { resumo, orcamento, erroResumo, erroOrcamento, recarregar };
};
