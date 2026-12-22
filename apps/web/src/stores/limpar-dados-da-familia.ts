import { esquecerBuscasDeCategorias } from '@/hooks/use-categorias-mais-usadas';

import { esquecerBuscasDosCadastros } from '@/services/cadastros-da-familia';

import { useAvisoStore } from './aviso.store';
import { useCategoriaStore } from './categoria.store';
import { useCofrinhoStore } from './cofrinho.store';
import { useDashboardStore } from './dashboard.store';
import { useMembrosStore } from './membros.store';
import { useMetodoPagamentoStore } from './metodo-pagamento.store';
import { useNomeDaFamiliaStore } from './nome-da-familia.store';
import { useTemplateTransacaoStore } from './template-transacao.store';
import { useTransacaoStore } from './transacao.store';

/**
 * Zera todas as stores com dados de uma família. Elas são globais e não guardam a que família
 * pertencem; sem isto, trocar de família ou de conta mostraria dado da anterior até a nova
 * resposta chegar (ou para sempre, se ela falhar). Fica de fora o que não é dado de família:
 * sessão (`auth-session`) e conexão (`websocket`). Nova store com dado de família entra aqui.
 */
export const limparDadosDaFamilia = (): void => {
  esquecerBuscasDeCategorias();
  esquecerBuscasDosCadastros();
  // O "Desfazer" de um aviso pertence à família em que o lançamento foi criado.
  useAvisoStore.getState().fechar();
  useCategoriaStore.setState({ categorias: [], carregando: false, erro: null });
  useCofrinhoStore.getState().reset();
  useDashboardStore.getState().reset();
  useMembrosStore.getState().reset();
  useMetodoPagamentoStore.setState({ metodos: [], carregando: false, erro: null });
  useNomeDaFamiliaStore.getState().reset();
  useTemplateTransacaoStore.setState({ templates: [], carregando: false, erro: null });
  useTransacaoStore.setState({ transacoes: [], carregando: false, erro: null, filtros: {} });
};
