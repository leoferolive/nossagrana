import type { TransacaoListResponse } from '@nossagrana/types';

type Transacao = TransacaoListResponse['transacoes'][number];

/**
 * De quem é o gasto de lazer, para o metadado da linha do Extrato: "Lazer de Leo" (o dono, ou
 * quem registrou quando não há dono), "Lazer da família", ou "Lazer de ex-membro" quando a pessoa
 * saiu da família. `null` fora da despesa de lazer e enquanto a lista de membros não chegou (para
 * não chamar de "ex-membro" quem só ainda não foi carregado).
 *
 * @param nomesDosMembros nome por id de usuário, dos membros atuais da família.
 */
export const rotuloDoLazer = (
  transacao: Transacao,
  categoriaDeLazer: boolean,
  nomesDosMembros: ReadonlyMap<string, string>,
): string | null => {
  if (transacao.tipo !== 'despesa' || !categoriaDeLazer) return null;
  if (transacao.lazerDaFamilia) return 'Lazer da família';
  if (nomesDosMembros.size === 0) return null;
  const dono = transacao.lazerDeUsuarioId ?? transacao.usuarioRegistrouId;
  return `Lazer de ${nomesDosMembros.get(dono) ?? 'ex-membro'}`;
};
