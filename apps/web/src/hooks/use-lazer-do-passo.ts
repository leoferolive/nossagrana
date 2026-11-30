import { useRef, useState } from 'react';

import { ApiError } from '@/services/api-client';
import { novaChaveIdempotencia } from '@/services/idempotencia';
import { planoMesService } from '@/services/plano-mes.service';
import { useAvisoStore } from '@/stores/aviso.store';
import { useTransacaoStore } from '@/stores/transacao.store';

interface Opcoes {
  familiaId: string;
  mes: string;
}

const FALHA_PADRAO = 'Não foi possível concluir. Tente de novo.';
const FALHA_DE_CONFLITO =
  'Só o mês corrente libera o lazer, a família precisa ter uma categoria de Lazer ativa e outra liberação pode estar em andamento. Atualizamos o plano; confira e tente de novo.';
const FALHA_DE_PERMISSAO = 'Só quem administra a família pode editar o direito.';

/**
 * A API distingue os 409 por código (`MES_FECHADO_PARA_LAZER`, `CATEGORIA_LAZER_AUSENTE`, disputa
 * de lock), mas o `ApiError` guarda só o status: a mensagem cobre as causas e o plano recarrega.
 */
const mensagemDeFalha = (erro: unknown, aoNegar: string): string => {
  if (!(erro instanceof ApiError)) return FALHA_PADRAO;
  if (erro.status === 403) return aoNegar;
  return erro.status === 409 ? FALHA_DE_CONFLITO : FALHA_PADRAO;
};

/**
 * As escritas do passo 4: liberar (e refazer, que é liberar a mesma pessoa de novo), desfazer e
 * definir o direito. Uma por vez: o `ref` trava dois toques no mesmo instante, que passariam pela
 * checagem de estado. Liberar leva uma chave de idempotência nova por envio. No sucesso sinaliza
 * a mudança (o plano e o Extrato recarregam) e avisa; na falha mantém a tela e guarda o erro.
 * Cada ação devolve se deu certo, para o painel que a pediu saber se fecha.
 */
export const useLazerDoPasso = ({ familiaId, mes }: Opcoes) => {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const travado = useRef(false);

  const executar = async (
    acao: () => Promise<unknown>,
    aviso: string | null,
    aoNegar = FALHA_PADRAO,
  ): Promise<boolean> => {
    if (travado.current) return false;
    travado.current = true;
    setEnviando(true);
    setErro(null);
    try {
      await acao();
      useTransacaoStore.getState().sinalizarMudanca();
      if (aviso) useAvisoStore.getState().mostrar({ mensagem: aviso });
      return true;
    } catch (falha) {
      setErro(mensagemDeFalha(falha, aoNegar));
      // Conflito: o plano mudou (ou o mês virou) por baixo da tela; recarrega para mostrar o real.
      if (falha instanceof ApiError && falha.status === 409) {
        useTransacaoStore.getState().sinalizarMudanca();
      }
      return false;
    } finally {
      travado.current = false;
      setEnviando(false);
    }
  };

  return {
    enviando,
    erro,
    limparErro: () => setErro(null),
    liberar: (usuarioIds: string[], aviso: string) =>
      executar(
        () => planoMesService.liberarLazer(mes, usuarioIds, familiaId, novaChaveIdempotencia()),
        aviso,
      ),
    desfazer: (usuarioId: string, aviso: string) =>
      executar(() => planoMesService.desfazerLazer(usuarioId, mes, familiaId), aviso),
    definirDireito: (usuarioId: string, valor: string) =>
      executar(
        () => planoMesService.definirDireito(usuarioId, valor, familiaId),
        null,
        FALHA_DE_PERMISSAO,
      ),
  };
};
