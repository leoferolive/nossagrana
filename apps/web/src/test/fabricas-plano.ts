import type { PlanoMes, PlanoMesItem, PlanoMesPasso, PlanoMesPessoaLazer } from '@nossagrana/types';

/** Item do plano: sem `valorLancado` é conta pendente; com ele, já lançada. */
export const itemDoPlano = (
  nome: string,
  {
    valorPadrao = null,
    valorLancado = null,
  }: { valorPadrao?: string | null; valorLancado?: string | null } = {},
): PlanoMesItem => ({
  templateId: `tpl-${nome}`,
  nome,
  valorPadrao,
  lancado: valorLancado !== null,
  valorLancado,
});

/** Passo com os itens dados; a contagem e o subtotal vêm deles (padrão do que falta). */
export const passoDoPlano = (itens: PlanoMesItem[], subtotal = '0.00'): PlanoMesPasso => ({
  itens,
  quantidade: itens.length,
  lancados: itens.filter((item) => item.lancado).length,
  subtotal,
});

export const pessoaDoLazer = (
  nome: string,
  direito: string,
  liberada = false,
): PlanoMesPessoaLazer => ({
  usuarioId: `u-${nome}`,
  nome,
  direito,
  desconto: '0.00',
  compras: [],
  disponivel: direito,
  excedente: '0.00',
  liberacao: liberada
    ? {
        id: `l-${nome}`,
        direito,
        desconto: '0.00',
        valor: direito,
        transacaoId: null,
        liberadoEm: '2026-11-17',
      }
    : null,
});

interface OpcoesDoPlano {
  mes?: string;
  receitas?: PlanoMesPasso;
  contasFixas?: PlanoMesPasso;
  cofrinhos?: PlanoMesPasso;
  pessoas?: PlanoMesPessoaLazer[];
  sobra?: string;
}

export const planoDoMes = ({
  mes = '2026-11',
  receitas = passoDoPlano([]),
  contasFixas = passoDoPlano([]),
  cofrinhos = passoDoPlano([]),
  pessoas = [],
  sobra = '0.00',
}: OpcoesDoPlano = {}): PlanoMes => ({
  mes,
  passos: { receitas, contasFixas, cofrinhos },
  lazer: { categoriaLazerConfigurada: true, mesVencimento: mes, cartoesSemDias: [], pessoas },
  sobra,
});
