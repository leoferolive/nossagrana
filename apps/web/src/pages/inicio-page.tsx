import { useMemo, useState } from 'react';

import { ErrorBanner } from '../components/error-banner';
import { ExtratoContexto } from '../components/extrato/extrato-contexto';
import { AvisoDeLimite } from '../components/inicio/aviso-de-limite';
import { CartaoDoPlanoInicio } from '../components/inicio/cartao-do-plano-inicio';
import { ReguaDoMes } from '../components/inicio/regua-do-mes';
import { SaldoDoMes } from '../components/inicio/saldo-do-mes';
import { TopoDoInicio } from '../components/inicio/topo-do-inicio';
import { UltimosLancamentos } from '../components/inicio/ultimos-lancamentos';
import { TourBoasVindas } from '../components/tour-boas-vindas';
import { useCartoesDeCredito } from '../hooks/use-cartoes-de-credito';
import { useDadosDoExtratoDaTela } from '../hooks/use-dados-do-extrato';
import { useDashboardDoMes } from '../hooks/use-dashboard-do-mes';
import { useNomeDaFamilia } from '../hooks/use-nome-da-familia';
import { usePlanoMes } from '../hooks/use-plano-mes';
import { useTransacoesDoMes } from '../hooks/use-transacoes-do-mes';
import { useTransacaoStore } from '../stores/transacao.store';
import { getCurrentMonth, getTodayLocalISO } from '../utils/date';

type Transacao = ReturnType<typeof useTransacaoStore.getState>['transacoes'][number];

interface InicioPageProps {
  familiaId: string;
  onEditarTransacao: (transacao: Transacao) => void;
}

/** Lançamentos do mês em foco; o que a store ainda guarda de outro mês não entra. */
const useLancamentosDoMes = (familiaId: string, mes: string) => {
  const transacoes = useTransacaoStore((s) => s.transacoes);
  const carregando = useTransacaoStore((s) => s.carregando);
  const { falhou, tentarDeNovo } = useTransacoesDoMes(familiaId, mes);
  const doMes = useMemo(() => transacoes.filter((t) => t.mesReferencia === mes), [transacoes, mes]);
  return { transacoes: doMes, carregando, falhou, tentarDeNovo };
};

/**
 * Início, o roteiro "Mês em foco": topo com a família e a pílula de mês, o saldo do mês, a régua,
 * o plano, o aviso de limite estourado e os últimos lançamentos. Cada bloco carrega e falha por
 * conta própria; gravar um lançamento recarrega todos pela `versao` da store de transações.
 */
export const InicioPage = ({ familiaId, onEditarTransacao }: InicioPageProps) => {
  const [mes, setMes] = useState(getCurrentMonth);
  const [erro, setErro] = useState<string | null>(null);
  const nomeDaFamilia = useNomeDaFamilia(familiaId);
  const dashboard = useDashboardDoMes(familiaId, mes);
  const plano = usePlanoMes(familiaId, mes);
  const cartoes = useCartoesDeCredito(familiaId);
  const lancamentos = useLancamentosDoMes(familiaId, mes);
  const { dados } = useDadosDoExtratoDaTela(familiaId, onEditarTransacao, setErro);
  const { resumo } = dashboard;

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <ErrorBanner error={erro} />
      <TourBoasVindas />
      <TopoDoInicio nomeDaFamilia={nomeDaFamilia} mes={mes} onMesChange={setMes} />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 pb-6">
        <SaldoDoMes
          mes={mes}
          resumo={resumo}
          erro={dashboard.erroResumo}
          onTentarDeNovo={dashboard.recarregar}
        />
        {(resumo || dashboard.erroResumo) && (
          <ReguaDoMes
            mes={mes}
            hoje={getTodayLocalISO()}
            receitas={dashboard.erroResumo ? null : (resumo?.totalReceitas ?? null)}
            despesas={dashboard.erroResumo ? null : (resumo?.totalDespesas ?? null)}
            cartoes={cartoes}
          />
        )}
        <CartaoDoPlanoInicio
          mes={mes}
          plano={plano.plano}
          carregando={plano.carregando}
          erro={plano.erro}
          somenteInformar={mes < getCurrentMonth()}
          onTentarDeNovo={plano.recarregar}
        />
        <AvisoDeLimite
          mes={mes}
          limites={dashboard.orcamento ?? []}
          falhou={dashboard.erroOrcamento !== null}
          onTentarDeNovo={dashboard.recarregar}
        />
        <ExtratoContexto.Provider value={dados}>
          <UltimosLancamentos
            mes={mes}
            transacoes={lancamentos.transacoes}
            carregando={lancamentos.carregando}
            falhou={lancamentos.falhou}
            onTentarDeNovo={lancamentos.tentarDeNovo}
          />
        </ExtratoContexto.Provider>
      </div>
    </div>
  );
};
