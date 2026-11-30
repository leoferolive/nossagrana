import type { DashboardResumoResponse } from '@nossagrana/types';

import { nomeDoMes } from '../../utils/date';
import { formatBRL } from '../../utils/formatting';
import { decimalParaCentavos, valorComSinal } from '../../utils/valor-monetario';

interface SaldoDoMesProps {
  mes: string;
  /** `null` enquanto o resumo do mês não chegou. */
  resumo: DashboardResumoResponse | null;
  erro: string | null;
  onTentarDeNovo: () => void;
}

const Esqueleto = () => (
  <div role="status" aria-label="Carregando o saldo" className="animate-pulse">
    <div className="h-4 w-32 rounded bg-surface-hover" />
    <div className="mt-2 h-11 w-56 rounded-lg bg-surface-hover" />
    <div className="mt-3 h-4 w-64 rounded bg-surface-hover" />
  </div>
);

const Erro = ({ texto, onTentarDeNovo }: { texto: string; onTentarDeNovo: () => void }) => (
  <div className="flex flex-col items-start gap-1">
    <p role="alert" className="text-sm font-semibold text-danger">
      {texto}
    </p>
    <button
      type="button"
      onClick={onTentarDeNovo}
      className="inline-flex min-h-11 items-center rounded-full pr-4 text-sm font-extrabold text-success underline"
    >
      Tentar de novo
    </button>
  </div>
);

/**
 * O número principal do Início: "Saldo de novembro" e o saldo em 46/800 (negativo com "−" e em
 * `danger`), com a linha de apoio do que entrou e do que saiu. O erro vale mais que um resumo
 * antigo: o saldo errado enganaria mais que a mensagem.
 */
export const SaldoDoMes = ({ mes, resumo, erro, onTentarDeNovo }: SaldoDoMesProps) => (
  <section aria-label="Saldo do mês" className="px-5">
    {erro && <Erro texto={erro} onTentarDeNovo={onTentarDeNovo} />}
    {!erro && !resumo && <Esqueleto />}
    {!erro && resumo && (
      <>
        <p className="text-[13px] font-semibold text-text-dim">Saldo de {nomeDoMes(mes)}</p>
        <p
          className={`break-words text-[46px] font-extrabold leading-[1.1] tracking-[-0.035em] tabular-nums ${
            decimalParaCentavos(resumo.saldo) < 0 ? 'text-danger' : 'text-text'
          }`}
        >
          {valorComSinal(resumo.saldo)}
        </p>
        <p className="mt-1 flex flex-wrap gap-x-2 text-sm font-semibold tabular-nums">
          <span className="text-success">Entrou {formatBRL(resumo.totalReceitas)}</span>
          <span className="text-text-dim" aria-hidden="true">
            ·
          </span>
          <span className="text-text">saiu {formatBRL(resumo.totalDespesas)}</span>
        </p>
      </>
    )}
  </section>
);
