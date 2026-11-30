import { formatBRL } from '@/utils/formatting';
import { nomeDoMes } from '@/utils/date';
import { mesDoLazer, type DiasDoCartao } from '@/utils/mes-do-lazer';
import { centavosParaDecimal, decimalParaCentavos } from '@/utils/valor-monetario';

export interface EntradaDaNota {
  /** Data do lançamento, AAAA-MM-DD. */
  data: string;
  /** Valor digitado (decimal); vazio ou zero não entra no texto. */
  valor: string;
  /** O cartão de crédito escolhido; `null` quando o pagamento não é no cartão. */
  cartao: DiasDoCartao | null;
  /** Nome do dono do lazer; `null` enquanto a lista de membros não chegou. */
  nomeDoDono: string | null;
  daFamilia: boolean;
  /** Parcelas do lançamento parcelado no cartão; `null` quando não é parcelado. */
  numeroParcelas: number | null;
}

/** O valor que a nota cita: o total, ou o da primeira parcela, em reais; `null` sem valor. */
const valorDaNota = (valor: string, numeroParcelas: number | null): string | null => {
  const centavos = decimalParaCentavos(valor);
  if (centavos <= 0) return null;
  const doLancamento = numeroParcelas ? Math.round(centavos / numeroParcelas) : centavos;
  return formatBRL(centavosParaDecimal(doLancamento));
};

const quemDesconta = (nomeDoDono: string | null): string =>
  nomeDoDono ? `do lazer de ${nomeDoDono}` : 'do lazer';

/** "desconta R$ 60,00 do lazer de Leo" ou "não desconta do lazer de ninguém". */
const desconto = (e: EntradaDaNota): string => {
  if (e.daFamilia) return 'não desconta do lazer de ninguém';
  const valor = valorDaNota(e.valor, e.numeroParcelas);
  return `desconta ${valor ? `${valor} ` : ''}${quemDesconta(e.nomeDoDono)}`;
};

/**
 * A nota do Lançar com a categoria de lazer: em que fatura a compra entra e de que mês de lazer
 * ela desconta (regras do cartão em `mesDoLazer`).
 *
 * Exemplo: "Entra na fatura que vence em 05/12 e desconta R$ 60,00 do lazer de Leo em dezembro".
 */
export const textoDaNotaDoLazer = (entrada: EntradaDaNota): string => {
  if (entrada.cartao === null) {
    return 'Lazer fora do cartão sai da conta de lazer de cada um e não precisa ser lançado';
  }
  const mes = mesDoLazer(entrada.data, entrada.cartao);
  if (mes.vencimento === null) {
    const noMes = entrada.daFamilia
      ? ''
      : ` no mês de referência (${nomeDoMes(mes.mesDoDesconto)})`;
    return `O cartão está sem dia de fechamento ou de vencimento: ${desconto(entrada)}${noMes}`;
  }
  const entra = entrada.numeroParcelas ? 'A primeira parcela entra' : 'Entra';
  const em = entrada.daFamilia ? '' : ` em ${nomeDoMes(mes.mesDoDesconto)}`;
  return `${entra} na fatura que vence em ${mes.vencimento} e ${desconto(entrada)}${em}`;
};

/** Nota de 13px abaixo de "Pago com" (ver `textoDaNotaDoLazer`). */
export const NotaDoLazer = (entrada: EntradaDaNota) => (
  <p className="text-[13px] font-semibold text-text-dim">{textoDaNotaDoLazer(entrada)}</p>
);
