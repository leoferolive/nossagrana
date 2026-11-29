import type { ReactNode } from 'react';

import { useNavegacao } from '../../routes/use-navegacao';
import { IconVoltar } from '../icons';
import { ALVO_TOQUE_CLASSES } from '../ui/campo-classes';

interface CabecalhoDePassoProps {
  titulo: string;
  /** Passo atual, de 1 a 4. */
  numero: number;
  /** Endereço da tela de origem no mapa, para o voltar de link direto. */
  origem: string;
  /** Ação à direita do título (ex.: "Gerenciar modelos"). */
  acao?: ReactNode;
}

const TOTAL_DE_PASSOS = 4;

const corDoSegmento = (segmento: number, atual: number): string => {
  if (segmento < atual) return 'bg-success';
  return segmento === atual ? 'bg-text' : 'bg-border-strong';
};

/** Quatro segmentos de 4px: pronto em `success`, atual em `text`, pendente em `border-strong`. */
const Segmentos = ({ atual }: { atual: number }) => (
  <div aria-hidden="true" className="flex gap-1.5 px-4 pb-3">
    {Array.from({ length: TOTAL_DE_PASSOS }, (_, indice) => indice + 1).map((segmento) => (
      <span
        key={segmento}
        data-segmento={segmento}
        className={`h-1 flex-1 rounded-full ${corDoSegmento(segmento, atual)}`}
      />
    ))}
  </div>
);

/**
 * Cabeçalho das telas de passo do plano: voltar de 44x44, título 20/800, "Passo N de 4" e os
 * quatro segmentos de progresso. O voltar retorna à tela anterior do app, ou à origem do mapa
 * quando a tela foi aberta por link direto.
 */
export const CabecalhoDePasso = ({ titulo, numero, origem, acao }: CabecalhoDePassoProps) => {
  const { voltarPara } = useNavegacao();
  return (
    <header>
      <div className="flex items-center gap-1 px-2 pb-2 pt-3 md:px-4">
        <button
          type="button"
          aria-label="Voltar"
          onClick={() => voltarPara(origem)}
          className={`${ALVO_TOQUE_CLASSES} shrink-0 rounded-full text-text hover:bg-surface`}
        >
          <IconVoltar size={22} aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-xl font-extrabold leading-tight tracking-[-0.02em] text-text">
            {titulo}
          </h1>
          <p className="text-[13px] font-semibold text-text-dim">
            Passo {numero} de {TOTAL_DE_PASSOS}
          </p>
        </div>
        {acao && <div className="shrink-0 pr-3">{acao}</div>}
      </div>
      <Segmentos atual={numero} />
    </header>
  );
};
