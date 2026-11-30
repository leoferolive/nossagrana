import { Link, useSearchParams } from 'react-router';

import { CabecalhoAba } from '../components/cabecalho-aba';
import { ErrorBanner } from '../components/error-banner';
import { CartaoDoPlano } from '../components/plano/cartao-do-plano';
import { IconChevron, IconCofrinho, IconCartao, IconOrcamento } from '../components/icons';
import {
  usePlanejar,
  type ContagemDoMes,
  type DiasDoCartao,
  type FaturaDoMes,
} from '../hooks/use-planejar';
import { usePlanoMes } from '../hooks/use-plano-mes';
import { CAMINHOS, caminhoDaFatura } from '../routes/caminhos';
import { getCurrentMonth, mesOuCorrente, shiftMonth } from '../utils/date';

interface PlanejarPageProps {
  familiaId: string;
}

interface LinhaDoPlano {
  chave: string;
  rotulo: string;
  resumo: string | null;
  caminho: string;
  icone: typeof IconCartao;
}

const comPlural = (quantidade: number, singular: string, plural: string): string =>
  quantidade === 1 ? singular : plural;

const resumoDeContagem = (
  contagem: ContagemDoMes | null,
  singular: string,
  plural: string,
): string | null =>
  contagem &&
  `${contagem.parcial} de ${contagem.total} ${comPlural(contagem.parcial, singular, plural)}`;

/** Os dias cadastrados no cartão, sem converter em data: essa regra é da Entrega 4. */
const resumoDeDias = ({ fechamento, vencimento }: DiasDoCartao): string | null => {
  const partes = [
    fechamento !== null && `fecha dia ${fechamento}`,
    vencimento !== null && `vence dia ${vencimento}`,
  ].filter((parte): parte is string => parte !== false);
  return partes.length > 0 ? partes.join(' · ') : null;
};

const resumoDeCofrinhos = (ativos: number | null): string | null =>
  ativos === null ? null : `${ativos} ${comPlural(ativos, 'ativo', 'ativos')}`;

const linhaDeFatura = (fatura: FaturaDoMes, mes: string): LinhaDoPlano => ({
  chave: `fatura-${fatura.metodoId}`,
  rotulo: `Fatura ${fatura.nome}`,
  resumo: resumoDeDias(fatura.dias),
  caminho: caminhoDaFatura(fatura.metodoId, mes),
  icone: IconCartao,
});

const Linha = ({ linha }: { linha: LinhaDoPlano }) => {
  const Icone = linha.icone;
  return (
    <li>
      <Link
        to={linha.caminho}
        className="flex min-h-11 w-full items-center gap-3 px-4 py-3.5 text-[15px] font-semibold text-text transition-colors hover:bg-surface"
      >
        <Icone size={20} className="text-text-muted" aria-hidden="true" />
        <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
          <span className="max-w-full break-words">{linha.rotulo}</span>
          {linha.resumo && (
            <span className="text-[13px] font-semibold tabular-nums text-text-dim">
              {linha.resumo}
            </span>
          )}
        </span>
        <IconChevron size={18} className="text-text-dim" aria-hidden="true" />
      </Link>
    </li>
  );
};

const PlanoDoMes = ({ familiaId, mes }: { familiaId: string; mes: string }) => {
  const { plano, carregando, erro, recarregar } = usePlanoMes(familiaId, mes);
  // O carregando só aparece na primeira carga do mês: ao recarregar, o cartão fica na tela.
  if (carregando && !plano) {
    return (
      <p role="status" className="px-1 text-xs font-semibold text-text-dim">
        Carregando o plano...
      </p>
    );
  }
  if (erro || !plano) {
    return (
      <div className="flex flex-col items-start gap-2">
        <ErrorBanner error={erro} />
        <button
          type="button"
          onClick={recarregar}
          className="mx-4 inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold text-success underline"
        >
          Tentar de novo
        </button>
      </div>
    );
  }
  return <CartaoDoPlano plano={plano} mes={mes} somenteLeitura={mes < getCurrentMonth()} />;
};

/**
 * Planejar: o plano do mês em quatro passos, com a sobra, e o "Acompanhar" com os limites, as
 * faturas e os cofrinhos. Cada resumo do Acompanhar vem de um serviço isolado: uma falha tira só
 * o resumo da própria linha. "Cofrinhos" continua aqui porque é o caminho no celular até a gestão
 * deles (o passo 3 só lança os aportes dos modelos).
 */
export const PlanejarPage = ({ familiaId }: PlanejarPageProps) => {
  // O mês vive no endereço: abrir um passo e voltar mantém o mês. Trocar o mês substitui a
  // entrada do histórico, para o voltar do navegador não passar por cada mês visitado.
  const [params, setParams] = useSearchParams();
  const mes = mesOuCorrente(params.get('mes'));
  const setMes = (novo: string) => setParams({ mes: novo }, { replace: true });
  const { carregando, falhou, resumo } = usePlanejar(familiaId, mes);

  const linhas: LinhaDoPlano[] = [
    {
      chave: 'limites',
      rotulo: 'Limites por categoria',
      resumo: resumoDeContagem(resumo.limites, 'estourado', 'estourados'),
      caminho: CAMINHOS.limites,
      icone: IconOrcamento,
    },
    ...resumo.faturas.map((fatura) => linhaDeFatura(fatura, mes)),
    {
      chave: 'cofrinhos',
      rotulo: 'Cofrinhos',
      resumo: resumoDeCofrinhos(resumo.cofrinhosAtivos),
      caminho: CAMINHOS.cofrinhos,
      icone: IconCofrinho,
    },
  ];

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <CabecalhoAba
        titulo="Planejar"
        mes={mes}
        onMesChange={setMes}
        mesLimite={shiftMonth(getCurrentMonth(), 1)}
      />
      <div className="flex flex-col gap-5 px-3.5 pb-6 md:px-6">
        <PlanoDoMes familiaId={familiaId} mes={mes} />
        <section aria-labelledby="titulo-acompanhar" className="flex flex-col gap-2">
          <h2 id="titulo-acompanhar" className="px-1 text-[13px] font-bold text-text-dim">
            Acompanhar
          </h2>
          {falhou && !carregando && (
            <ErrorBanner error="Não foi possível carregar todos os resumos do mês." />
          )}
          {carregando && (
            <p role="status" className="px-1 text-xs font-semibold text-text-dim">
              Carregando resumos...
            </p>
          )}
          <ul className="divide-y divide-border-soft overflow-hidden rounded-[18px] bg-panel shadow-soft">
            {linhas.map((linha) => (
              <Linha key={linha.chave} linha={linha} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
