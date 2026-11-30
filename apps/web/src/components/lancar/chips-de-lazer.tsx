import { LAZER_DA_FAMILIA } from '@/utils/lazer-do-lancamento';

import { Chip, GrupoDeChips } from './chip';

interface ChipsDeLazerProps {
  membros: { usuarioId: string; nome: string }[];
  /** Quem está logado: aparece primeiro, como "Eu". */
  usuarioId: string | null;
  /** O dono marcado: um id de membro ou `LAZER_DA_FAMILIA`; fora das opções (quem saiu), nenhum chip marca. */
  selecionadoId: string | null;
  onEscolher: (dono: string) => void;
}

/**
 * Lazer de quem: um chip por membro da família (quem está logado primeiro, como "Eu") e "Da
 * família". Só aparece com a categoria de lazer; sempre há um escolhido, então tocar no marcado
 * não desmarca.
 */
export const ChipsDeLazer = ({
  membros,
  usuarioId,
  selecionadoId,
  onEscolher,
}: ChipsDeLazerProps) => {
  const outros = membros.filter((m) => m.usuarioId !== usuarioId);
  return (
    <GrupoDeChips titulo="Lazer de quem">
      {usuarioId && (
        <Chip selecionado={selecionadoId === usuarioId} onClick={() => onEscolher(usuarioId)}>
          Eu
        </Chip>
      )}
      {outros.map((m) => (
        <Chip
          key={m.usuarioId}
          selecionado={selecionadoId === m.usuarioId}
          onClick={() => onEscolher(m.usuarioId)}
        >
          {m.nome}
        </Chip>
      ))}
      <Chip
        selecionado={selecionadoId === LAZER_DA_FAMILIA}
        onClick={() => onEscolher(LAZER_DA_FAMILIA)}
      >
        Da família
      </Chip>
    </GrupoDeChips>
  );
};
