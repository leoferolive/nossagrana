import { useEffect } from 'react';

import { useAuthSessionStore } from '@/stores/auth-session.store';
import { useMembrosStore } from '@/stores/membros.store';
import { usuarioIdDoToken } from '@/utils/usuario-do-token';

/**
 * Os membros da família (carregados uma vez por família), o id do usuário logado e se ele é admin
 * ("sou admin" = o papel dele na lista de membros, a mesma regra que a API aplica).
 */
export const useMembrosDaFamilia = (familiaId: string) => {
  const membros = useMembrosStore((s) => s.membros);
  const carregando = useMembrosStore((s) => s.carregando);
  const erro = useMembrosStore((s) => s.erro);
  const usuarioId = usuarioIdDoToken(useAuthSessionStore((s) => s.accessToken));

  useEffect(() => {
    void useMembrosStore.getState().buscar(familiaId);
  }, [familiaId]);

  const souAdmin = membros.some((m) => m.usuarioId === usuarioId && m.role === 'admin');
  const tentarDeNovo = () => void useMembrosStore.getState().buscar(familiaId);
  return { membros, usuarioId, souAdmin, carregando, erro, tentarDeNovo };
};
