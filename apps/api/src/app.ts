import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';

import { env } from './config/env.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { categoriaRoutes } from './modules/categoria/categoria.routes.js';
import { cofrinhoRoutes } from './modules/cofrinho/cofrinho.routes.js';
import { familiaRoutes } from './modules/familia/familia.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { metodoPagamentoRoutes } from './modules/metodo-pagamento/metodo-pagamento.routes.js';
import { transacaoRoutes } from './modules/transacao/transacao.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { orcamentoRoutes } from './modules/orcamento/orcamento.routes.js';
import { relatorioRoutes } from './modules/relatorio/relatorio.routes.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { historicoRoutes } from './modules/historico/historico.routes.js';
import { planoMesRoutes } from './modules/plano-mes/plano-mes.routes.js';
import { templateTransacaoRoutes } from './modules/template-transacao/template-transacao.routes.js';
import { wsRoutes } from './modules/ws/ws.routes.js';
import { wsTicketRoutes } from './modules/ws/ws-ticket.routes.js';
import { authPlugin } from './plugins/auth.plugin.js';
import { familiaScopePlugin } from './plugins/familia-scope.plugin.js';
import { metricsPlugin_ } from './plugins/metrics.plugin.js';
import { sessaoRevogacaoPlugin } from './plugins/sessao-revogacao.plugin.js';
import { websocketPlugin } from './plugins/websocket.plugin.js';
import { wsTicketPlugin } from './plugins/ws-ticket.plugin.js';
import type { VerificadorAcessoFamilia } from './shared/familia-access/verificador-acesso-familia.js';
import { construirErroDeLimite } from './shared/http/limite-requisicoes.js';
import { opcoesDoLogger } from './shared/http/log-redaction.js';
import { registrarRespostaReferenciaInvalida } from './shared/referencia-ownership/referencia-ownership.http.js';
import { decorarRepositoriosInMemoryDeTeste } from './shared/repositorios-in-memory.js';

export interface OpcoesDoApp {
  /** Verificador de posse de família; padrão PostgreSQL. Testes injetam uma fake nomeada. */
  verificadorAcessoFamilia?: VerificadorAcessoFamilia;
  /** Liga ou desliga o limite de requisições; padrão: ligado, exceto com NODE_ENV=test. */
  limiteDeRequisicoes?: boolean;
}

export const buildApp = (opcoes: OpcoesDoApp = {}) => {
  const app = Fastify({
    // Logger JSON com a URL redigida: o ticket do WS (#118) nunca vai para o log.
    logger: env.NODE_ENV !== 'test' ? opcoesDoLogger() : false,
    trustProxy: true,
  });

  decorarRepositoriosInMemoryDeTeste(app);

  app.setValidatorCompiler(validatorCompiler);
  registrarRespostaReferenciaInvalida(app);
  app.setSerializerCompiler(serializerCompiler);

  // Rate limiting global: 100 req/min por IP (desabilitado em testes)
  if (opcoes.limiteDeRequisicoes ?? env.NODE_ENV !== 'test') {
    app.register(import('@fastify/rate-limit'), {
      max: 100,
      timeWindow: '1 minute',
      allowList: (req) => req.url === '/api/health' || req.url === '/metrics',
      errorResponseBuilder: construirErroDeLimite,
    });
  }

  // Security headers (sem CSP — API é JSON puro, não serve HTML)
  app.register(import('@fastify/helmet'), {
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  });

  // Só lê o cookie de refresh (#116); não assina valores.
  app.register(import('@fastify/cookie'));

  app.register(import('@fastify/cors'), {
    origin: env.CORS_ORIGIN,
    credentials: true,
  });

  app.register(metricsPlugin_);

  app.register(authPlugin);
  app.register(familiaScopePlugin, {
    verificadorAcessoFamilia: opcoes.verificadorAcessoFamilia,
  });
  app.register(websocketPlugin);
  app.register(sessaoRevogacaoPlugin);
  app.register(wsTicketPlugin);

  app.register(authRoutes, { prefix: '/api' });
  app.register(categoriaRoutes, { prefix: '/api' });
  app.register(cofrinhoRoutes, { prefix: '/api' });
  app.register(familiaRoutes, { prefix: '/api' });
  app.register(healthRoutes, { prefix: '/api' });
  app.register(metodoPagamentoRoutes, { prefix: '/api' });
  app.register(transacaoRoutes, { prefix: '/api' });
  app.register(dashboardRoutes, { prefix: '/api' });
  app.register(orcamentoRoutes, { prefix: '/api' });
  app.register(relatorioRoutes, { prefix: '/api' });
  app.register(historicoRoutes, { prefix: '/api' });
  app.register(adminRoutes, { prefix: '/api' });
  app.register(templateTransacaoRoutes, { prefix: '/api' });
  app.register(planoMesRoutes, { prefix: '/api' });
  app.register(wsRoutes, { prefix: '/api' });
  app.register(wsTicketRoutes, { prefix: '/api' });

  return app;
};
