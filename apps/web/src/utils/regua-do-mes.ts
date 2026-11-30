import type { CartaoDoLazer } from '../components/plano/textos-do-lazer';

import { nomeDoMes } from './date';
import { decimalParaCentavos } from './valor-monetario';

type SituacaoDoMes = 'passado' | 'corrente' | 'futuro';

export interface MarcaDoDia {
  dia: number;
  tipo: 'passado' | 'hoje' | 'futuro';
  /** Dia em que fecha a fatura de algum cartão, de hoje em diante (hoje inclusive: a marca de hoje também leva o fechamento). */
  fechamento: boolean;
}

interface DadosDaRegua {
  /** 0 a 100: quanto da renda do mês já saiu, limitado ao total; `null` sem o resumo do mês (sem barra). */
  preenchimento: number | null;
  marcas: MarcaDoDia[];
  legenda: { dia: string; gasto: string | null; fechamento: string | null };
  nomeAcessivel: string;
}

interface EntradaDaRegua {
  /** Mês em foco (AAAA-MM). */
  mes: string;
  /** Hoje (AAAA-MM-DD), no fuso de São Paulo (`getTodayLocalISO`). */
  hoje: string;
  /** Totais do mês; `null` quando o resumo falhou: a régua segue, sem a barra nem a porcentagem. */
  receitas: string | null;
  despesas: string | null;
  /** Cartões de crédito ativos; os sem dia de fechamento são ignorados. */
  cartoes: CartaoDoLazer[];
}

/** Quantos dias tem o mês (AAAA-MM): 28 ou 29 em fevereiro, 30 ou 31 nos demais. */
export const diasDoMes = (mes: string): number => {
  const [ano, numero] = mes.split('-').map(Number);
  return new Date(ano!, numero!, 0).getDate();
};

const situacaoDoMes = (mes: string, hoje: string): SituacaoDoMes => {
  const mesDeHoje = hoje.slice(0, 7);
  if (mes === mesDeHoje) return 'corrente';
  return mes < mesDeHoje ? 'passado' : 'futuro';
};

const maiuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Dia em que o cartão fecha neste mês: dia 31 num mês de 30 dias fecha no último dia. */
const diaDeFechamento = (cartao: CartaoDoLazer, totalDeDias: number): number | null =>
  cartao.dataFechamento === null ? null : Math.min(cartao.dataFechamento, totalDeDias);

/** Dias de fechamento ainda por vir no mês corrente (de hoje em diante), com os cartões de cada um. */
const fechamentosPorVir = (entrada: EntradaDaRegua, diaDeHoje: number) => {
  const porDia = new Map<number, string[]>();
  const total = diasDoMes(entrada.mes);
  for (const cartao of entrada.cartoes) {
    const dia = diaDeFechamento(cartao, total);
    if (dia === null || dia < diaDeHoje) continue;
    porDia.set(dia, [...(porDia.get(dia) ?? []), cartao.nome]);
  }
  return porDia;
};

const textoDoFechamento = (porDia: Map<number, string[]>, diaDeHoje: number): string | null => {
  const primeiro = Math.min(...porDia.keys());
  const nomes = porDia.get(primeiro);
  if (!nomes) return null;
  const quando = primeiro === diaDeHoje ? 'Hoje' : `Dia ${primeiro}`;
  return nomes.length === 1
    ? `${quando} fecha o ${nomes[0]}`
    : `${quando} fecham ${nomes.length} cartões`;
};

const marcarOsDias = (
  entrada: EntradaDaRegua,
  situacao: SituacaoDoMes,
  porDia: Map<number, string[]>,
): MarcaDoDia[] => {
  const diaDeHoje = Number(entrada.hoje.slice(8, 10));
  return Array.from({ length: diasDoMes(entrada.mes) }, (_, indice) => {
    const dia = indice + 1;
    if (situacao === 'passado') return { dia, tipo: 'passado', fechamento: false };
    if (situacao === 'futuro') return { dia, tipo: 'futuro', fechamento: porDia.has(dia) };
    if (dia === diaDeHoje) return { dia, tipo: 'hoje', fechamento: porDia.has(dia) };
    return { dia, tipo: dia < diaDeHoje ? 'passado' : 'futuro', fechamento: porDia.has(dia) };
  });
};

/** Fração do que entrou que já saiu e o texto dela; sem receitas não há o que dividir. */
const gastoDoMes = (receitas: string | null, despesas: string | null) => {
  if (receitas === null || despesas === null) return { preenchimento: null, texto: null };
  const entrou = decimalParaCentavos(receitas);
  if (entrou <= 0) return { preenchimento: 0, texto: 'Sem receitas lançadas' };
  const saiu = decimalParaCentavos(despesas);
  if (saiu > entrou) return { preenchimento: 100, texto: 'Saiu mais do que entrou' };
  const percentual = (Math.max(saiu, 0) / entrou) * 100;
  return { preenchimento: percentual, texto: `Saiu ${Math.round(percentual)}% do que entrou` };
};

const legendaDoDia = (entrada: EntradaDaRegua, situacao: SituacaoDoMes): string => {
  if (situacao === 'passado') return `${maiuscula(nomeDoMes(entrada.mes))} fechado`;
  if (situacao === 'futuro') return `Começa em 01/${entrada.mes.slice(5, 7)}`;
  return `Hoje, dia ${Number(entrada.hoje.slice(8, 10))} de ${diasDoMes(entrada.mes)}`;
};

/** A legenda sem a maiúscula inicial, para compor o nome acessível ("hoje é o dia 14 de 30 do mês"). */
const dicaDoDia = (entrada: EntradaDaRegua, situacao: SituacaoDoMes): string => {
  if (situacao === 'corrente') {
    return `hoje é o dia ${Number(entrada.hoje.slice(8, 10))} de ${diasDoMes(entrada.mes)} do mês`;
  }
  const legenda = legendaDoDia(entrada, situacao);
  return legenda.charAt(0).toLowerCase() + legenda.slice(1);
};

/**
 * Tudo o que a régua do mês mostra: a barra (despesas sobre receitas), uma marca por dia e a
 * legenda. Datas são lidas como texto AAAA-MM-DD, sem conversão de fuso.
 */
export const montarRegua = (entrada: EntradaDaRegua): DadosDaRegua => {
  const situacao = situacaoDoMes(entrada.mes, entrada.hoje);
  const porDia =
    situacao === 'passado'
      ? new Map<number, string[]>()
      : fechamentosPorVir(entrada, situacao === 'corrente' ? Number(entrada.hoje.slice(8, 10)) : 1);
  const { preenchimento, texto } = gastoDoMes(entrada.receitas, entrada.despesas);
  const fechamento =
    situacao === 'corrente' && porDia.size > 0
      ? textoDoFechamento(porDia, Number(entrada.hoje.slice(8, 10)))
      : null;
  const resumo = texto
    ? `${texto}; ${dicaDoDia(entrada, situacao)}`
    : maiuscula(dicaDoDia(entrada, situacao));
  return {
    preenchimento,
    marcas: marcarOsDias(entrada, situacao, porDia),
    legenda: {
      dia: legendaDoDia(entrada, situacao),
      gasto: texto,
      fechamento,
    },
    nomeAcessivel: fechamento ? `${resumo}; ${fechamento}` : resumo,
  };
};
