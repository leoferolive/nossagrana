import { useId, type ReactNode } from 'react';

import { useArmadilhaDeFoco } from '@/hooks/use-armadilha-de-foco';

interface PainelDeBaixoProps {
  titulo: string;
  /** Gravando: o fundo e o Escape deixam de fechar o painel. */
  ocupado: boolean;
  onCancelar: () => void;
  /** O botão que abriu o painel: o foco volta a ele ao fechar. */
  devolverFocoPara?: HTMLElement | null;
  children: ReactNode;
}

/**
 * Painel de confirmação ou de edição curta que sobe da base da tela (diálogo central no
 * desktop), com o foco preso nele. Mesmo desenho de `ConfirmarExclusao`, para os painéis do passo 4.
 */
export const PainelDeBaixo = ({
  titulo,
  ocupado,
  onCancelar,
  devolverFocoPara,
  children,
}: PainelDeBaixoProps) => {
  const idTitulo = useId();
  const armadilha = useArmadilhaDeFoco<HTMLDivElement>({
    aoEscape: ocupado ? undefined : onCancelar,
    devolverPara: devolverFocoPara,
  });
  return (
    <div
      {...armadilha}
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      className="fixed inset-0 z-painel flex items-end justify-center bg-black/60 md:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget && !ocupado) onCancelar();
      }}
    >
      <div className="w-full max-w-[520px] rounded-t-[28px] bg-panel px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2.5 md:rounded-[28px] md:pb-5">
        <div className="mb-3 flex justify-center md:hidden">
          <div className="h-1 w-10 rounded-full bg-border-strong" />
        </div>
        <h2 id={idTitulo} className="text-xl font-extrabold tracking-tight text-text">
          {titulo}
        </h2>
        {children}
      </div>
    </div>
  );
};

interface BotoesDoPainelProps {
  rotulo: string;
  tom: 'primario' | 'perigo';
  /** Dentro de um `<form>`: o botão envia o formulário em vez de chamar `onConfirmar`. */
  envia?: boolean;
  ocupado: boolean;
  desabilitado?: boolean;
  onCancelar: () => void;
  onConfirmar?: () => void;
}

const COR_DA_CONFIRMACAO = {
  primario: 'bg-success hover:bg-success-strong',
  perigo: 'bg-danger hover:opacity-90',
} as const;

/** Cancelar (primeiro, para o foco inicial) e a confirmação, de 56px. */
export const BotoesDoPainel = ({
  rotulo,
  tom,
  envia = false,
  ocupado,
  desabilitado = false,
  onCancelar,
  onConfirmar,
}: BotoesDoPainelProps) => (
  <div className="mt-5 flex gap-3">
    <button
      type="button"
      onClick={onCancelar}
      disabled={ocupado}
      className="h-14 flex-1 rounded-2xl border border-border-strong text-base font-bold text-text transition hover:bg-surface disabled:opacity-50"
    >
      Cancelar
    </button>
    <button
      type={envia ? 'submit' : 'button'}
      onClick={envia ? undefined : onConfirmar}
      disabled={ocupado || desabilitado}
      className={`h-14 flex-1 rounded-2xl text-base font-extrabold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${COR_DA_CONFIRMACAO[tom]}`}
    >
      {rotulo}
    </button>
  </div>
);
