import type { PlanoMes } from '@nossagrana/types';

import { nomeDoMes } from '../../utils/date';
import { situacaoDosPassos } from '../../utils/plano-mes';
import { LinhasDoPlano } from '../plano/linhas-do-plano';

interface CartaoDoPlanoInicioProps {
  mes: string;
  /** `null` enquanto o plano do mês não chegou. */
  plano: PlanoMes | null;
  carregando: boolean;
  erro: string | null;
  /** Mês passado: as linhas só informam, sem destaque nem link. */
  somenteInformar: boolean;
  onTentarDeNovo: () => void;
}

const Esqueleto = () => (
  <div role="status" aria-label="Carregando o plano" className="animate-pulse space-y-3 p-4">
    {[0, 1, 2, 3].map((linha) => (
      <div key={linha} className="h-8 rounded-lg bg-surface-hover" />
    ))}
  </div>
);

const Falha = ({ onTentarDeNovo }: { onTentarDeNovo: () => void }) => (
  <div className="flex flex-col items-start gap-1 px-4 pb-3">
    <p role="alert" className="text-sm font-semibold text-danger">
      Não foi possível carregar o plano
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

const prontos = (plano: PlanoMes): number =>
  situacaoDosPassos(plano).filter((passo) => passo.estado === 'pronto').length;

/**
 * "Plano de novembro" no Início: as quatro linhas do plano (as mesmas do Planejar), sem a sobra
 * e sem o botão de continuar, e quantos passos já estão prontos. Falha ou carga do plano não
 * derrubam o resto da tela.
 */
export const CartaoDoPlanoInicio = ({
  mes,
  plano,
  carregando,
  erro,
  somenteInformar,
  onTentarDeNovo,
}: CartaoDoPlanoInicioProps) => (
  <section
    aria-labelledby="plano-do-inicio"
    className="mx-3.5 overflow-hidden rounded-[18px] bg-panel shadow-soft"
  >
    <div className="flex items-baseline justify-between gap-3 px-4 pb-1 pt-3.5">
      <h2 id="plano-do-inicio" className="text-[15px] font-extrabold text-text">
        Plano de {nomeDoMes(mes)}
      </h2>
      {plano && !erro && (
        <span className="text-[13px] font-semibold text-text-dim">
          {prontos(plano)} de 4 prontos
        </span>
      )}
    </div>
    {erro && <Falha onTentarDeNovo={onTentarDeNovo} />}
    {!erro && !plano && carregando && <Esqueleto />}
    {!erro && plano && <LinhasDoPlano plano={plano} mes={mes} somenteInformar={somenteInformar} />}
  </section>
);
