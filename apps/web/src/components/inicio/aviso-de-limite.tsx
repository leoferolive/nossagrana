import type { DashboardOrcamentoItem } from '@nossagrana/types';
import { Link } from 'react-router';

import { CAMINHOS } from '../../routes/caminhos';
import { formatBRL } from '../../utils/formatting';
import { centavosParaDecimal, decimalParaCentavos } from '../../utils/valor-monetario';
import { IconAlerta, IconChevron } from '../icons';

interface AvisoDeLimiteProps {
  /** Mês da pílula (AAAA-MM): o link abre os limites desse mês. */
  mes: string;
  limites: DashboardOrcamentoItem[];
  /** Os limites não carregaram: sem a linha de aviso o usuário acharia que não há estouro. */
  falhou: boolean;
  onTentarDeNovo: () => void;
}

interface Estourado {
  nome: string;
  excessoEmCentavos: number;
}

/**
 * Os limites com excesso real (gasto menos limite, em centavos, maior que zero), do maior para o
 * menor. O `status` da API não serve: ela arredonda o percentual e marca `exceeded` a partir de
 * 100, então R$ 999,60 de R$ 1.000,00 ou gasto igual ao limite pareceriam estourados.
 */
const estourados = (limites: DashboardOrcamentoItem[]): Estourado[] =>
  limites
    .map((limite) => ({
      nome: limite.categoriaNome,
      excessoEmCentavos:
        decimalParaCentavos(limite.totalGasto) - decimalParaCentavos(limite.valorLimite),
    }))
    .filter((limite) => limite.excessoEmCentavos > 0)
    .sort((a, b) => b.excessoEmCentavos - a.excessoEmCentavos);

const textoDoAviso = ([maior, ...outros]: Estourado[]): string =>
  outros.length === 0
    ? `${maior!.nome} passou do limite em ${formatBRL(centavosParaDecimal(maior!.excessoEmCentavos))}`
    : `${maior!.nome} e mais ${outros.length} passaram do limite`;

const FalhaDosLimites = ({ onTentarDeNovo }: { onTentarDeNovo: () => void }) => (
  <p className="mx-5 flex flex-wrap items-center gap-x-2 text-[13px] font-semibold text-text-dim">
    <span role="alert">Não foi possível conferir os limites</span>
    <button
      type="button"
      onClick={onTentarDeNovo}
      className="inline-flex min-h-11 items-center font-extrabold text-success underline"
    >
      Tentar de novo
    </button>
  </p>
);

/**
 * Aviso de limite estourado: a categoria de maior excesso e, havendo mais, quantas passaram
 * junto. Leva a Limites por categoria. Sem limite estourado, não aparece.
 */
export const AvisoDeLimite = ({ mes, limites, falhou, onTentarDeNovo }: AvisoDeLimiteProps) => {
  if (falhou) return <FalhaDosLimites onTentarDeNovo={onTentarDeNovo} />;
  const passaram = estourados(limites);
  if (passaram.length === 0) return null;
  return (
    <Link
      to={`${CAMINHOS.limites}?mes=${mes}`}
      className="mx-5 flex min-h-12 items-center gap-2.5 rounded-[14px] bg-danger-soft px-3.5 text-sm font-bold text-danger"
    >
      <IconAlerta size={20} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 break-words">{textoDoAviso(passaram)}</span>
      <IconChevron size={18} className="shrink-0" aria-hidden="true" />
    </Link>
  );
};
