/**
 * Ritmo da suíte dentro do limite de requisições da API.
 *
 * O ambiente isolado roda com o limite de produção ligado: 3 cadastros, 5 logins e 10 refreshes
 * por minuto por IP (`auth.routes.ts`). O servidor recusa `NODE_ENV=test` de propósito, então a
 * suíte não desliga o limite: ela espera a sua vez. Estourar o limite não vira 429 limpo (o login
 * devolve 500, defeito conhecido da API), e um 500 aqui nunca deve ser "tentado de novo" para não
 * esconder erro de verdade; por isso o estouro é evitado antes, não tratado depois.
 *
 * O uso fica num arquivo (`.ritmo/uso-api.json`, ignorado pelo git) e não em memória porque o
 * Playwright troca o processo do worker depois de uma falha, e duas execuções seguidas da suíte
 * precisam enxergar o que a anterior gastou. Em `test-results/` não serve: o Playwright o apaga
 * no começo de cada execução.
 *
 * O arquivo é lido e gravado sem trava porque a suíte roda com um worker só: a fixture automática
 * `tourSuprimido` recusa `--workers` diferente de 1.
 *
 * Além dos limites de cadastro e login, a API tem um limite GLOBAL de 100 requisições por minuto por
 * IP. Toda requisição que os testes fazem à API (helpers, `page.request` e as do próprio navegador)
 * é registrada aqui (`registrarRequisicao`, `contarRequisicoesDaPagina`), e antes de cada teste
 * `aguardarJanelaGlobal` espera a janela de 60 s esvaziar até sobrar espaço para um teste inteiro.
 *
 * `E2E_PAUSA_MS` é o intervalo mínimo entre dois cadastros (padrão: a janela dividida pelo limite,
 * mais folga). Com `E2E_PAUSA_MS=0` só a janela deslizante segue valendo, o que permite uma
 * rajada inicial de cadastros e depois espera.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

export type RotaLimitada = 'cadastro' | 'login';

const LIMITE_POR_JANELA: Record<RotaLimitada, number> = { cadastro: 3, login: 5 };
const JANELA_MS = 60_000;
// Folga para a diferença entre o relógio da suíte e o da API e para a latência da requisição.
const FOLGA_MS = 1_500;
const PAUSA_PADRAO_ENTRE_CADASTROS_MS = Math.ceil(JANELA_MS / LIMITE_POR_JANELA.cadastro) + 1_000;

const PASTA = join(__dirname, '..', '.ritmo');
const ARQUIVO = join(PASTA, 'uso-api.json');

type Uso = Record<RotaLimitada | 'global', number[]>;

/** Teto de requisições por janela de 60 s que a suíte se impõe (a API recusa a partir de 100). */
const TETO_GLOBAL = 90;
/** Quantas requisições um teste comum faz (estimativa com folga): o espaço que a janela deve ter. */
const RESERVA_POR_TESTE = 30;

const usoVazio = (): Uso => ({ cadastro: [], login: [], global: [] });

const lerUso = (): Uso => {
  try {
    const lido = JSON.parse(readFileSync(ARQUIVO, 'utf8')) as Partial<Uso>;
    return {
      cadastro: lido.cadastro ?? [],
      login: lido.login ?? [],
      global: lido.global ?? [],
    };
  } catch {
    return usoVazio();
  }
};

const gravarUso = (uso: Uso): void => {
  mkdirSync(PASTA, { recursive: true });
  writeFileSync(ARQUIVO, JSON.stringify(uso));
};

/** Pausa mínima entre cadastros em ms; `E2E_PAUSA_MS` inválida ou negativa volta ao padrão. */
const pausaEntreCadastrosMs = (): number => {
  const bruto = process.env.E2E_PAUSA_MS;
  if (bruto === undefined || bruto === '') return PAUSA_PADRAO_ENTRE_CADASTROS_MS;
  const valor = Number(bruto);
  return Number.isFinite(valor) && valor >= 0 ? valor : PAUSA_PADRAO_ENTRE_CADASTROS_MS;
};

const dormir = (ms: number): Promise<void> => new Promise((resolver) => setTimeout(resolver, ms));

