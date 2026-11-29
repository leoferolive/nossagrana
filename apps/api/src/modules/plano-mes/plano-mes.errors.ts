import { ErroComEnvelopeHttp } from '../../shared/http/erro-com-envelope.js';

export const INDICE_LIBERACAO_UNICA = 'liberacoes_lazer_familia_usuario_mes_uq';

/** Só o mês corrente aceita liberar, refazer ou desfazer o lazer; os passados são só leitura. */
export class MesFechadoParaLazerError extends ErroComEnvelopeHttp {
  readonly statusHttp = 409;
  readonly code = 'MES_FECHADO_PARA_LAZER';

  constructor(mesPedido: string, mesCorrente: string) {
    super(
      `Mês inválido para o lazer: recebido ${mesPedido}, esperado o mês corrente ${mesCorrente} (meses passados são só leitura)`,
    );
  }
}

/** A família não tem categoria de lazer (papel 'lazer'): sem ela não há onde lançar a despesa. */
export class CategoriaLazerAusenteError extends ErroComEnvelopeHttp {
  readonly statusHttp = 409;
  readonly code = 'CATEGORIA_LAZER_AUSENTE';

  constructor(familiaId: string) {
    super(
      `Categoria de lazer ausente: a família ${familiaId} não tem categoria com papel de lazer; esperado uma categoria de despesa marcada como lazer`,
    );
  }
}

/** Editar o direito de lazer é de quem administra a família. */
export class ApenasAdminError extends ErroComEnvelopeHttp {
  readonly statusHttp = 403;
  readonly code = 'APENAS_ADMIN';

  constructor(usuarioId: string, familiaId: string) {
    super(
      `Apenas admin: o usuário ${usuarioId} não administra a família ${familiaId}, esperado um admin da família`,
    );
  }
}

export class LiberacaoNaoEncontradaError extends ErroComEnvelopeHttp {
  readonly statusHttp = 404;
  readonly code = 'LIBERACAO_NAO_ENCONTRADA';

  constructor(usuarioId: string, mes: string) {
    super(
      `Liberação não encontrada: recebido usuário ${usuarioId} no mês ${mes}, esperado uma liberação já feita`,
    );
  }
}

/** Duas liberações da mesma pessoa e mês: o índice único é a última barreira (23505). */
export class LiberacaoDuplicadaError extends ErroComEnvelopeHttp {
  readonly statusHttp = 409;
  readonly code = 'LIBERACAO_DUPLICADA';

  constructor(usuarioId: string, mes: string) {
    super(
      `Liberação duplicada: o usuário ${usuarioId} já tem liberação em ${mes}; tente de novo para refazer`,
    );
  }
}
