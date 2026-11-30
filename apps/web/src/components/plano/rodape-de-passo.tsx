interface RodapeDePassoProps {
  /** "2 contas preenchidas". */
  resumo: string;
  /** Soma dos valores preenchidos, já formatada. */
  total: string;
  rotuloDoBotao: string;
  onLancar: () => void;
  desabilitado?: boolean;
  /** Por que o botão está desabilitado; lido pelos leitores de tela junto do botão. */
  motivo?: string;
}

/**
 * Rodapé das telas de passo: o resumo à esquerda (rótulo de 12px e valor 18/800) e o botão
 * primário à direita. Fica colado no fim da área rolável, acima da área segura do iPhone.
 */
export const RodapeDePasso = ({
  resumo,
  total,
  rotuloDoBotao,
  onLancar,
  desabilitado = false,
  motivo,
}: RodapeDePassoProps) => (
  <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-border bg-panel px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
    <div className="min-w-0">
      <p className="text-xs font-semibold text-text-dim">{resumo}</p>
      <p className="text-lg font-extrabold tabular-nums text-text">{total}</p>
    </div>
    <button
      type="button"
      onClick={onLancar}
      disabled={desabilitado}
      aria-describedby={desabilitado && motivo ? 'motivo-do-rodape' : undefined}
      className="h-[54px] shrink-0 rounded-2xl bg-success px-8 text-base font-extrabold text-white transition-colors hover:bg-success-strong disabled:cursor-not-allowed disabled:opacity-50"
    >
      {rotuloDoBotao}
    </button>
    {desabilitado && motivo && (
      <span id="motivo-do-rodape" className="sr-only">
        {motivo}
      </span>
    )}
  </div>
);
