import { useAuthSessionStore } from '@/stores/auth-session.store';

/**
 * A resposta de um pedido feito para `familiaId` ainda vale? Falso se a família ativa mudou nesse
 * meio-tempo: gravar a resposta numa store global (já limpa na troca) mostraria dados da família
 * anterior. Usar na resposta de toda busca que preenche uma store de família.
 */
export const aindaEhAFamiliaAtiva = (familiaId: string): boolean =>
  useAuthSessionStore.getState().familiaIdAtiva === familiaId;
