import { LAZER_DA_FAMILIA } from '@/utils/lazer-do-lancamento';

import { Chip, GrupoDeChips } from './chip';

interface ChipsDeLazerProps {
  membros: { usuarioId: string; nome: string }[];
  /** Quem está logado: aparece primeiro, como "Eu". */
  usuarioId: string | null;
  /** O dono marcado: um id de membro ou `LAZER_DA_FAMILIA`; fora das opções (quem saiu), nenhum chip marca. */
  selecionadoId: string | null;
  onEscolher: (dono: string) => void;
  /** Falha ao carregar os membros: a lista está incompleta, e o aviso oferece tentar de novo. */
  erro?: string | null;
  onTentarDeNovo?: () => void;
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
  erro,
  onTentarDeNovo,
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
      {erro && (
        <p
          role="alert"
          className="flex w-full flex-wrap items-center gap-x-2 text-[13px] font-semibold text-warning"
        >
          Não foi possível carregar a lista de pessoas.
          <button
            type="button"
            onClick={onTentarDeNovo}
            className="inline-flex min-h-11 items-center font-extrabold text-success underline"
          >
            Tentar de novo
          </button>
        </p>
      )}
    </GrupoDeChips>
  );
};
