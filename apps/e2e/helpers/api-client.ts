/**
 * HTTP client helper for E2E tests.
 *
 * Uses the native fetch API to call the NossaGrana API directly, bypassing the
 * browser UI. This is useful for setting up and tearing down test data.
 *
 * Routes that require familia scope expect the `x-familia-id` header.
 */

import { aguardarJanelaGlobal, registrarRequisicao, reservarVaga } from './ritmo.js';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000';

// ─── Response types ────────────────────────────────────────────────────────────

interface User {
  id: string;
  nome: string;
  email: string;
}

interface RegisterResponse {
  user: User & { dataCriacao: string };
}

/** Cookie de refresh que a API grava no login (HttpOnly); o navegador do teste o recebe depois. */
export interface CookieDeRefresh {
  name: string;
  value: string;
}

interface LoginResponse {
  accessToken: string;
  refreshCookie: CookieDeRefresh | null;
}

interface Familia {
  id: string;
  nome: string;
  dataCriacao: string;
}

interface FamiliaResponse {
  familia: Familia;
}

interface Categoria {
  id: string;
  familiaId: string;
  nome: string;
  tipo: string;
  ativo: boolean;
  criadoPor: string;
  criadoEm: string;
}

interface CategoriaResponse {
  categoria: Categoria;
}

interface MetodoPagamento {
  id: string;
  familiaId: string;
  nome: string;
  tipo: string;
  dataFechamento: number | null;
  dataVencimento: number | null;
  usuarioDonoId: string;
  ativo: boolean;
  criadoEm: string;
}

interface MetodoPagamentoResponse {
  metodoPagamento: MetodoPagamento;
}

interface Transacao {
  id: string;
  familiaId: string;
  tipo: string;
  valor: string;
  categoriaId: string;
  descricao: string | null;
  data: string;
  mesReferencia: string;
  metodoPagamentoId: string | null;
  usuarioRegistrouId: string;
  recorrente: boolean;
  frequencia: string | null;
  dataFimRecorrencia: string | null;
  parcelado: boolean;
  numeroParcelas: number | null;
  parcelaAtual: number | null;
  valorTotal: string | null;
  valorParcela: string | null;
  transacaoPaiId: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

interface TransacaoResponse {
  transacao: Transacao;
}

// ─── Input types ───────────────────────────────────────────────────────────────

interface RegisterInput {
  nome: string;
  email: string;
  senha: string;
}

interface LoginInput {
  email: string;
  senha: string;
}

interface CategoriaInput {
  nome: string;
  tipo: 'receita' | 'despesa';
}

interface MetodoPagamentoInput {
  nome: string;
  tipo: 'credito' | 'debito' | 'pix' | 'dinheiro';
  dataFechamento?: number | null;
  dataVencimento?: number | null;
}

interface TemplateInput {
  nome: string;
  tipo: 'receita' | 'despesa';
  categoriaId: string;
  valorPadrao?: string | null;
}

interface TransacaoInput {
  tipo: 'receita' | 'despesa';
  valor: string;
  categoriaId: string;
  data: string;
  descricao?: string | null;
  metodoPagamentoId?: string | null;
  parcelado?: boolean;
  numeroParcelas?: number | null;
  recorrente?: boolean;
  frequencia?: 'mensal' | 'semanal' | 'quinzenal' | null;
  dataFimRecorrencia?: string | null;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

async function request<T>(
  method: string,
  path: string,
  options: {
    token?: string;
    familiaId?: string;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};

  // Only set Content-Type when we are actually sending a body, so that
  // body-less requests (e.g. DELETE) do not trigger a Fastify 400 error
  // ("Body cannot be empty when content-type is set to 'application/json'").
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  if (options.familiaId) {
    headers['x-familia-id'] = options.familiaId;
  }

  registrarRequisicao();
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let message = `API ${method} ${path} failed with status ${response.status}`;
    try {
      const errorBody = (await response.json()) as { message?: string };
      if (errorBody.message) {
        message += `: ${errorBody.message}`;
      }
    } catch {
      // ignore JSON parse errors on error bodies
    }
    throw new Error(message);
  }

