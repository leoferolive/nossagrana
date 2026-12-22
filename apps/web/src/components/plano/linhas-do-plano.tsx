import type { PlanoMes } from '@nossagrana/types';

import { caminhoDoPasso } from '../../routes/caminhos';
import { formatBRL } from '../../utils/formatting';
import { situacaoDosPassos } from '../../utils/plano-mes';

import { PASSOS_DO_PLANO, passoDoPlano } from './passos';
import { PassoDoPlano } from './passo-do-plano';
import {
  situacaoDoLazer,
  situacaoDoPasso,
  subtotalDoLazer,
  valorDeDesconto,
} from './textos-do-plano';

interface LinhasDoPlanoProps {
  plano: PlanoMes;
  mes: string;
  /** Sem links nem destaque do passo em andamento (o plano de um mês passado só informa). */
  somenteInformar?: boolean;
}

/** As quatro linhas do plano do mês (marcador, passo, situação e subtotal), na ordem dos passos. */
export const LinhasDoPlano = ({ plano, mes, somenteInformar = false }: LinhasDoPlanoProps) => {
  const situacoes = situacaoDosPassos(plano);
  const comoLinha = { destacar: !somenteInformar };
  return (
    <ul className="divide-y divide-border-soft">
      {PASSOS_DO_PLANO.map((dados, indice) => {
        const passo = passoDoPlano(plano, dados);
        return (
          <PassoDoPlano
            key={dados.chave}
            {...comoLinha}
            numero={dados.numero}
            titulo={dados.titulo}
            estado={situacoes[indice]!.estado}
            situacao={situacaoDoPasso(passo, dados)}
            valor={dados.numero === 1 ? formatBRL(passo.subtotal) : valorDeDesconto(passo.subtotal)}
            tom={dados.numero === 1 ? 'receita' : 'desconto'}
            destino={somenteInformar ? undefined : caminhoDoPasso(dados.chave, mes)}
          />
        );
      })}
      <PassoDoPlano
        {...comoLinha}
        numero={4}
        titulo="Lazer de cada um"
        estado={situacoes[3]!.estado}
        situacao={situacaoDoLazer(plano)}
        valor={valorDeDesconto(subtotalDoLazer(plano))}
        destino={somenteInformar ? undefined : caminhoDoPasso('lazer', mes)}
      />
    </ul>
  );
};
