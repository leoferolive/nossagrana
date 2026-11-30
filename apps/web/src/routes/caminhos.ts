/** Endereço de cada tela sem parâmetro. Os endereços não mudam entre os PRs da Entrega 2. */
export const CAMINHOS = {
  entrar: '/entrar',
  cadastro: '/cadastro',
  boasVindas: '/boas-vindas',
  familias: '/familias',
  inicio: '/',
  extrato: '/extrato',
  planejar: '/planejar',
  /** Endereço antigo de "Contas do mês": hoje redireciona para o passo 2 do plano. */
  contas: '/planejar/contas',
  limites: '/planejar/limites',
  cofrinhos: '/planejar/cofrinhos',
  mais: '/mais',
  relatorios: '/mais/relatorios',
  historico: '/mais/historico',
  familia: '/mais/familia',
  categorias: '/mais/categorias',
  metodosPagamento: '/mais/metodos-pagamento',
  perfil: '/mais/perfil',
  ajuda: '/mais/ajuda',
} as const;

// Identificadores de tela herdados da navegação por estado: as páginas e o AppShell
// ainda falam nesse vocabulário até o PR seguinte.
const CAMINHO_POR_TELA: Record<string, string> = {
  login: CAMINHOS.entrar,
  'sign-up': CAMINHOS.cadastro,
  onboarding: CAMINHOS.boasVindas,
  'familia-selector': CAMINHOS.familias,
  dashboard: CAMINHOS.inicio,
  extrato: CAMINHOS.extrato,
  planejar: CAMINHOS.planejar,
  orcamento: CAMINHOS.limites,
  cofrinhos: CAMINHOS.cofrinhos,
  mais: CAMINHOS.mais,
  relatorios: CAMINHOS.relatorios,
  historico: CAMINHOS.historico,
  'family-settings': CAMINHOS.familia,
  categorias: CAMINHOS.categorias,
  'metodos-pagamento': CAMINHOS.metodosPagamento,
  perfil: CAMINHOS.perfil,
  ajuda: CAMINHOS.ajuda,
};

const TELA_POR_CAMINHO: Record<string, string> = Object.fromEntries(
  Object.entries(CAMINHO_POR_TELA).map(([tela, caminho]) => [caminho, tela]),
);

const PREFIXO_COFRINHO = `${CAMINHOS.cofrinhos}/`;
const PREFIXO_FATURA = `${CAMINHOS.planejar}/fatura/`;

export const caminhoDoCofrinho = (cofrinhoId: string): string =>
  `${PREFIXO_COFRINHO}${encodeURIComponent(cofrinhoId)}`;

/** Os passos 1 a 3 do plano, que lançam os modelos de lançamento e dividem a mesma tela. */
export type ChaveDoPasso = 'receitas' | 'contas-fixas' | 'cofrinhos';

/** O passo 4 (lazer de cada um) tem tela própria, no mesmo endereço dos demais passos. */
export const CHAVE_DO_LAZER = 'lazer';

const PREFIXO_PASSO = `${CAMINHOS.planejar}/passo/`;

/** Tela de um passo do plano no mês dado (AAAA-MM); sem o mês, a tela usa o mês corrente. */
export const caminhoDoPasso = (
  passo: ChaveDoPasso | typeof CHAVE_DO_LAZER,
  mes?: string,
): string =>
  mes === undefined
    ? `${PREFIXO_PASSO}${passo}`
    : `${PREFIXO_PASSO}${passo}?mes=${encodeURIComponent(mes)}`;

/** Telas de fluxo (os passos do plano) não têm a barra inferior: o rodapé delas é a ação. */
export const ehTelaDeFluxo = (pathname: string): boolean => pathname.startsWith(PREFIXO_PASSO);

export const caminhoDaFatura = (metodoId: string, mes: string): string =>
  `${PREFIXO_FATURA}${encodeURIComponent(metodoId)}?mes=${encodeURIComponent(mes)}`;

/** Traduz o identificador de tela de hoje no endereço; desconhecido cai no Início. */
export const caminhoDaTela = (tela: string): string => CAMINHO_POR_TELA[tela] ?? CAMINHOS.inicio;

/** Caminho inverso, para o AppShell saber a aba ativa; desconhecido cai em `dashboard`. */
export const telaDoCaminho = (pathname: string): string => {
  if (pathname.startsWith(PREFIXO_COFRINHO)) return 'cofrinho-detalhe';
  if (pathname.startsWith(PREFIXO_FATURA)) return 'fatura';
  if (ehTelaDeFluxo(pathname)) return 'passo-do-plano';
  return TELA_POR_CAMINHO[pathname] ?? 'dashboard';
};

/** Endereços que carregam id de outro registro (cofrinho, método de pagamento) no caminho. */
export const ehEnderecoComId = (pathname: string): boolean =>
  pathname.startsWith(PREFIXO_COFRINHO) || pathname.startsWith(PREFIXO_FATURA);

export type AbaDaBarra = 'inicio' | 'extrato' | 'planejar' | 'mais';

const ehCaminhoDaAba = (pathname: string, raiz: string): boolean =>
  pathname === raiz || pathname.startsWith(`${raiz}/`);

/** Aba da barra inferior que fica marcada em cada endereço, inclusive nas telas de segundo nível. */
export const abaDoCaminho = (pathname: string): AbaDaBarra => {
  if (ehCaminhoDaAba(pathname, CAMINHOS.extrato)) return 'extrato';
  if (ehCaminhoDaAba(pathname, CAMINHOS.planejar)) return 'planejar';
  if (ehCaminhoDaAba(pathname, CAMINHOS.mais)) return 'mais';
  return 'inicio';
};