/** Quanto falta esperar para a rota ter vaga na janela deslizante e respeitar a pausa mínima. */
const esperaNecessariaMs = (rota: RotaLimitada, usos: number[], agora: number): number => {
  const recentes = usos.filter((t) => agora - t < JANELA_MS + FOLGA_MS);
  const ordenados = [...recentes].sort((a, b) => a - b);
  const aguardaJanela =
    ordenados.length >= LIMITE_POR_JANELA[rota]
      ? ordenados[ordenados.length - LIMITE_POR_JANELA[rota]] + JANELA_MS + FOLGA_MS - agora
      : 0;
  const ultimo = ordenados[ordenados.length - 1];
  const aguardaPausa =
    rota === 'cadastro' && ultimo !== undefined ? ultimo + pausaEntreCadastrosMs() - agora : 0;
  return Math.max(0, aguardaJanela, aguardaPausa);
};

/**
 * Espera até a rota ter vaga e a reserva (grava o instante). Toda chamada ao cadastro ou ao login,
 * pela API ou pela interface, precisa passar por aqui antes de acontecer.
 */
export async function reservarVaga(rota: RotaLimitada): Promise<void> {
  for (;;) {
    const uso = lerUso();
    const espera = esperaNecessariaMs(rota, uso[rota], Date.now());
    if (espera <= 0) {
      uso[rota] = [...uso[rota].filter((t) => Date.now() - t < JANELA_MS * 2), Date.now()];
      gravarUso(uso);
      return;
    }
    await dormir(espera);
  }
}

/** Tempo máximo que um passo que reserva vagas pode levar: uma janela inteira mais a pausa. */
export const TEMPO_MAXIMO_DE_VAGA_MS = JANELA_MS * 3;

/** Anota uma requisição à API na janela global. Chamar logo antes de cada requisição. */
export function registrarRequisicao(): void {
  const uso = lerUso();
  const agora = Date.now();
  uso.global = [...uso.global.filter((t) => agora - t < JANELA_MS * 2), agora];
  gravarUso(uso);
}

/** Quanto esperar para a janela global ter no máximo `limite` requisições recentes. */
const esperaGlobalMs = (usos: number[], agora: number, limite: number): number => {
  const recentes = usos.filter((t) => agora - t < JANELA_MS + FOLGA_MS).sort((a, b) => a - b);
  if (recentes.length <= limite) return 0;
  const quemPrecisaSair = recentes[recentes.length - limite - 1];
  return Math.max(0, quemPrecisaSair + JANELA_MS + FOLGA_MS - agora);
};

/**
 * Espera a janela global ter espaço para um teste inteiro: no máximo `TETO_GLOBAL` menos a
 * reserva de um teste, para que o teste seguinte não leve a janela acima do teto.
 */
export async function aguardarJanelaGlobal(): Promise<void> {
  for (;;) {
    const espera = esperaGlobalMs(lerUso().global, Date.now(), TETO_GLOBAL - RESERVA_POR_TESTE);
    if (espera <= 0) return;
    await dormir(espera);
  }
}

/**
 * Para um teste longo: espera a janela global ter espaço para mais `reserva` requisições. O teste
 * chama entre as fases (cada fase cabe na reserva), em vez de uma reserva só no começo, que não
 * cobre o que ele gasta depois.
 */
export async function aguardarEspacoNaJanela(reserva: number = RESERVA_POR_TESTE): Promise<void> {
  for (;;) {
    const espera = esperaGlobalMs(lerUso().global, Date.now(), TETO_GLOBAL - reserva);
    if (espera <= 0) return;
    await dormir(espera);
  }
}

const METODOS_DA_API = ['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch'] as const;

/**
 * Conta as requisições da página: as do navegador para `/api/` (evento `request`) e as feitas por
 * `page.request`, que o evento não enxerga (cada método é embrulhado para registrar antes de chamar).
 */
export function contarRequisicoesDaPagina(page: Page): void {
  page.on('request', (requisicao) => {
    if (new URL(requisicao.url()).pathname.startsWith('/api/')) registrarRequisicao();
  });
  const api = page.request as unknown as Record<string, (...args: unknown[]) => unknown>;
  for (const metodo of METODOS_DA_API) {
    const original = api[metodo].bind(page.request);
    api[metodo] = (...args) => {
      registrarRequisicao();
      return original(...args);
    };
  }
}
