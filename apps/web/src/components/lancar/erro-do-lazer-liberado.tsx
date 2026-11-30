import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { caminhoDoPasso } from '@/routes/caminhos';
import { ApiError } from '@/services/api-client';

/**
 * Editar ou excluir a despesa criada pela liberação do lazer responde 409
 * (`LANCAMENTO_DE_LIBERACAO_LAZER`). É o único 409 de `PATCH` e `DELETE` em `/transacoes/:id`
 * (o corpo do erro não chega ao Web: `ApiError` guarda só o status).
 */
const ehLazerLiberado = (falha: unknown): boolean =>
  falha instanceof ApiError && falha.status === 409;

/** A mensagem do 409, com o link para o passo 4 do mês do lançamento (AAAA-MM). */
const ErroDoLazerLiberado = ({ mes }: { mes: string }) => (
  <>
    Este é o lazer liberado no plano do mês. Refaça ou desfaça no passo 4.{' '}
    <Link to={caminhoDoPasso('lazer', mes)} className="font-extrabold underline">
      Abrir o passo 4
    </Link>
  </>
);

/**
 * O erro a mostrar de uma gravação (salvar ou excluir): o 409 do lazer liberado vira a mensagem
 * com o link para o passo 4 do mês do lançamento; qualquer outro, a mensagem genérica.
 */
export const erroDaGravacao = (
  gravacao: { erro: string | null; falha: unknown },
  transacao: { data: string } | null | undefined,
): ReactNode =>
  transacao && ehLazerLiberado(gravacao.falha) ? (
    <ErroDoLazerLiberado mes={transacao.data.slice(0, 7)} />
  ) : (
    gravacao.erro
  );
