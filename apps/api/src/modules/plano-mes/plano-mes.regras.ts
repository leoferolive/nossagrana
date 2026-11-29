/** Regras puras do plano do mês. Valores em centavos inteiros. */

export interface LazerDoLancamento {
  lazerDaFamilia: boolean;
  lazerDeUsuarioId: string | null;
  usuarioRegistrouId: string;
}

/**
 * De quem é um gasto de lazer: `'familia'` (não desconta de ninguém), o dono
 * explícito ou, nos lançamentos antigos sem dono, quem lançou.
 */
export function donoDoLazer(lancamento: LazerDoLancamento): string | 'familia' {
  if (lancamento.lazerDaFamilia) return 'familia';
  return lancamento.lazerDeUsuarioId ?? lancamento.usuarioRegistrouId;
}

/** Quanto resta do direito de lazer e quanto o desconto passou dele. */
export function disponivelDoLazer(
  direitoCentavos: number,
  descontoCentavos: number,
): { disponivelCentavos: number; excedenteCentavos: number } {
  return {
    disponivelCentavos: Math.max(0, direitoCentavos - descontoCentavos),
    excedenteCentavos: Math.max(0, descontoCentavos - direitoCentavos),
  };
}

/** Sobra do plano: receitas − contas fixas − cofrinhos − direitos de lazer. */
export function sobraDoPlano(input: {
  receitas: number;
  contasFixas: number;
  cofrinhos: number;
  direitosLazer: number;
}): number {
  return input.receitas - input.contasFixas - input.cofrinhos - input.direitosLazer;
}
