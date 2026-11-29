import type { PlanoMesItem } from '@nossagrana/types';
import { useState } from 'react';

import { CabecalhoDePasso } from '../components/plano/cabecalho-de-passo';
import { FaltamLancar, JaLancadas } from '../components/plano/listas-do-passo';
import { PASSOS_POR_CHAVE, porQuantidade, type DadosDoPasso } from '../components/plano/passos';
import { RodapeDePasso } from '../components/plano/rodape-de-passo';
import { ErrorBanner } from '../components/error-banner';
import { IconConfiguracoes } from '../components/icons';
import { TemplatesGerenciarModal } from '../components/templates-gerenciar-modal';
import { useLancarDoPasso } from '../hooks/use-lancar-do-passo';
import { usePlanoMes } from '../hooks/use-plano-mes';
import { CAMINHOS, type ChaveDoPasso } from '../routes/caminhos';
import { useTemplateTransacaoStore } from '../stores/template-transacao.store';
import { situacaoDosPassos } from '../utils/plano-mes';
import { getCurrentMonth, nomeDoMes } from '../utils/date';
import { formatBRL } from '../utils/formatting';
import { centavosParaDecimal } from '../utils/valor-monetario';

interface PassoDoPlanoPageProps {
  familiaId: string;
  passo: ChaveDoPasso;
  /** Mês do plano (AAAA-MM), vindo do Planejar pelo endereço. */
  mes: string;
}

const SemModelos = ({ dados }: { dados: DadosDoPasso }) => (
  <p className="rounded-[18px] bg-panel px-4 py-5 text-sm font-semibold text-text-muted shadow-soft">
    Nenhum modelo de {dados.pendente[0]} ainda. Crie modelos em &quot;Gerenciar modelos&quot; para
    lançar tudo de uma vez.
  </p>
);

type Lancamento = ReturnType<typeof useLancarDoPasso>;

interface CorpoDoPassoProps {
  dados: DadosDoPasso;
  mes: string;
  itens: PlanoMesItem[];
  somenteLeitura: boolean;
  lancamento: Lancamento;
}

/** O que há para fazer no passo: o que falta lançar, o que já foi lançado e o erro do envio. */
const CorpoDoPasso = ({ dados, mes, itens, somenteLeitura, lancamento }: CorpoDoPassoProps) => {
  const pendentes = itens.filter((item) => !item.lancado);
  const lancadas = itens.filter((item) => item.lancado);
  return (
    <>
      {itens.length === 0 && <SemModelos dados={dados} />}
      {itens.length > 0 && pendentes.length === 0 && (
        <p className="px-1 text-sm font-semibold text-text-muted">
          Tudo lançado em {nomeDoMes(mes)}.
        </p>
      )}
      {pendentes.length > 0 && (
        <FaltamLancar
          dados={dados}
          mes={mes}
          pendentes={pendentes}
          somenteLeitura={somenteLeitura}
          valores={lancamento.valores}
          invalidos={lancamento.invalidos}
          onValor={lancamento.setValor}
        />
      )}
      {lancadas.length > 0 && <JaLancadas itens={lancadas} />}
      {lancamento.erro && <ErrorBanner error={lancamento.erro} />}
    </>
  );
};

interface EstadoDoPlanoProps {
  carregando: boolean;
  erro: string | null;
  onTentarDeNovo: () => void;
}

const EstadoDoPlano = ({ carregando, erro, onTentarDeNovo }: EstadoDoPlanoProps) => {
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

const BotaoDeModelos = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    aria-label="Gerenciar modelos"
    onClick={onClick}
    className="inline-flex items-center gap-1.5 min-h-11 rounded-full px-3 text-sm font-bold text-success hover:bg-accent-soft"
  >
    <IconConfiguracoes size={16} aria-hidden="true" />
    Modelos
  </button>
);

const motivoDoBloqueio = ({ enviando, invalidos }: Lancamento): string => {
  if (enviando) return 'Lançando, aguarde';
  if (invalidos.size > 0) return 'Corrija os valores inválidos para lançar';
  return 'Preencha ao menos um valor';
};

const RodapeDoLancamento = ({
  dados,
  lancamento,
}: Pick<CorpoDoPassoProps, 'dados' | 'lancamento'>) => {
  const { quantidadePreenchida, enviando } = lancamento;
  const bloqueado = enviando || quantidadePreenchida === 0 || lancamento.invalidos.size > 0;
  return (
    <RodapeDePasso
      resumo={`${quantidadePreenchida} ${porQuantidade(quantidadePreenchida, dados.preenchido)}`}
      total={formatBRL(centavosParaDecimal(lancamento.totalEmCentavos))}
      rotuloDoBotao={enviando ? 'Lançando...' : 'Lançar'}
      desabilitado={bloqueado}
      motivo={motivoDoBloqueio(lancamento)}
      onLancar={() => void lancamento.lancar()}
    />
  );
};

/** O gerenciador de modelos: carrega a lista ao abrir e, ao fechar, recarrega o plano. */
const useModelosDoPasso = (familiaId: string, aoFechar: () => void) => {
  const [aberto, setAberto] = useState(false);
  return {
    aberto,
    abrir: () => {
      // O gerenciador lista o que está na store; ela só é preenchida quando alguém pede.
      void useTemplateTransacaoStore.getState().fetchTemplates(familiaId);
      setAberto(true);
    },
    fechar: () => {
      setAberto(false);
      aoFechar();
    },
  };
};

/**
 * Os passos 1 a 3 do plano (receitas, contas fixas, cofrinhos), todos com o mesmo desenho sobre
 * os modelos de lançamento: o que falta lançar no mês, com um campo de valor por conta, o que já
 * foi lançado e o rodapé que lança as contas preenchidas em lote. Mês passado só mostra.
 */
export const PassoDoPlanoPage = ({ familiaId, passo, mes }: PassoDoPlanoPageProps) => {
  const dados = PASSOS_POR_CHAVE[passo];
  const { plano, carregando, erro, recarregar } = usePlanoMes(familiaId, mes);
  const itens = plano?.passos[dados.noPlano].itens ?? [];
  const pendentes = itens.filter((item) => !item.lancado);
  const somenteLeitura = mes < getCurrentMonth();
  const lancamento = useLancarDoPasso({ familiaId, mes, dados, pendentes });
  const modelos = useModelosDoPasso(familiaId, recarregar);

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <CabecalhoDePasso
        titulo={dados.titulo}
        numero={dados.numero}
        origem={`${CAMINHOS.planejar}?mes=${mes}`}
        acao={<BotaoDeModelos onClick={modelos.abrir} />}
        estados={plano ? situacaoDosPassos(plano).map((s) => s.estado) : undefined}
      />
      <TemplatesGerenciarModal
        open={modelos.aberto}
        onClose={modelos.fechar}
        familiaId={familiaId}
      />
      <div className="flex flex-1 flex-col gap-5 px-3.5 pb-6 md:px-6">
        {plano ? (
          <CorpoDoPasso
            dados={dados}
            mes={mes}
            itens={itens}
            somenteLeitura={somenteLeitura}
            lancamento={lancamento}
          />
        ) : (
          <EstadoDoPlano carregando={carregando} erro={erro} onTentarDeNovo={recarregar} />
        )}
      </div>
      {!somenteLeitura && pendentes.length > 0 && (
        <RodapeDoLancamento dados={dados} lancamento={lancamento} />
      )}
    </div>
  );
};
