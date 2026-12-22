import type { FastifyInstance } from 'fastify';

import { env } from '../config/env.js';

import { InMemoryRevokedTokenRepository } from '../modules/auth/revoked-token.repository.js';
import { InMemoryCategoriaRepository } from '../modules/categoria/categoria.repository.js';
import { InMemoryCofrinhoRepository } from '../modules/cofrinho/cofrinho.in-memory-repository.js';
import { InMemoryMovimentacaoCofrinhoRepository } from '../modules/cofrinho/cofrinho.movimentacao.repository.js';
import { InMemoryFamiliaRepository } from '../modules/familia/familia.repository.js';
import { InMemoryLiberacaoLazerRepository } from '../modules/plano-mes/plano-mes.liberacao.repository.js';
import { InMemoryPlanoMesRepository } from '../modules/plano-mes/plano-mes.repository.in-memory.js';
import { InMemoryMetodoPagamentoRepository } from '../modules/metodo-pagamento/metodo-pagamento.repository.js';
import { InMemoryTransacaoRepository } from '../modules/transacao/transacao.repository.js';
import { InMemoryIdempotenciaRepository } from './idempotencia/idempotencia.repository.js';
import { ModulosReferenciaOwnershipRepository } from './referencia-ownership/referencia-ownership.repository.js';
import { ReferenciaOwnershipValidator } from './referencia-ownership/referencia-ownership.validator.js';

/**
 * Repositórios InMemory compartilhados entre os módulos de UMA instância da app
 * em NODE_ENV=test. Sem isso cada rota tinha o próprio InMemory e uma categoria
 * criada via POST /categorias não existia para POST /transacoes.
 */
export interface RepositoriosInMemoryCompartilhados {
  categorias: InMemoryCategoriaRepository;
  metodosPagamento: InMemoryMetodoPagamentoRepository;
  cofrinhos: InMemoryCofrinhoRepository;
  /** Ledger dos cofrinhos, publicado pela `InMemoryUnitOfWork` das rotas de cofrinho/templates (#59). */
  movimentacoesCofrinho: InMemoryMovimentacaoCofrinhoRepository;
  /** Base publicada pela `InMemoryUnitOfWork` das rotas de transação (#78). */
  transacoes: InMemoryTransacaoRepository;
  /** Chaves de `Idempotency-Key` (#90), publicadas pelas mesmas unidades de trabalho. */
  idempotencia: InMemoryIdempotenciaRepository;
  /** Famílias e vínculos: fonte da posse que o verificador de acesso consulta nos testes de rota (#79). */
  familias: InMemoryFamiliaRepository;
  /** Liberações do lazer do mês (plano do mês): protegem a despesa que lançaram. */
  liberacoesLazer: InMemoryLiberacaoLazerRepository;
  /** Leituras do plano do mês semeadas pelos testes de rota. */
  planoMes: InMemoryPlanoMesRepository;
  /** Refresh tokens revogados e revogação global de sessões (#119), vistos por auth e WebSocket. */
  tokensRevogados: InMemoryRevokedTokenRepository;
}

declare module 'fastify' {
  interface FastifyInstance {
    repositoriosInMemory?: RepositoriosInMemoryCompartilhados;
  }
}

/** O plano do mês lê as liberações do mesmo repositório que a guarda de transações e a liberação gravam. */
function liberacoesEPlanoDoMes() {
  const liberacoesLazer = new InMemoryLiberacaoLazerRepository();
  return { liberacoesLazer, planoMes: new InMemoryPlanoMesRepository(liberacoesLazer) };
}

export function criarRepositoriosInMemoryCompartilhados(): RepositoriosInMemoryCompartilhados {
  return {
    categorias: new InMemoryCategoriaRepository(),
    metodosPagamento: new InMemoryMetodoPagamentoRepository(),
    cofrinhos: new InMemoryCofrinhoRepository(),
    movimentacoesCofrinho: new InMemoryMovimentacaoCofrinhoRepository(),
    transacoes: new InMemoryTransacaoRepository(),
    idempotencia: new InMemoryIdempotenciaRepository(),
    familias: new InMemoryFamiliaRepository(),
    ...liberacoesEPlanoDoMes(),
    tokensRevogados: new InMemoryRevokedTokenRepository(),
  };
}

/** Em NODE_ENV=test, as rotas desta instância da app compartilham os mesmos repositórios. */
export function decorarRepositoriosInMemoryDeTeste(app: FastifyInstance): void {
  if (env.NODE_ENV !== 'test') return;
  app.decorate('repositoriosInMemory', criarRepositoriosInMemoryCompartilhados());
}

/** Plugin registrado isoladamente (sem buildApp) recebe um conjunto próprio. */
export function repositoriosInMemoryDe(
  fastify: FastifyInstance,
): RepositoriosInMemoryCompartilhados {
  return fastify.repositoriosInMemory ?? criarRepositoriosInMemoryCompartilhados();
}

export function validadorReferenciasInMemory(
  repositorios: RepositoriosInMemoryCompartilhados,
): ReferenciaOwnershipValidator {
  return new ReferenciaOwnershipValidator(new ModulosReferenciaOwnershipRepository(repositorios));
}
