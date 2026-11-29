/** Modelo de lançamento ativo da família (uma conta do plano). */
export interface ModeloDoPlano {
  id: string;
  nome: string;
  tipo: 'receita' | 'despesa';
  cofrinhoId: string | null;
  valorPadrao: string | null;
  ordem: number;
}

/** Soma do que já foi lançado a partir de um modelo no mês de referência. */
export interface LancadoDoModelo {
  templateId: string;
  valor: string;
}

/** Membro atual da família e o direito de lazer dele. */
export interface MembroDoPlano {
  usuarioId: string;
  nome: string;
  direitoLazer: string;
}

export interface CartaoDaCompra {
  id: string;
  nome: string;
  dataFechamento: number | null;
  dataVencimento: number | null;
}

/** Despesa de lazer no cartão de crédito, candidata a descontar do direito de alguém. */
export interface CompraDeLazer {
  transacaoId: string;
  descricao: string | null;
  data: string;
  valor: string;
  mesReferencia: string;
  usuarioRegistrouId: string;
  lazerDeUsuarioId: string | null;
  lazerDaFamilia: boolean;
  cartao: CartaoDaCompra;
}

export interface LiberacaoDoMes {
  id: string;
  usuarioId: string;
  direito: string;
  desconto: string;
  valor: string;
  transacaoId: string | null;
  liberadoEm: Date;
}

/**
 * Leituras do plano do mês. Toda busca é restrita à família: dado de outra
 * família é indistinguível de inexistente.
 */
export interface PlanoMesRepository {
  listarModelosAtivos(input: { familiaId: string }): Promise<ModeloDoPlano[]>;
  somarLancadosPorModelo(input: {
    familiaId: string;
    mesReferencia: string;
  }): Promise<LancadoDoModelo[]>;
  listarMembros(input: { familiaId: string }): Promise<MembroDoPlano[]>;
  /** Categoria com papel de lazer da família, ou `null` quando não há. */
  buscarCategoriaLazerId(input: { familiaId: string }): Promise<string | null>;
  listarComprasDeLazerNoCredito(input: {
    familiaId: string;
    categoriaLazerId: string;
    mesesReferencia: string[];
  }): Promise<CompraDeLazer[]>;
  listarLiberacoes(input: { familiaId: string; mesReferencia: string }): Promise<LiberacaoDoMes[]>;
}
