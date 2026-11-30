import type { DashboardOrcamentoItem } from '@nossagrana/types';
import { Link } from 'react-router';

import { CAMINHOS } from '../../routes/caminhos';
import { formatBRL } from '../../utils/formatting';
import { centavosParaDecimal, decimalParaCentavos } from '../../utils/valor-monetario';
import { IconAlerta, IconChevron } from '../icons';

interface AvisoDeLimiteProps {
  limites: DashboardOrcamentoItem[];
}

interface Estourado {
  nome: string;
  excessoEmCentavos: number;
}

/** Os limites estourados, do maior excesso para o menor. */
const estourados = (limites: DashboardOrcamentoItem[]): Estourado[] =>
  limites
    .filter((limite) => limite.status === 'exceeded')
    .map((limite) => ({
      nome: limite.categoriaNome,
      excessoEmCentavos:
        decimalParaCentavos(limite.totalGasto) - decimalParaCentavos(limite.valorLimite),
    }))
    .sort((a, b) => b.excessoEmCentavos - a.excessoEmCentavos);

const textoDoAviso = ([maior, ...outros]: Estourado[]): string =>
  outros.length === 0
    ? `${maior!.nome} passou do limite em ${formatBRL(centavosParaDecimal(maior!.excessoEmCentavos))}`
    : `${maior!.nome} e mais ${outros.length} passaram do limite`;

/**
 * Aviso de limite estourado: a categoria de maior excesso e, havendo mais, quantas passaram
 * junto. Leva a Limites por categoria. Sem limite estourado, não aparece.
 */
export const AvisoDeLimite = ({ limites }: AvisoDeLimiteProps) => {
  const passaram = estourados(limites);
  if (passaram.length === 0) return null;
  return (
    <Link
      to={CAMINHOS.limites}
      className="mx-5 flex min-h-12 items-center gap-2.5 rounded-[14px] bg-danger-soft px-3.5 text-sm font-bold text-danger"
    >
      <IconAlerta size={20} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 break-words">{textoDoAviso(passaram)}</span>
      <IconChevron size={18} className="shrink-0" aria-hidden="true" />
    </Link>
  );
};
