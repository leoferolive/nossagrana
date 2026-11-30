/**
 * UC31 — Calcular Mês de Referência
 *
 * - Métodos não-crédito: mês da data da transação
 * - Crédito sem dataFechamento: mês da data da transação
 * - Crédito com dataFechamento:
 *   - dia da transação <= dataFechamento → mês atual
 *   - dia da transação > dataFechamento  → próximo mês
 *
 * Retorna string no formato "YYYY-MM"
 */
export function calcularMesReferencia(input: {
  data: Date;
  tipo?: 'credito' | 'debito' | 'pix' | 'dinheiro' | null;
  dataFechamento?: number | null;
}): string {
  const { data, tipo, dataFechamento } = input;

  const ano = data.getUTCFullYear();
  const mes = data.getUTCMonth(); // 0-indexed
  const dia = data.getUTCDate();

  const formatarMes = (y: number, m: number) => {
    const mesFormatado = String(m + 1).padStart(2, '0');
    return `${y}-${mesFormatado}`;
  };

  if (tipo === 'credito' && dataFechamento != null) {
    if (dia > dataFechamento) {
      // próximo mês
      const proximoMes = mes + 1;
      if (proximoMes > 11) {
        return formatarMes(ano + 1, 0);
      }
      return formatarMes(ano, proximoMes);
    }
  }

  return formatarMes(ano, mes);
}

/**
 * Mês em que vence a fatura de um mês de referência do cartão.
 *
 * Quando o vencimento cai no dia do fechamento ou antes, a fatura só vence no
 * mês seguinte ao de referência; senão, vence no próprio mês. Cartão sem algum
 * dos dois dias vale o próprio mês de referência (regra de hoje).
 *
 * Exemplo: `{ mesReferencia: '2026-10', dataFechamento: 25, dataVencimento: 5 }` → `'2026-11'`.
 */
export function mesDeVencimento(input: {
  mesReferencia: string;
  dataFechamento: number | null;
  dataVencimento: number | null;
}): string {
  const { mesReferencia, dataFechamento, dataVencimento } = input;
  if (dataFechamento == null || dataVencimento == null) return mesReferencia;
  if (dataVencimento > dataFechamento) return mesReferencia;
  return proximoMes(mesReferencia);
}

/** Mês seguinte a `AAAA-MM`: `'2026-12'` → `'2027-01'`. */
export function proximoMes(mes: string): string {
  const [ano, numero] = mes.split('-').map(Number) as [number, number];
  if (numero === 12) return `${ano + 1}-01`;
  return `${ano}-${String(numero + 1).padStart(2, '0')}`;
}

/** Mês anterior a `AAAA-MM`: `'2027-01'` → `'2026-12'`. */
export function mesAnterior(mes: string): string {
  const [ano, numero] = mes.split('-').map(Number) as [number, number];
  if (numero === 1) return `${ano - 1}-12`;
  return `${ano}-${String(numero - 1).padStart(2, '0')}`;
}
