import type { PlanoMesItem } from '@nossagrana/types';

import { formatBRL } from '../../utils/formatting';
import { nomeDoMes } from '../../utils/date';
import {
  centavosParaDecimal,
  decimalParaCentavos,
  decimalParaDigitado,
} from '../../utils/valor-monetario';
import { IconConfirmar } from '../icons';

import { CampoDeValorEmLista } from './campo-de-valor-em-lista';
import { porQuantidade, type DadosDoPasso } from './passos';

const CARTAO = 'divide-y divide-border-soft overflow-hidden rounded-[18px] bg-panel shadow-soft';

const TituloDaSecao = ({ id, titulo, resumo }: { id: string; titulo: string; resumo: string }) => (
  <div className="flex items-baseline justify-between gap-3 px-1">
    <h2 id={id} className="text-[13px] font-bold text-text-dim">
      {titulo}
    </h2>
    <span className="text-[13px] font-semibold tabular-nums text-text-dim">{resumo}</span>
  </div>
);

interface FaltamLancarProps {
  dados: DadosDoPasso;
  mes: string;
  pendentes: PlanoMesItem[];
  /** Mês passado: as contas aparecem, mas sem campo. */
  somenteLeitura: boolean;
  valores: Record<string, string>;
  invalidos: ReadonlySet<string>;
  onValor: (templateId: string, valor: string) => void;
}

/** "Faltam lançar em novembro": uma linha por conta pendente, com o campo de valor. */
export const FaltamLancar = ({
  dados,
  mes,
  pendentes,
  somenteLeitura,
  valores,
  invalidos,
  onValor,
}: FaltamLancarProps) => (
  <section aria-labelledby="faltam-lancar" className="flex flex-col gap-2">
    <TituloDaSecao
      id="faltam-lancar"
      titulo={`Faltam lançar em ${nomeDoMes(mes)}`}
      resumo={`${pendentes.length} ${porQuantidade(pendentes.length, dados.pendente)}`}
    />
    <ul className={CARTAO}>
      {pendentes.map((item) => (
        <li key={item.templateId}>
          {somenteLeitura ? (
            <LinhaSemCampo item={item} />
          ) : (
            <CampoDeValorEmLista
              nome={item.nome}
              valor={valores[item.templateId] ?? ''}
              placeholder={decimalParaDigitado(item.valorPadrao)}
              invalido={invalidos.has(item.templateId)}
              onChange={(valor) => onValor(item.templateId, valor)}
            />
          )}
        </li>
      ))}
    </ul>
  </section>
);

const LinhaSemCampo = ({ item }: { item: PlanoMesItem }) => (
  <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
    <span className="min-w-0 flex-1 break-words text-[15px] font-semibold text-text">
      {item.nome}
    </span>
    <span className="text-[15px] font-bold tabular-nums text-text-dim">
      {item.valorPadrao === null ? 'Sem valor padrão' : formatBRL(item.valorPadrao)}
    </span>
  </div>
);

/** "Já lançadas": contagem e total no título, e uma linha compacta de 44px por conta. */
export const JaLancadas = ({ itens }: { itens: PlanoMesItem[] }) => {
  const total = itens.reduce((soma, item) => soma + decimalParaCentavos(item.valorLancado), 0);
  return (
    <section aria-labelledby="ja-lancadas" className="flex flex-col gap-2">
      <TituloDaSecao
        id="ja-lancadas"
        titulo="Já lançadas"
        resumo={`${itens.length} · ${formatBRL(centavosParaDecimal(total))}`}
      />
      <ul className={CARTAO}>
        {itens.map((item) => (
          <li key={item.templateId} className="flex min-h-11 items-center gap-3 px-4">
            <span
              role="img"
              aria-label="Lançada"
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success text-white"
            >
              <IconConfirmar size={13} strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 break-words text-[15px] font-semibold text-text">
              {item.nome}
            </span>
            <span className="text-[15px] font-bold tabular-nums text-text">
              {formatBRL(item.valorLancado ?? '0')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};
