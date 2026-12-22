import { CSRF_HEADER_NAME, CSRF_HEADER_VALUE } from '@nossagrana/types';
import type { AuthRefreshResponse } from '@nossagrana/types';

import { comLockDeRefresh, type LockManagerLike } from './refresh-lock';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    /** Espera pedida pelo servidor (`Retry-After`, em ms), p.ex. no 429 do rate limit. */
    public readonly retryAfterMs?: number,
    /** `error.code` do envelope `{ error: { message, code } }`; ausente se a resposta não trouxe corpo JSON. */
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** `Retry-After` em segundos inteiros (o formato que o rate limit da API envia); outro formato vira `undefined`. */
function lerRetryAfterMs(response: Response): number | undefined {
  const segundos = Number(response.headers.get('Retry-After'));
  return Number.isFinite(segundos) && segundos > 0 ? Math.round(segundos * 1000) : undefined;
}

/** O `error.code` do corpo de uma resposta de erro; corpo vazio, não JSON ou sem código vira `undefined`. */
async function lerCodigoDoErro(response: Response): Promise<string | undefined> {
  try {
    const corpo: unknown = await response.json();
    const codigo = (corpo as { error?: { code?: unknown } } | null)?.error?.code;
    return typeof codigo === 'string' ? codigo : undefined;
  } catch {
    return undefined;
  }
}

/** Corpo de uma resposta OK (JSON, exceto 204) ou, numa resposta de erro, o código dele. */
async function lerResposta(response: Response) {
  if (!response.ok) return { response, body: undefined, codigo: await lerCodigoDoErro(response) };
  const body: unknown = response.status !== 204 ? await response.json() : undefined;
  return { response, body, codigo: undefined };
}

/**
 * Desfecho de uma renovação: `ok`; `sem-sessao` (401/403: cookie inválido); `indisponivel`
 * (5xx, 429, offline ou timeout: o cookie pode seguir válido).
 */
export type ResultadoRefresh = 'ok' | 'sem-sessao' | 'indisponivel';

/** Sem timeout, um refresh pendurado seguraria o lock entre abas e travaria todos os bootstraps. */
const REFRESH_TIMEOUT_MS = 10_000;

interface ApiClientOptions {
  /** Gerenciador de locks entre abas (padrão: `navigator.locks`). */
  locks?: LockManagerLike;
  baseUrl: string;
  fetchFn?: typeof fetch;
  getAccessToken: () => string | null;
  setAccessToken: (accessToken: string) => void;
  clearSession: () => void;
}

interface RequestOptions extends RequestInit {
  skipAuthRetry?: boolean;
  /** Aborta a requisição após este tempo; obrigatório para POSTs que seguram o lock entre abas. */
  timeoutMs?: number;
}

/**
 * Opções dos endpoints que usam o cookie HttpOnly de refresh (login, refresh, logout, #116):
 * `include` para o navegador enviar/aceitar o cookie (também em dev cross-origin) e o
 * cabeçalho CSRF. As demais requisições não levam credenciais.
 */
