import { useMemo } from 'react';

import type { CartaoDoLazer } from '../plano/textos-do-lazer';
import { montarRegua, type MarcaDoDia } from '../../utils/regua-do-mes';

interface ReguaDoMesProps {
  mes: string;
  /** Hoje (AAAA-MM-DD), no fuso de São Paulo. */
  hoje: string;
  /** Totais do mês; `null` com o resumo em erro: some a barra, ficam as marcas e as legendas. */
  receitas: string | null;
  despesas: string | null;
  cartoes: CartaoDoLazer[];
}

/**
 * Hoje é a marca alta em verde (com um anel azul quando um cartão fecha hoje), o fechamento do
 * cartão a média em azul e o resto, 8px.
 */
const classesDaMarca = ({ tipo, fechamento }: MarcaDoDia): string => {
  if (tipo === 'hoje') return fechamento ? 'h-3.5 bg-success ring-2 ring-info' : 'h-3.5 bg-success';
  if (fechamento) return 'h-[11px] bg-info';
  return `h-2 ${tipo === 'passado' ? 'bg-regua-passado' : 'bg-regua-futuro'}`;
};

/**
 * A régua do mês: a barra com quanto da renda já saiu e, logo abaixo, uma marca por dia. A
 * comparação entre a barra e a marca de hoje diz se o gasto está à frente do mês. As marcas são
 * decorativas; quem usa leitor de tela ouve o resumo no nome da régua.
 */
export const ReguaDoMes = ({ mes, hoje, receitas, despesas, cartoes }: ReguaDoMesProps) => {
  const regua = useMemo(
    () => montarRegua({ mes, hoje, receitas, despesas, cartoes }),
    [mes, hoje, receitas, despesas, cartoes],
  );
  const { legenda } = regua;
  return (
    <section className="px-5">
      <div role="img" aria-label={regua.nomeAcessivel} className="flex flex-col gap-2.5">
        {regua.preenchimento !== null && (
          <div className="h-2 overflow-hidden rounded-full bg-regua-trilho" aria-hidden="true">
            <div
              className="h-full rounded-full bg-warning-fill"
              style={{ width: `${regua.preenchimento}%` }}
            />
          </div>
        )}
        <div className="flex h-3.5 items-center gap-[3px]" aria-hidden="true">
          {regua.marcas.map((marca) => (
            <span
              key={marca.dia}
              className={`min-w-0 flex-1 rounded-full ${classesDaMarca(marca)}`}
            />
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 text-xs font-semibold text-text-dim">
        <span>{legenda.dia}</span>
        {legenda.gasto && <span>{legenda.gasto}</span>}
      </div>
      {legenda.fechamento && (
        <p className="mt-0.5 text-xs font-semibold text-info">{legenda.fechamento}</p>
      )}
    </section>
  );
};
