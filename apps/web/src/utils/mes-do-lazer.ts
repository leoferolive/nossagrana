import { calcularMesReferencia, mesDeVencimento } from '@nossagrana/types';

/** Os dias do cartão de crédito que decidem em que fatura a compra entra. */
export interface DiasDoCartao {
  dataFechamento: number | null;
  dataVencimento: number | null;
}

export interface MesDoLazer {
  /** "05/12": o dia em que vence a fatura da compra; `null` quando o cartão está sem os dois dias. */
  vencimento: string | null;
  /** Mês (AAAA-MM) do lazer de que a compra desconta: o do vencimento da fatura. */
  mesDoDesconto: string;
  /** O cartão não tem fechamento ou vencimento: vale o mês de referência. */
  semDias: boolean;
}

const doisDigitos = (n: number): string => String(n).padStart(2, '0');

const diasDoMes = (mes: string): number => {
  const [ano = 0, numero = 1] = mes.split('-').map(Number);
  return new Date(ano, numero, 0).getDate();
};

/** "05/11" no mês dado; vencimento além do fim do mês (31 em novembro) vale o último dia. */
export const vencimentoNoMes = (dia: number, mes: string): string =>
  `${doisDigitos(Math.min(dia, diasDoMes(mes)))}/${mes.slice(5, 7)}`;

/**
 * Em que fatura uma compra no cartão entra e de que mês de lazer ela desconta, pelas mesmas
 * regras da API (`calcularMesReferencia` e `mesDeVencimento`, de `@nossagrana/types`): a compra
 * até o dia do fechamento fica no mês, depois dele vai para o seguinte; a fatura vence no mês de
 * referência, ou no seguinte quando o vencimento cai antes do fechamento. A data (AAAA-MM-DD) é
 * lida em UTC, sem passar pelo fuso do aparelho.
 *
 * Exemplo: fecha 25 e vence 5, compra em 26/11 → vence em 05/01 e desconta em `2027-01`.
 */
export const mesDoLazer = (dataISO: string, cartao: DiasDoCartao): MesDoLazer => {
  const { dataFechamento, dataVencimento } = cartao;
  const mesReferencia = calcularMesReferencia({
    data: new Date(`${dataISO}T00:00:00Z`),
    tipo: 'credito',
    dataFechamento,
  });
  const mesDoDesconto = mesDeVencimento({ mesReferencia, dataFechamento, dataVencimento });
  const semDias = dataFechamento === null || dataVencimento === null;
  return {
    vencimento: semDias ? null : vencimentoNoMes(dataVencimento, mesDoDesconto),
    mesDoDesconto,
    semDias,
  };
};
