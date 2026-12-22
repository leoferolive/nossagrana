import type { DadosDoPainel } from '@/hooks/use-dados-do-painel';

import { ChipsDeCategoria } from './chips-de-categoria';
import { ChipsDeData } from './chips-de-data';
import { ChipsDePagamento } from './chips-de-pagamento';
import { LazerDeQuem, NotaDoLazerDoPainel } from './lazer-do-painel';
import { MaisOpcoes } from './mais-opcoes';
import { ValorDoLancamento } from './valor-do-lancamento';

interface CamposDoLancamentoProps {
  dados: DadosDoPainel;
  onVoz?: () => void;
  onExcluir?: (botao: HTMLElement) => void;
}

/**
 * Os blocos do painel, de cima para baixo: valor, categoria, lazer de quem (só na categoria de
 * lazer), quando, pago com (com a nota do mês do lazer) e mais opções.
 */
export const CamposDoLancamento = ({ dados, onVoz, onExcluir }: CamposDoLancamentoProps) => {
  const { campos, mudar, editando } = dados;
  return (
    <div className="flex flex-col gap-4">
      <ValorDoLancamento
        valor={campos.valor}
        onChange={(valor) => mudar({ valor })}
        onVoz={editando ? undefined : onVoz}
        focarAoAbrir={!editando}
      />
      <ChipsDeCategoria
        tipo={campos.tipo}
        maisUsadas={dados.maisUsadas}
        todas={dados.opcoesDeCategoria}
        selecionadaId={dados.categoriaIdValido}
        onEscolher={(categoriaId) => mudar({ categoriaId })}
      />
      {dados.lazer.visivel && <LazerDeQuem dados={dados} />}
      <ChipsDeData data={campos.data} onChange={(data) => mudar({ data })} />
      <ChipsDePagamento
        metodos={dados.metodos}
        selecionadoId={campos.metodoPagamentoId}
        onEscolher={(metodoPagamentoId) => mudar({ metodoPagamentoId })}
      />
      {dados.lazer.visivel && <NotaDoLazerDoPainel dados={dados} />}
      <MaisOpcoes
        aberto={dados.maisAberto}
        onAlternar={dados.alternarMais}
        campos={campos}
        mudar={mudar}
        editando={editando}
        ehCredito={dados.ehCredito}
        onExcluir={onExcluir}
      />
    </div>
  );
};
