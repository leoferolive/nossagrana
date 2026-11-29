import type { PlanoMes } from '@nossagrana/types';
import { Link } from 'react-router';

import { caminhoDoPasso } from '../../routes/caminhos';
import { formatBRL } from '../../utils/formatting';
import { situacaoDosPassos, type SituacaoDoPasso } from '../../utils/plano-mes';
import { decimalParaCentavos, valorComSinal } from '../../utils/valor-monetario';

import { PASSOS_DO_PLANO, passoDoPlano } from './passos';
import { PassoDoPlano } from './passo-do-plano';
import {
  pendenciasDoPlano,
  situacaoDoLazer,
  situacaoDoPasso,
  subtotalDoLazer,
  valorDeDesconto,
} from './textos-do-plano';

interface CartaoDoPlanoProps {
  plano: PlanoMes;
  mes: string;
  /** Mês passado: o plano só informa, sem botão para continuar. */
  somenteLeitura: boolean;
}

const LinhaDeLazer = ({ plano, situacao }: { plano: PlanoMes; situacao: SituacaoDoPasso }) => (
  <PassoDoPlano
    numero={4}
    titulo="Lazer de cada um"
    estado={situacao.estado}
    situacao={situacaoDoLazer(plano)}
    valor={valorDeDesconto(subtotalDoLazer(plano))}
  />
);

const Sobra = ({ sobra }: { sobra: string }) => (
  <div className="border-t border-text px-4 pb-4 pt-3">
    <p className="text-[13px] font-semibold text-text-dim">Sobra do plano</p>
    <p
      className={`text-[26px] font-extrabold leading-tight tabular-nums ${
        decimalParaCentavos(sobra) < 0 ? 'text-danger' : 'text-text'
      }`}
    >
      {valorComSinal(sobra)}
    </p>
  </div>
);

/**
 * O plano do mês como conta de subtrair: receitas em verde, depois contas fixas, cofrinhos e o
 * lazer de cada um com "−", e a sobra embaixo. O botão leva ao passo em andamento (1 a 3; o
 * passo 4 não tem tela nesta entrega).
 */
export const CartaoDoPlano = ({ plano, mes, somenteLeitura }: CartaoDoPlanoProps) => {
  const situacoes = situacaoDosPassos(plano);
  const emAndamento = situacoes.find((s) => s.estado === 'andamento');
  const proximo = PASSOS_DO_PLANO.find((dados) => dados.numero === emAndamento?.passo);
  const pendencias = pendenciasDoPlano(plano);
  return (
    <section aria-label="Plano do mês" className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-[18px] bg-panel shadow-soft">
        <ul className="divide-y divide-border-soft">
          {PASSOS_DO_PLANO.map((dados, indice) => {
            const passo = passoDoPlano(plano, dados);
            return (
              <PassoDoPlano
                key={dados.chave}
                numero={dados.numero}
                titulo={dados.titulo}
                estado={situacoes[indice]!.estado}
                situacao={situacaoDoPasso(passo, dados)}
                valor={
                  dados.numero === 1 ? formatBRL(passo.subtotal) : valorDeDesconto(passo.subtotal)
                }
                tom={dados.numero === 1 ? 'receita' : 'desconto'}
                destino={caminhoDoPasso(dados.chave, mes)}
              />
            );
          })}
          <LinhaDeLazer plano={plano} situacao={situacoes[3]!} />
        </ul>
        <Sobra sobra={plano.sobra} />
        {pendencias.length > 0 && (
          <div className="flex flex-col gap-0.5 px-4 pb-4">
            {pendencias.map((texto) => (
              <p key={texto} className="text-[13px] font-semibold text-warning">
                {texto}
              </p>
            ))}
          </div>
        )}
      </div>
      {proximo && !somenteLeitura && (
        <Link
          to={caminhoDoPasso(proximo.chave, mes)}
          className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-success px-4 text-base font-extrabold text-white transition-colors hover:bg-success-strong"
        >
          {proximo.continuar}
        </Link>
      )}
    </section>
  );
};
