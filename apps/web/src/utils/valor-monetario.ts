import { formatBRL } from './formatting';

/** Decimal da API ("1234.50", ou "-120.50" na sobra) para centavos inteiros; ausente ou ilegível vale zero. */
export const decimalParaCentavos = (decimal: string | null): number => {
  if (decimal === null) return 0;
  const partes = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(decimal.trim());
  if (partes === null) return 0;
  const [, sinal = '', inteiro = '0', fracao = ''] = partes;
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'));
  return sinal === '-' ? -centavos : centavos;
};

/** Centavos inteiros para o decimal que a API aceita ("1234.50"). */
export const centavosParaDecimal = (centavos: number): string => {
  const absoluto = Math.abs(centavos);
  const fracao = String(absoluto % 100).padStart(2, '0');
  return `${centavos < 0 ? '-' : ''}${Math.trunc(absoluto / 100)}.${fracao}`;
};

const COM_VIRGULA = /^\d{1,10}(?:\.\d{3})*(?:,\d{1,2})?$/;
const MILHAR_SEM_VIRGULA = /^\d{1,3}(?:\.\d{3})+$/;
const PONTO_DECIMAL = /^\d{1,10}\.\d{1,2}$/;
const SO_DIGITOS = /^\d{1,10}$/;

/**
 * Texto digitado em pt-BR ("1.234,56", "89,9", "300") para o decimal da API ("1234.56").
 * Texto vazio ou que não seja um valor não negativo com até duas casas devolve `null`.
 * "1.234" sem vírgula é lido como mil duzentos e trinta e quatro, não como 1,234.
 */
export const digitadoParaDecimal = (digitado: string): string | null => {
  const texto = digitado.trim();
  if (texto.includes(',') && COM_VIRGULA.test(texto)) {
    return centavosParaDecimal(decimalParaCentavos(texto.replaceAll('.', '').replace(',', '.')));
  }
  if (MILHAR_SEM_VIRGULA.test(texto)) {
    return centavosParaDecimal(decimalParaCentavos(texto.replaceAll('.', '')));
  }
  if (PONTO_DECIMAL.test(texto) || SO_DIGITOS.test(texto)) {
    return centavosParaDecimal(decimalParaCentavos(texto));
  }
  return null;
};

/** Decimal da API como o campo mostra ("1500.00" vira "1.500,00"), sem a moeda; ausente vale "0,00". */
export const decimalParaDigitado = (decimal: string | null): string =>
  (decimalParaCentavos(decimal) / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** Valor em reais com o sinal "−" (U+2212) no negativo, o mesmo dos subtotais do plano. Zero não leva sinal. */
export const valorComSinal = (decimal: string): string => {
  const centavos = decimalParaCentavos(decimal);
  if (centavos === 0) return formatBRL('0.00');
  return centavos < 0 ? `−${formatBRL(centavosParaDecimal(-centavos))}` : formatBRL(decimal);
};