  // 204 No Content — return empty object cast to T
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  return response.json() as Promise<T>;
}

// ─── Public API ────────────────────────────────────────────────────────────────

/**
 * POST /auth/register
 * Returns the created user. Does NOT return tokens — use `login` to obtain them.
 * Espera a vaga do limite de cadastros (ver `ritmo.ts`).
 */
export async function register(data: RegisterInput): Promise<RegisterResponse> {
  await aguardarJanelaGlobal();
  await reservarVaga('cadastro');
  return request<RegisterResponse>('POST', '/api/auth/register', { body: data });
}

/**
 * POST /auth/login
 * Returns accessToken e o cookie de refresh (HttpOnly, vindo no `Set-Cookie`). Does NOT return
 * user data. O cookie existe para o teste abrir o app já autenticado sem um segundo login, que
 * gastaria outra vaga do limite de 5 logins por minuto.
 */
export async function login(data: LoginInput): Promise<LoginResponse> {
  await reservarVaga('login');
  registrarRequisicao();
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error(`API POST /api/auth/login failed with status ${response.status}`);
  }
  const corpo = (await response.json()) as { accessToken: string };
  return { accessToken: corpo.accessToken, refreshCookie: lerCookieDeRefresh(response) };
}

/** Extrai `nome=valor` do cookie de refresh no `Set-Cookie` do login. */
function lerCookieDeRefresh(response: Response): CookieDeRefresh | null {
  const linha = response.headers.getSetCookie().find((c) => /ng_refresh=/.test(c));
  if (!linha) return null;
  const [par] = linha.split(';');
  const separador = par.indexOf('=');
  return { name: par.slice(0, separador), value: par.slice(separador + 1) };
}

/**
 * POST /familias
 * Creates a new familia for the authenticated user.
 * Requires a valid access token.
 */
export async function criarFamilia(token: string, data: { nome: string }): Promise<Familia> {
  const response = await request<FamiliaResponse>('POST', '/api/familias', {
    token,
    body: data,
  });
  return response.familia;
}

/**
 * POST /transacoes
 * Creates a new transacao within the specified familia.
 * Requires a valid access token and an active familia context (x-familia-id header).
 */
export async function criarTransacao(
  token: string,
  familiaId: string,
  data: TransacaoInput,
): Promise<Transacao> {
  const response = await request<TransacaoResponse>('POST', '/api/transacoes', {
    token,
    familiaId,
    body: data,
  });
  return response.transacao;
}

/**
 * POST /categorias
 * Creates a new categoria within the specified familia.
 * Requires a valid access token and an active familia context (x-familia-id header).
 */
export async function criarCategoria(
  token: string,
  familiaId: string,
  data: CategoriaInput,
): Promise<Categoria> {
  const response = await request<CategoriaResponse>('POST', '/api/categorias', {
    token,
    familiaId,
    body: data,
  });
  return response.categoria;
}

/**
 * POST /metodos-pagamento
 * Creates a new metodo de pagamento within the specified familia.
 * Requires a valid access token and an active familia context (x-familia-id header).
 */
export async function criarMetodoPagamento(
  token: string,
  familiaId: string,
  data: MetodoPagamentoInput,
): Promise<MetodoPagamento> {
  const response = await request<MetodoPagamentoResponse>('POST', '/api/metodos-pagamento', {
    token,
    familiaId,
    body: data,
  });
  return response.metodoPagamento;
}

/**
 * POST /templates-transacao
 * Cria um modelo de lançamento (receita ou conta fixa) da família. Sem cofrinho, o modelo
 * precisa de categoria. Requires a valid access token and an active familia context.
 */
export async function criarTemplate(
  token: string,
  familiaId: string,
  data: TemplateInput,
): Promise<{ id: string; nome: string }> {
  const response = await request<{ template: { id: string; nome: string } }>(
    'POST',
    '/api/templates-transacao',
    { token, familiaId, body: data },
  );
  return response.template;
}

/**
 * DELETE de todos os modelos de lançamento da família. A família nova já vem com modelos padrão
 * (receitas e despesas), que entram nas contagens do plano do mês; o teste que conta "N de M"
 * parte de uma família sem eles para criar exatamente os que vai usar.
 */
export async function removerTodosOsTemplates(token: string, familiaId: string): Promise<void> {
  const { templates } = await request<{ templates: Array<{ id: string }> }>(
    'GET',
    '/api/templates-transacao',
    { token, familiaId },
  );
  for (const { id } of templates) {
    await request<void>('DELETE', `/api/templates-transacao/${id}`, { token, familiaId });
  }
}

/**
 * DELETE /auth/account
 * Tenta excluir a conta do usuário autenticado ao fim de um teste. Hoje a API não tem essa rota
 * (404): os usuários dos testes ficam no banco do ambiente isolado, sem colidir (e-mails únicos
 * por teste), e somem com `docker compose down -v`. O 404 é ignorado de propósito para a limpeza
 * não derrubar o teste; qualquer outro erro continua sendo lançado.
 */
export async function deleteAccount(token: string): Promise<void> {
  try {
    await request<void>('DELETE', '/api/auth/account', { token });
  } catch (erro) {
    if (erro instanceof Error && /status 404/.test(erro.message)) return;
    throw erro;
  }
}
