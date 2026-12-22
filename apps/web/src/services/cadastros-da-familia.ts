import { familiaService } from './auth.service';
import { categoriaService, metodoPagamentoService } from './core-financeiro.service';

/** Buscas em voo por chave: quem pede o mesmo recurso enquanto ele ainda não chegou recebe a mesma promessa. */
const emVoo = new Map<string, Promise<unknown>>();

/** Sem limite, uma busca que nunca responde seguraria a chave em voo e todas as telas que esperam por ela. */
const TEMPO_LIMITE_DA_BUSCA_MS = 15_000;

const comTempoLimite = <T>(busca: Promise<T>): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expirou = new Promise<never>((_resolve, rejeitar) => {
    timer = setTimeout(
      () => rejeitar(new Error('Tempo esgotado: o cadastro não respondeu em 15 s')),
      TEMPO_LIMITE_DA_BUSCA_MS,
    );
  });
  return Promise.race([busca, expirou]).finally(() => clearTimeout(timer));
};

const buscaUnica = <T>(chave: string, buscar: () => Promise<T>): Promise<T> => {
  const existente = emVoo.get(chave);
  if (existente) return existente as Promise<T>;
  const busca: Promise<T> = comTempoLimite(buscar()).finally(() => {
    if (emVoo.get(chave) === busca) emVoo.delete(chave);
  });
  emVoo.set(chave, busca);
  return busca;
};

/**
 * Categorias, formas de pagamento e famílias do usuário com busca única em voo: vários blocos de
 * uma tela (e o StrictMode, que roda cada efeito duas vezes) pedem o mesmo cadastro ao mesmo tempo
 * e a API recebe uma requisição só, o que importa porque o limite é de 100 por minuto por IP.
 * Depois que a busca termina, a próxima pedida vai de novo à API (revalidação).
 */
export const listarCategoriasDaFamilia = (familiaId: string) =>
  buscaUnica(`categorias|${familiaId}`, () => categoriaService.listar(familiaId));

export const listarMetodosDaFamilia = (familiaId: string) =>
  buscaUnica(`metodos|${familiaId}`, () => metodoPagamentoService.listar(familiaId));

export const listarMinhasFamilias = () => buscaUnica('minhas', () => familiaService.listarMinhas());

/** Descarta as buscas em voo (troca de família ou de conta): a resposta antiga não deve atender pedidos novos. */
export const esquecerBuscasDosCadastros = (): void => emVoo.clear();