export function cookieAuthInit(headers: HeadersInit = {}): RequestInit {
  const comCsrf = new Headers(headers);
  comCsrf.set(CSRF_HEADER_NAME, CSRF_HEADER_VALUE);
  return { credentials: 'include', headers: comCsrf };
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;
  private readonly getAccessToken: () => string | null;
  private readonly setAccessToken: (accessToken: string) => void;
  private readonly clearSession: () => void;
  /**
   * Refresh em andamento (single-flight, #153): requisições concorrentes com 401
   * compartilham a mesma promise. Dois refreshes com o mesmo refresh token
   * disparam a detecção de reuso no servidor e revogam todas as sessões.
   */
  private refreshInFlight: Promise<ResultadoRefresh> | null = null;
  private readonly locks: LockManagerLike | undefined;
  /**
   * Logout em curso/concluído: nenhum refresh novo pode começar. Um 401 atrasado de uma
   * requisição enviada antes do logout dispararia um refresh cujo `Set-Cookie` restauraria
   * um refresh rotacionado que o logout nunca revogou. Zerado no próximo login.
   */
  private sessaoEncerrada = false;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl;
    this.fetchFn = options.fetchFn ?? fetch.bind(globalThis);
    this.getAccessToken = options.getAccessToken;
    this.setAccessToken = options.setAccessToken;
    this.clearSession = options.clearSession;
    this.locks = options.locks;
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { skipAuthRetry = false, headers, timeoutMs, ...requestOptions } = options;

    const accessToken = this.getAccessToken();
    // Fetch e leitura do corpo no mesmo timeout: headers sem corpo também segurariam o lock.
    const { response, body, codigo } = await this.comTimeout(timeoutMs, async (signal) => {
      const res = await this.fetchFn(`${this.baseUrl}${path}`, {
        ...requestOptions,
        ...(signal && { signal }),
        headers: this.withAuthHeader(headers, accessToken),
      });
      return lerResposta(res);
    });

    // Sem access token não há sessão a renovar (ex.: 401 de credenciais erradas no login).
    if (response.status === 401 && accessToken && !skipAuthRetry && path !== '/api/auth/refresh') {
      const refreshed = await this.renewSession(accessToken);
      if (refreshed === 'ok') {
        return this.request<T>(path, { ...options, skipAuthRetry: true });
      }
      // Oscilação do servidor no refresh não é sessão inválida: 503 evita o logout por 401 falso.
      if (refreshed === 'indisponivel') {
        throw new ApiError(503, 'Servidor indisponível', undefined);
      }
    }

    if (!response.ok) {
      const message = response.status === 401 ? 'Não autorizado' : 'Erro ao processar requisição';
      throw new ApiError(response.status, message, lerRetryAfterMs(response), codigo);
    }

    return body as T;
  }

  /** Chamado no início do logout, antes de qualquer `await`: bloqueia refreshes novos. */
  encerrarSessao(): void {
    this.sessaoEncerrada = true;
  }

  /** Chamado após um login bem-sucedido: refreshes voltam a ser permitidos. */
  retomarSessao(): void {
    this.sessaoEncerrada = false;
  }

  /**
   * Resolve quando não há refresh em andamento (ou quando o atual termina, mesmo falhando).
   * O logout espera por aqui para revogar o cookie já rotacionado, não o antigo.
   */
  async aguardarRefresh(): Promise<void> {
    await this.refreshInFlight?.catch(() => undefined);
  }

  /**
   * Bootstrap/reload: sem access token em memória, renova pelo cookie (mesmo single-flight e
   * lock entre abas das renovações por 401). `false` = sem sessão (ou servidor indisponível).
   */
  restaurarSessao(): Promise<ResultadoRefresh> {
    if (this.sessaoEncerrada) return Promise.resolve('sem-sessao');
    return this.iniciarRefresh();
  }

  private iniciarRefresh(): Promise<ResultadoRefresh> {
    if (this.refreshInFlight) return this.refreshInFlight;
    this.refreshInFlight = comLockDeRefresh(() => this.refreshAccessToken(), this.locks).finally(
      () => {
        this.refreshInFlight = null;
      },
    );
    return this.refreshInFlight;
  }

  /**
   * Se o access token já mudou desde que a requisição foi enviada, outra
   * requisição concluiu o refresh enquanto esta esperava: basta re-tentar.
   */
  private renewSession(tokenUsed: string | null): Promise<ResultadoRefresh> {
    // O token atual (não o capturado no envio) diz se ainda há sessão: sem ela, não há o que renovar.
    const current = this.getAccessToken();
    if (this.sessaoEncerrada || !current) return Promise.resolve('sem-sessao');
    if (this.refreshInFlight) return this.refreshInFlight;
    if (current !== tokenUsed) return Promise.resolve('ok');
    return this.iniciarRefresh();
  }

  private async refreshAccessToken(): Promise<ResultadoRefresh> {
    const resposta = await this.enviarRefresh();
    if (!resposta) return 'indisponivel';
    if (resposta.status === 401 || resposta.status === 403) {
      this.clearSession();
      return 'sem-sessao';
    }
    if (!resposta.body) return 'indisponivel';
    this.setAccessToken(resposta.body.accessToken);
    return 'ok';
  }

  /**
   * O refresh token vai (e volta) no cookie HttpOnly. Fetch e leitura do JSON ficam dentro do
   * timeout. `null` = rede, timeout ou corpo inválido (transitório).
   */
  private async enviarRefresh(): Promise<{ status: number; body?: AuthRefreshResponse } | null> {
    try {
      return await this.comTimeout(REFRESH_TIMEOUT_MS, async (signal) => {
        const response = await this.fetchFn(`${this.baseUrl}/api/auth/refresh`, {
          ...cookieAuthInit({ 'Content-Type': 'application/json' }),
          method: 'POST',
          body: '{}',
          signal,
        });
        if (!response.ok) return { status: response.status };
        return { status: response.status, body: (await response.json()) as AuthRefreshResponse };
      });
    } catch {
      return null;
    }
  }

  private async comTimeout<R>(
    timeoutMs: number | undefined,
    tarefa: (signal: AbortSignal | undefined) => Promise<R>,
  ): Promise<R> {
    if (timeoutMs === undefined) return tarefa(undefined);
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A corrida garante a rejeição mesmo se o corpo ignorar o abort (ex.: stream travado).
    const expirou = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        abort.abort();
        reject(new DOMException('Tempo esgotado', 'TimeoutError'));
      }, timeoutMs);
    });
    try {
      return await Promise.race([tarefa(abort.signal), expirou]);
    } finally {
      clearTimeout(timer);
    }
  }

  private withAuthHeader(
    headers: HeadersInit | undefined,
    accessToken: string | null,
  ): HeadersInit {
    const parsedHeaders = new Headers(headers);

    if (accessToken) {
      parsedHeaders.set('Authorization', `Bearer ${accessToken}`);
    }

    return parsedHeaders;
  }
}
