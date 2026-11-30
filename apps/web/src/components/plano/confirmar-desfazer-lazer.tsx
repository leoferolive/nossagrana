import { formatBRL } from '@/utils/formatting';
import { decimalParaCentavos } from '@/utils/valor-monetario';

import { BotoesDoPainel, PainelDeBaixo } from './painel-de-baixo';

interface ConfirmarDesfazerLazerProps {
  nome: string;
  /** Valor liberado, como a API devolve (`'40.00'`). */
  valor: string;
  desfazendo: boolean;
  erro?: string | null;
  onCancelar: () => void;
  onConfirmar: () => void;
  /** O botão que abriu a confirmação: o foco volta a ele ao fechar. */
  devolverFocoPara?: HTMLElement | null;
}

/**
 * Painel de confirmação de "Desfazer o lazer", no lugar do `window.confirm`. O foco inicial fica em
 * Cancelar (o primeiro botão): desfazer apaga a despesa que a liberação criou.
 */
export const ConfirmarDesfazerLazer = ({
  nome,
  valor,
  desfazendo,
  erro,
  onCancelar,
  onConfirmar,
  devolverFocoPara,
}: ConfirmarDesfazerLazerProps) => (
  <PainelDeBaixo
    titulo={`Desfazer o lazer de ${nome}?`}
    ocupado={desfazendo}
    onCancelar={onCancelar}
    devolverFocoPara={devolverFocoPara}
  >
    <p className="mt-2 text-[15px] text-text-muted">
      {decimalParaCentavos(valor) === 0 ? (
        `A liberação de ${nome} é desfeita.`
      ) : (
        <>
          A despesa de lazer de {nome}, de{' '}
          <span className="font-semibold tabular-nums text-text">{formatBRL(valor)}</span>, é
          apagada do mês.
        </>
      )}
    </p>
    {erro && (
      <p role="alert" className="mt-3 text-sm font-semibold text-danger">
        {erro}
      </p>
    )}
    <BotoesDoPainel
      rotulo={desfazendo ? 'Desfazendo...' : 'Desfazer'}
      tom="perigo"
      ocupado={desfazendo}
      onCancelar={onCancelar}
      onConfirmar={onConfirmar}
    />
  </PainelDeBaixo>
);
