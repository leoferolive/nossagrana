import type { TransacaoListResponse } from '@nossagrana/types';
import { Link } from 'react-router';

import { CAMINHOS } from '../../routes/caminhos';
import { nomeDoMes } from '../../utils/date';
import { LinhaDeLancamento } from '../extrato/linha-de-lancamento';

type Transacao = TransacaoListResponse['transacoes'][number];

interface UltimosLancamentosProps {
  mes: string;
  /** Lançamentos do mês, em qualquer ordem. */
  transacoes: Transacao[];
  carregando: boolean;
  falhou: boolean;
  onTentarDeNovo: () => void;
}

const QUANTOS = 2;

/** Os mais recentes: data do lançamento e, no mesmo dia, o último a ser criado. */
const maisRecentes = (transacoes: Transacao[]): Transacao[] =>
  [...transacoes]
    .sort(
      (a, b) =>
        b.data.slice(0, 10).localeCompare(a.data.slice(0, 10)) ||
        b.criadoEm.localeCompare(a.criadoEm),
    )
    .slice(0, QUANTOS);

const Aviso = ({ children }: { children: string }) => (
  <p className="px-1 py-4 text-center text-sm text-text-muted">{children}</p>
);

const Corpo = ({
  mes,
  transacoes,
  carregando,
  falhou,
  onTentarDeNovo,
}: UltimosLancamentosProps) => {
  if (falhou) {
    return (
      <div className="flex flex-col items-center gap-1 py-3">
        <Aviso>Não foi possível carregar os lançamentos</Aviso>
        <button
          type="button"
          onClick={onTentarDeNovo}
          className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold text-success underline"
        >
          Tentar de novo
        </button>
      </div>
    );
  }
  if (transacoes.length === 0 && carregando) {
    return (
      <div
        role="status"
        aria-label="Carregando os lançamentos"
        className="animate-pulse space-y-2 rounded-[14px] bg-panel p-3.5 shadow-soft"
      >
        <div className="h-9 rounded-lg bg-surface-hover" />
        <div className="h-9 rounded-lg bg-surface-hover" />
      </div>
    );
  }
  if (transacoes.length === 0) return <Aviso>{`Nenhum lançamento em ${nomeDoMes(mes)}`}</Aviso>;
  return (
    <ul className="divide-y divide-border-soft overflow-hidden rounded-[14px] bg-panel shadow-soft">
      {maisRecentes(transacoes).map((transacao) => (
        <LinhaDeLancamento key={transacao.id} transacao={transacao} />
      ))}
    </ul>
  );
};

/**
 * "Últimos lançamentos" do Início: os dois mais recentes do mês, com a linha do Extrato (tocar
 * abre a edição), e o link "Ver extrato" no mesmo mês. Precisa do `ExtratoContexto`.
 */
export const UltimosLancamentos = (props: UltimosLancamentosProps) => (
  <section aria-labelledby="ultimos-lancamentos" className="mx-3.5">
    <div className="flex items-center justify-between gap-3 px-1.5 pb-1">
      <h2 id="ultimos-lancamentos" className="text-[15px] font-extrabold text-text">
        Últimos lançamentos
      </h2>
      <Link
        to={`${CAMINHOS.extrato}?mes=${props.mes}`}
        className="inline-flex min-h-11 items-center text-sm font-extrabold text-success hover:underline"
      >
        Ver extrato
      </Link>
    </div>
    <Corpo {...props} />
  </section>
);
