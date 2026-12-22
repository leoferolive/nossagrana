import { Link } from 'react-router';

import { CAMINHOS } from '../../routes/caminhos';
import { formatMesCurto, getCurrentMonth, shiftMonth } from '../../utils/date';
import { IconExpandir, IconFamilia } from '../icons';
import { MonthNav } from '../month-nav';

interface TopoDoInicioProps {
  /** Nome da família ativa; `null` enquanto não chegou (o topo mostra só o avatar genérico). */
  nomeDaFamilia: string | null;
  mes: string;
  onMesChange: (mes: string) => void;
}

/** "Família Silva" vira "FS"; até duas iniciais, em maiúsculas. */
const iniciaisDe = (nome: string): string =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palavra) => palavra.charAt(0).toUpperCase())
    .join('');

const Avatar = ({ nome }: { nome: string | null }) => (
  <span
    aria-hidden="true"
    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-[13px] font-extrabold text-success"
  >
    {nome ? iniciaisDe(nome) : <IconFamilia size={18} />}
  </span>
);

/**
 * Topo do Início: o botão da família (avatar com as iniciais, nome e seta) à esquerda, que leva
 * ao seletor de famílias, e a pílula de mês à direita. O título "Início" fica só para leitor de
 * tela; o desktop já o mostra na TopBar.
 */
export const TopoDoInicio = ({ nomeDaFamilia, mes, onMesChange }: TopoDoInicioProps) => (
  <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-4 md:px-6">
    <h1 className="sr-only">Início</h1>
    <Link
      to={CAMINHOS.familias}
      aria-label={nomeDaFamilia ? `${nomeDaFamilia}, trocar de família` : 'Trocar de família'}
      className="-ml-1 inline-flex min-h-11 min-w-0 flex-1 items-center justify-start gap-2.5 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-surface"
    >
      <Avatar nome={nomeDaFamilia} />
      {nomeDaFamilia && (
        <span className="truncate text-[15px] font-bold text-text">{nomeDaFamilia}</span>
      )}
      <IconExpandir size={18} className="shrink-0 text-text-dim" aria-hidden="true" />
    </Link>
    <MonthNav
      mesReferencia={mes}
      onMesAnterior={() => onMesChange(shiftMonth(mes, -1))}
      onMesProximo={() => onMesChange(shiftMonth(mes, 1))}
      isCurrentMonth={mes >= getCurrentMonth()}
      rotulo={formatMesCurto(mes).replace(' de ', ' ')}
    />
  </header>
);
