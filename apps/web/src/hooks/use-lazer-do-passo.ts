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
const FALHA_DE_PERMISSAO = 'Só quem administra a família pode editar o direito.';

/** Mensagem por código da API (`error.code`); código desconhecido cai na genérica. */
const MENSAGEM_POR_CODIGO: Record<string, string> = {
  MES_FECHADO_PARA_LAZER: 'O mês virou: só o mês corrente libera o lazer. Atualizamos o plano.',
  CATEGORIA_LAZER_AUSENTE:
    'A família precisa ter uma categoria de Lazer ativa para liberar o lazer. Crie uma em Categorias e tente de novo.',
  LIBERACAO_DUPLICADA:
    'Essa pessoa já tem lazer liberado neste mês. Atualizamos o plano; confira e tente de novo.',
  APENAS_ADMIN: 'Só quem administra a família pode fazer isso.',
  FAMILIA_SEM_ACESSO: 'Você não tem acesso a esta família.',
};

const mensagemDeFalha = (erro: unknown, aoNegar: string, nome: string | undefined): string => {
  if (!(erro instanceof ApiError)) return FALHA_PADRAO;
  if (erro.code === 'LIBERACAO_NAO_ENCONTRADA' && nome) {
    return `O lazer de ${nome} já tinha sido desfeito.`;
  }
  if (erro.code && MENSAGEM_POR_CODIGO[erro.code]) return MENSAGEM_POR_CODIGO[erro.code];
  return erro.status === 403 ? aoNegar : FALHA_PADRAO;
};

/** Falhas que indicam plano defasado (mês virou, liberação já feita ou já desfeita): recarrega. */
const PLANO_DEFASADO = new Set([
  'MES_FECHADO_PARA_LAZER',
  'LIBERACAO_DUPLICADA',
  'LIBERACAO_NAO_ENCONTRADA',
]);
const planoDefasado = (falha: unknown): boolean =>
  falha instanceof ApiError &&
  (falha.status === 409 || (falha.code !== undefined && PLANO_DEFASADO.has(falha.code)));

/** Desfazer algo que outra pessoa já desfez: não há o que repetir, então o painel pode fechar. */
const jaDesfeito = (falha: unknown): boolean =>
  falha instanceof ApiError && falha.code === 'LIBERACAO_NAO_ENCONTRADA';

/** A mensagem da falha; plano defasado (mês virou, liberação já feita ou desfeita) também recarrega. */
const registrarFalha = (falha: unknown, aoNegar: string, nome: string | undefined): string => {
  if (planoDefasado(falha)) useTransacaoStore.getState().sinalizarMudanca();
  return mensagemDeFalha(falha, aoNegar, nome);
};

/**
 * As escritas do passo 4: liberar (e refazer, que é liberar a mesma pessoa de novo), desfazer e
 * definir o direito. Uma por vez: o `ref` trava dois toques no mesmo instante, que passariam pela
 * checagem de estado. Liberar leva uma chave de idempotência nova por envio. No sucesso sinaliza
 * a mudança (o plano e o Extrato recarregam) e avisa; na falha mantém a tela e guarda o erro.
 * Cada ação devolve se o painel que a pediu deve fechar: deu certo, ou o desfazer já tinha sido feito
 * por outra pessoa (o erro fica em `erro`, fora do painel).
 */
export const useLazerDoPasso = ({ familiaId, mes }: Opcoes) => {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const travado = useRef(false);

  const executar = async (
    acao: () => Promise<unknown>,
    aviso: string | null,
    { aoNegar = FALHA_PADRAO, nome }: { aoNegar?: string; nome?: string } = {},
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
      setErro(registrarFalha(falha, aoNegar, nome));
      return jaDesfeito(falha);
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
    desfazer: (usuarioId: string, nome: string, aviso: string) =>
      executar(() => planoMesService.desfazerLazer(usuarioId, mes, familiaId), aviso, { nome }),
    definirDireito: (usuarioId: string, valor: string) =>
      executar(() => planoMesService.definirDireito(usuarioId, valor, familiaId), null, {
        aoNegar: FALHA_DE_PERMISSAO,
      }),
  };
};
