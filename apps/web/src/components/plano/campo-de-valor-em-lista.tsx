import { useId } from 'react';

import { CAMPO_CLASSES } from '../ui/campo-classes';

interface CampoDeValorEmListaProps {
  /** Nome da conta: é o rótulo do campo. */
  nome: string;
  valor: string;
  /** O valor padrão do modelo, para a pessoa ver o que o campo vazio significa. */
  placeholder: string;
  onChange: (valor: string) => void;
  /** Texto digitado que não é um valor monetário. */
  invalido?: boolean;
}

/**
 * Uma linha de passo: o nome da conta à esquerda e, à direita, "R$" e o campo de valor de
 * 124x44, raio 10, 16/700 alinhado à direita. Vazio fica no fundo da página; em foco, no do cartão.
 */
export const CampoDeValorEmLista = ({
  nome,
  valor,
  placeholder,
  onChange,
  invalido = false,
}: CampoDeValorEmListaProps) => {
  const id = useId();
  const idDoErro = `${id}-erro`;
  return (
    <div className="px-4 py-2">
      <div className="flex min-h-14 items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="min-w-0 flex-1 break-words text-[15px] font-semibold text-text"
        >
          {nome}
        </label>
        <div className="flex shrink-0 items-center gap-1.5">
          <span aria-hidden="true" className="text-sm font-bold text-text-dim">
            R$
          </span>
          <input
            id={id}
            type="text"
            inputMode="decimal"
            value={valor}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={invalido || undefined}
            aria-describedby={invalido ? idDoErro : undefined}
            className={`${CAMPO_CLASSES} !w-[124px] !bg-bg text-right font-bold tabular-nums focus:!bg-panel ${
              invalido ? '!border-danger' : ''
            }`}
          />
        </div>
      </div>
      {invalido && (
        <p id={idDoErro} className="pb-1 text-right text-[13px] font-semibold text-danger">
          Valor inválido: use até 2 casas decimais, como 130,40.
        </p>
      )}
    </div>
  );
};
