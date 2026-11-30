import type { PlanoMes } from '@nossagrana/types';
import { useCallback, useEffect, useState } from 'react';

import { planoMesService } from '@/services/plano-mes.service';
import { useTransacaoStore } from '@/stores/transacao.store';

interface EstadoDoPlano {
  plano: PlanoMes | null;
  carregando: boolean;
  erro: string | null;
}

const CARREGANDO: EstadoDoPlano = { plano: null, carregando: true, erro: null };

/**
 * O plano do mês da família. Recarrega quando uma gravação sinaliza mudança (`versao`) e descarta
 * a resposta de um mês ou família anterior que chega depois da atual. Ao trocar de mês, não mostra
 * o plano do mês anterior: o valor errado num mês passado enganaria mais que um carregando.
 */
export const usePlanoMes = (familiaId: string, mes: string) => {
  const versao = useTransacaoStore((s) => s.versao);
  const [tentativa, setTentativa] = useState(0);
  const [estado, setEstado] = useState<EstadoDoPlano>(CARREGANDO);

  useEffect(() => {
    let atual = true;
    setEstado((anterior) => ({ ...anterior, carregando: true, erro: null }));
    planoMesService.obter(mes, familiaId).then(
      (plano) => atual && setEstado({ plano, carregando: false, erro: null }),
      () =>
        atual &&
        setEstado({
          plano: null,
          carregando: false,
          erro: 'Não foi possível carregar o plano do mês.',
        }),
    );
    return () => {
      atual = false;
    };
  }, [familiaId, mes, versao, tentativa]);

  // A troca de mês ou de família zera o plano na renderização seguinte ao efeito.
  const planoDoMes = estado.plano?.mes === mes ? estado.plano : null;
  const recarregar = useCallback(() => setTentativa((n) => n + 1), []);
  return { plano: planoDoMes, carregando: estado.carregando, erro: estado.erro, recarregar };
};
