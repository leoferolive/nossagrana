import { Link } from 'react-router';

import type { EstadoDoPasso } from '../../utils/plano-mes';
import { IconConfirmar } from '../icons';

interface PassoDoPlanoProps {
  numero: number;
  titulo: string;
  estado: EstadoDoPasso;
  /** "3 de 5 lançadas". */
  situacao: string;
  valor: string;
  /** `receita` pinta o valor de verde; o padrão é o texto comum, com o "−" já no valor. */
  tom?: 'receita' | 'desconto';
  /** Sem destino, a linha só informa (o passo 4 ainda não tem tela). */
  destino?: string;
  /** O passo em andamento ganha o fundo `accent-soft`; desligado, a linha só informa. */
  destacar?: boolean;
}

const NOME_DO_ESTADO: Record<EstadoDoPasso, string> = {
  pronto: 'Pronto',
  andamento: 'Em andamento',
  pendente: 'Pendente',
};

const CLASSES_DO_MARCADOR: Record<EstadoDoPasso, string> = {
  pronto: 'bg-success text-white',
  andamento: 'border-2 border-success text-success',
  pendente: 'border-2 border-border-strong text-text-dim',
};

const Marcador = ({ estado, numero }: { estado: EstadoDoPasso; numero: number }) => (
  <span
    role="img"
    aria-label={NOME_DO_ESTADO[estado]}
    className={`inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold ${CLASSES_DO_MARCADOR[estado]}`}
  >
    {estado === 'pronto' ? <IconConfirmar size={16} strokeWidth={3} aria-hidden="true" /> : numero}
  </span>
);

// py-1.5: duas linhas de texto (15 e 13px) mais 12px de respiro dão 54px, dentro de 48 a 56.
const CLASSES_DA_LINHA = 'flex min-h-12 w-full items-center gap-3 px-4 py-1.5';

/**
 * Uma linha do cartão do plano: marcador de 26px (pronto, em andamento ou pendente), o passo com
 * a situação embaixo e o valor à direita. O passo em andamento ganha o fundo `accent-soft`.
 */
export const PassoDoPlano = ({
  numero,
  titulo,
  estado,
  situacao,
  valor,
  tom = 'desconto',
  destino,
  destacar = true,
}: PassoDoPlanoProps) => {
  const corpo = (
    <>
      <Marcador estado={estado} numero={numero} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="break-words text-[15px] font-bold text-text">{titulo}</span>
        <span className="text-[13px] font-semibold text-text-dim">{situacao}</span>
      </span>
      <span
        className={`text-[15px] font-bold tabular-nums ${tom === 'receita' ? 'text-success' : 'text-text'}`}
      >
        {valor}
      </span>
    </>
  );
  return (
    <li className={destacar && estado === 'andamento' ? 'bg-accent-soft' : undefined}>
      {destino ? (
        <Link to={destino} className={`${CLASSES_DA_LINHA} transition-colors hover:bg-surface`}>
          {corpo}
        </Link>
      ) : (
        <div className={CLASSES_DA_LINHA}>{corpo}</div>
      )}
    </li>
  );
};
