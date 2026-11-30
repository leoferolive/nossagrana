import { useEffect } from 'react';

import { useNomeDaFamiliaStore } from '@/stores/nome-da-familia.store';

/** O nome da família ativa (`null` até chegar), revalidado a cada vez que a tela monta. */
export const useNomeDaFamilia = (familiaId: string): string | null => {
  const nome = useNomeDaFamiliaStore((s) => (s.familiaId === familiaId ? s.nome : null));

  useEffect(() => {
    void useNomeDaFamiliaStore.getState().buscar(familiaId);
  }, [familiaId]);

  return nome;
};
