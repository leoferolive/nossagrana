/** Decimal da API ("1234.50") para centavos inteiros; ausente ou ilegível vale zero. */
export const decimalParaCentavos = (decimal: string | null): number => {
  if (decimal === null) return 0;
  const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(decimal.trim());
  if (partes === null) return 0;
  const [, inteiro = '0', fracao = ''] = partes;
  return Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'));
};

/** Centavos inteiros para o decimal que a API aceita ("1234.50"). */
export const centavosParaDecimal = (centavos: number): string => {
  const inteiro = Math.trunc(centavos / 100);
  const fracao = String(Math.abs(centavos % 100)).padStart(2, '0');
  return `${inteiro}.${fracao}`;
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
