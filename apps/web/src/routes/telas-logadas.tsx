import { Navigate, useParams, useSearchParams } from 'react-router';

import { useNomeDoMetodo } from '@/hooks/use-nome-do-metodo';
import { AjudaPage } from '@/pages/ajuda-page';
import { CategoriasPage } from '@/pages/categorias-page';
import { CofrinhoDetalhePage } from '@/pages/cofrinho-detalhe-page';
import { CofrinhosPage } from '@/pages/cofrinhos-page';
import { DashboardPage } from '@/pages/dashboard-page';
import { ExtratoPage } from '@/pages/extrato-page';
import { FamilySettingsPage } from '@/pages/family-settings-page';
import { FaturaPage } from '@/pages/fatura-page';
import { HistoricoPage } from '@/pages/historico-page';
import { MaisPage } from '@/pages/mais-page';
import { MetodosPagamentoPage } from '@/pages/metodos-pagamento-page';
import { OrcamentoPage } from '@/pages/orcamento-page';
import { PerfilPage } from '@/pages/perfil-page';
import { PassoDoPlanoPage } from '@/pages/passo-do-plano-page';
import { PlanejarPage } from '@/pages/planejar-page';
import { RelatoriosPage } from '@/pages/relatorios-page';
import { ehChaveDoPasso, ehPassoDoLazer } from '@/components/plano/passos';
import { PassoLazerPage } from '@/pages/passo-lazer-page';
import { mesOuCorrente } from '@/utils/date';

import { CAMINHOS, caminhoDoPasso } from './caminhos';
import { useContextoLogado } from './contexto-logado';

// Cada rota entrega ao componente da página o que ela não tira sozinha do roteador (a família e
// o contexto de lançar). Na navegação, as páginas falam direto, por `useNavegacao` e pelos cabeçalhos.

export const InicioRota = () => {
  const { familiaId, onNovaTransacao } = useContextoLogado();
  return <DashboardPage familiaId={familiaId} onNovaTransacao={onNovaTransacao} />;
};

export const ExtratoRota = () => {
  const { familiaId, onNovaTransacao, onEditarTransacao } = useContextoLogado();
  return (
    <ExtratoPage
      familiaId={familiaId}
      onNovaTransacao={onNovaTransacao}
      onEditarTransacao={onEditarTransacao}
    />
  );
};

export const PlanejarRota = () => {
  const { familiaId } = useContextoLogado();
  return <PlanejarPage familiaId={familiaId} />;
};

/** O endereço antigo de "Contas do mês" chega ao passo 2 do plano, sem sair do app. */
export const ContasRota = () => <Navigate to={caminhoDoPasso('contas-fixas')} replace />;

/** Os passos 1 a 3 abrem a lista de modelos, o `lazer` abre o passo 4; outro valor volta ao Planejar. */
export const PassoRota = () => {
  const { familiaId } = useContextoLogado();
  const { passo } = useParams();
  const [params] = useSearchParams();
  const mes = mesOuCorrente(params.get('mes'));
  if (ehPassoDoLazer(passo)) {
    return <PassoLazerPage key={`lazer-${mes}`} familiaId={familiaId} mes={mes} />;
  }
  if (!ehChaveDoPasso(passo)) return <Navigate to={CAMINHOS.planejar} replace />;
  // `key`: o que foi digitado num passo ou mês não pode seguir para outro.
  return <PassoDoPlanoPage key={`${passo}-${mes}`} familiaId={familiaId} passo={passo} mes={mes} />;
};

export const LimitesRota = () => {
  const { familiaId } = useContextoLogado();
  return <OrcamentoPage familiaId={familiaId} />;
};

export const CofrinhosRota = () => {
  const { familiaId } = useContextoLogado();
  return <CofrinhosPage familiaId={familiaId} />;
};

export const CofrinhoDetalheRota = () => {
  const { familiaId } = useContextoLogado();
  const { cofrinhoId = '' } = useParams();
  return <CofrinhoDetalhePage familiaId={familiaId} cofrinhoId={cofrinhoId} />;
};

export const FaturaRota = () => {
  const { familiaId } = useContextoLogado();
  const { metodoId = '' } = useParams();
  const [params] = useSearchParams();
  const nome = useNomeDoMetodo(familiaId, metodoId);
  return (
    <FaturaPage
      familiaId={familiaId}
      metodoPagamentoId={metodoId}
      metodoPagamentoNome={nome ?? 'Cartão'}
      mesReferencia={mesOuCorrente(params.get('mes'))}
    />
  );
};

export const MaisRota = () => {
  const { onLogout } = useContextoLogado();
  return <MaisPage onLogout={onLogout} />;
};

export const RelatoriosRota = () => {
  const { familiaId } = useContextoLogado();
  return <RelatoriosPage familiaId={familiaId} />;
};

export const HistoricoRota = () => {
  const { familiaId } = useContextoLogado();
  return <HistoricoPage familiaId={familiaId} />;
};

export const FamiliaRota = () => {
  const { familiaId } = useContextoLogado();
  return <FamilySettingsPage familiaId={familiaId} />;
};

export const CategoriasRota = () => {
  const { familiaId } = useContextoLogado();
  return <CategoriasPage familiaId={familiaId} />;
};

export const MetodosPagamentoRota = () => {
  const { familiaId } = useContextoLogado();
  return <MetodosPagamentoPage familiaId={familiaId} />;
};

export const PerfilRota = () => <PerfilPage />;

export const AjudaRota = () => <AjudaPage />;
