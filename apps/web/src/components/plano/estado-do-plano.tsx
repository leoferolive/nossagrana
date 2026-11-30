import { ErrorBanner } from '../error-banner';

interface EstadoDoPlanoProps {
  carregando: boolean;
  erro: string | null;
  onTentarDeNovo: () => void;
}

/** O plano ainda não chegou: o carregando, ou o erro com "Tentar de novo". */
export const EstadoDoPlano = ({ carregando, erro, onTentarDeNovo }: EstadoDoPlanoProps) => {
  if (carregando) {
    return (
      <p role="status" className="px-1 text-xs font-semibold text-text-dim">
        Carregando o plano...
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <ErrorBanner error={erro} />
      <button
        type="button"
        onClick={onTentarDeNovo}
        className="mx-4 inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold text-success underline"
      >
        Tentar de novo
      </button>
    </div>
  );
};
