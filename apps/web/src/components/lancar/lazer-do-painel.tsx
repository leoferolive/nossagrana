import type { DadosDoPainel } from '@/hooks/use-dados-do-painel';
import { useMembrosDaFamilia } from '@/hooks/use-membros-da-familia';
import { LAZER_DA_FAMILIA } from '@/utils/lazer-do-lancamento';

import { ChipsDeLazer } from './chips-de-lazer';
import { NotaDoLazer } from './nota-do-lazer';

/** "Lazer de quem" do painel de lançar: os membros vêm da store (carregados na primeira vez). */
export const LazerDeQuem = ({ dados }: { dados: DadosDoPainel }) => {
  const { membros, usuarioId, erro, tentarDeNovo } = useMembrosDaFamilia(dados.familiaId);
  return (
    <ChipsDeLazer
      erro={erro}
      onTentarDeNovo={tentarDeNovo}
      membros={membros}
      usuarioId={usuarioId}
      selecionadoId={dados.lazer.dono}
      onEscolher={(lazerDono) => dados.mudar({ lazerDono })}
    />
  );
};

/** Nome de quem foi marcado: a lista ainda sem chegar dá `null`, e quem saiu da família "ex-membro". */
const nomeDoDono = (
  membros: { usuarioId: string; nome: string }[],
  dono: string | null,
): string | null => {
  if (membros.length === 0 || dono === null) return null;
  return membros.find((m) => m.usuarioId === dono)?.nome ?? 'ex-membro';
};

/** A nota abaixo de "Pago com": em que fatura entra e de que mês de lazer desconta. */
export const NotaDoLazerDoPainel = ({ dados }: { dados: DadosDoPainel }) => {
  const { membros } = useMembrosDaFamilia(dados.familiaId);
  const { campos, lazer, ehCredito } = dados;
  return (
    <NotaDoLazer
      data={campos.data}
      valor={campos.valor}
      cartao={dados.cartaoEscolhido}
      nomeDoDono={nomeDoDono(membros, lazer.dono)}
      daFamilia={lazer.dono === LAZER_DA_FAMILIA}
      numeroParcelas={campos.parcelado && ehCredito ? campos.numeroParcelas : null}
    />
  );
};
