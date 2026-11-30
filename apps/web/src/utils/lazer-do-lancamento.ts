/** Valor de "dono do lazer" que quer dizer "Da família": não desconta o direito de ninguém. */
export const LAZER_DA_FAMILIA = 'familia';

export interface DonoGravado {
  lazerDeUsuarioId: string | null;
  lazerDaFamilia: boolean;
  usuarioRegistrouId: string;
}

/** O que o lançamento em edição já tem: o dono, a família, ou, sem nenhum dos dois, quem registrou. */
export const donoGravado = (t: DonoGravado): string =>
  t.lazerDeUsuarioId ?? (t.lazerDaFamilia ? LAZER_DA_FAMILIA : t.usuarioRegistrouId);

/** Campos de lazer do corpo da API (`POST` ou `PATCH`). */
export interface CamposDeLazer {
  lazerDeUsuarioId?: string | null;
  lazerDaFamilia?: boolean;
}

const doDono = (dono: string): CamposDeLazer =>
  dono === LAZER_DA_FAMILIA ? { lazerDaFamilia: true } : { lazerDeUsuarioId: dono };

/** Lançamento novo: só a categoria de lazer envia o dono (o padrão é quem está logado). */
export const lazerNaCriacao = (ehLazer: boolean, dono: string | null): CamposDeLazer =>
  ehLazer && dono ? doDono(dono) : {};

interface EntradaDaEdicao {
  ehLazer: boolean;
  dono: string | null;
  /** A pessoa tocou num chip: sem isso, mandar o dono mostrado (quem registrou) criaria um dono novo. */
  mexido: boolean;
  /** O lançamento tem um dono ou "da família" gravado. */
  haviaDono: boolean;
  /**
   * A pessoa trocou o tipo ou a categoria em relação ao gravado e a categoria nova é conhecida (está
   * na lista do painel). Categoria desconhecida (lista que não carregou, categoria inativa) nunca
   * limpa o dono: não dá para saber que ela não é de lazer.
   */
  trocouParaCategoriaConhecida: boolean;
}

/**
 * Edição: o dono só vai se a pessoa o mudou (mandar o id de quem registrou criaria um dono novo,
 * e se ele saiu da família a API responde 422); trocar para uma categoria conhecida que não é de
 * lazer limpa o dono gravado.
 */
export const lazerNaEdicao = ({
  ehLazer,
  dono,
  mexido,
  haviaDono,
  trocouParaCategoriaConhecida,
}: EntradaDaEdicao): CamposDeLazer => {
  if (ehLazer) return mexido && dono ? doDono(dono) : {};
  return haviaDono && trocouParaCategoriaConhecida
    ? { lazerDeUsuarioId: null, lazerDaFamilia: false }
    : {};
};
