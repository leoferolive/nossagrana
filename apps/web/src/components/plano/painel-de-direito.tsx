import { useId, useState } from 'react';

import { decimalParaDigitado, digitadoParaDecimal } from '@/utils/valor-monetario';

import { CAMPO_CLASSES } from '../ui/campo-classes';

import { BotoesDoPainel, PainelDeBaixo } from './painel-de-baixo';

interface PainelDeDireitoProps {
  nome: string;
  /** Direito atual, como a API devolve (`'1500.00'`). */
  direito: string;
  salvando: boolean;
  erro?: string | null;
  /** Recebe o valor já como decimal da API (`'1234.50'`). */
  onSalvar: (valor: string) => void;
  onCancelar: () => void;
  devolverFocoPara?: HTMLElement | null;
}

interface CampoDoDireitoProps {
  digitado: string;
  invalido: boolean;
  onChange: (digitado: string) => void;
}

const CampoDoDireito = ({ digitado, invalido, onChange }: CampoDoDireitoProps) => {
  const idCampo = useId();
  const idDoErro = `${idCampo}-erro`;
  return (
    <>
      <label htmlFor={idCampo} className="mt-4 block text-[13px] font-semibold text-text-dim">
        Direito do mês
      </label>
      <div className="mt-1.5 flex items-center gap-2">
        <span aria-hidden="true" className="text-sm font-bold text-text-dim">
          R$
        </span>
        <input
          id={idCampo}
          type="text"
          inputMode="decimal"
          value={digitado}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalido || undefined}
          aria-describedby={invalido ? idDoErro : undefined}
          className={`${CAMPO_CLASSES} text-right font-bold tabular-nums ${invalido ? '!border-danger' : ''}`}
        />
      </div>
      {invalido && (
        <p id={idDoErro} className="mt-1 text-right text-[13px] font-semibold text-danger">
          Valor inválido: use até 2 casas decimais, como 130,40.
        </p>
      )}
    </>
  );
};

/** Painel de baixo para cima para editar o direito de lazer do mês de uma pessoa. */
export const PainelDeDireito = ({
  nome,
  direito,
  salvando,
  erro,
  onSalvar,
  onCancelar,
  devolverFocoPara,
}: PainelDeDireitoProps) => {
  const [digitado, setDigitado] = useState(decimalParaDigitado(direito));
  const valor = digitadoParaDecimal(digitado);
  return (
    <PainelDeBaixo
      titulo={`Direito de lazer de ${nome}`}
      ocupado={salvando}
      onCancelar={onCancelar}
      devolverFocoPara={devolverFocoPara}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valor !== null && !salvando) onSalvar(valor);
        }}
      >
        <CampoDoDireito digitado={digitado} invalido={valor === null} onChange={setDigitado} />
        {erro && (
          <p role="alert" className="mt-3 text-sm font-semibold text-danger">
            {erro}
          </p>
        )}
        <BotoesDoPainel
          rotulo={salvando ? 'Salvando...' : 'Salvar'}
          tom="primario"
          envia
          ocupado={salvando}
          desabilitado={valor === null}
          onCancelar={onCancelar}
        />
      </form>
    </PainelDeBaixo>
  );
};
