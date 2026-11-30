import { useEffect, useMemo } from 'react';

import type { DadosDoExtrato } from '@/components/extrato/extrato-contexto';
import { categoriaService, metodoPagamentoService } from '@/services/core-financeiro.service';
import { useCategoriaStore } from '@/stores/categoria.store';
import { useMetodoPagamentoStore } from '@/stores/metodo-pagamento.store';
import { aindaEhAFamiliaAtiva } from '@/utils/familia-ativa';
import { rotuloDoLazer } from '@/utils/lazer-no-extrato';

import { useMembrosDaFamilia } from './use-membros-da-familia';

const SEM_CATEGORIA = 'Sem categoria';

/**
 * Carrega categorias e formas de pagamento da família se as stores ainda estão vazias. A resposta
 * de uma família que deixou de ser a ativa durante o pedido não entra na store global.
 */
const useCadastros = (familiaId: string, onErro: (mensagem: string) => void) => {
  const { metodos } = useMetodoPagamentoStore();
  const { categorias } = useCategoriaStore();

  useEffect(() => {
    if (!familiaId) return;
    if (metodos.length === 0) {
      metodoPagamentoService
        .listar(familiaId)
        .then((res) => {
          if (aindaEhAFamiliaAtiva(familiaId)) {
            useMetodoPagamentoStore.getState().setMetodos(res.metodosPagamento);
          }
        })
        .catch(() => onErro('Erro ao carregar métodos de pagamento'));
    }
    if (categorias.length === 0) {
      categoriaService
        .listar(familiaId)
        .then((res) => {
          if (aindaEhAFamiliaAtiva(familiaId)) {
            useCategoriaStore.getState().setCategorias(res.categorias);
          }
        })
        .catch(() => onErro('Erro ao carregar categorias'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familiaId]);

  const metodosMap = useMemo(() => new Map(metodos.map((m) => [m.id, m.nome])), [metodos]);
  const categoriasMap = useMemo(() => new Map(categorias.map((c) => [c.id, c.nome])), [categorias]);
  const categoriasDeLazer = useMemo(
    () => new Set(categorias.filter((c) => c.papel === 'lazer').map((c) => c.id)),
    [categorias],
  );
  return { metodosMap, categoriasMap, categoriasDeLazer };
};

/**
 * Nomes de categoria, forma de pagamento e dono do lazer, mais a ação de abrir, para as linhas de
 * lançamento (`LinhaDeLancamento`) do Extrato e do Início.
 */
export const useDadosDoExtratoDaTela = (
  familiaId: string,
  onAbrir: DadosDoExtrato['onAbrir'],
  onErro: (mensagem: string) => void,
) => {
  const { metodosMap, categoriasMap, categoriasDeLazer } = useCadastros(familiaId, onErro);
  const { membros } = useMembrosDaFamilia(familiaId);
  const nomesDosMembros = useMemo(
    () => new Map(membros.map((m) => [m.usuarioId, m.nome])),
    [membros],
  );
  const dados = useMemo<DadosDoExtrato>(
    () => ({
      nomeDaCategoria: (id) => (id ? categoriasMap.get(id) : undefined) ?? SEM_CATEGORIA,
      nomeDoMetodo: (id) => (id ? metodosMap.get(id) : undefined) ?? null,
      rotuloDoLazer: (t) => rotuloDoLazer(t, categoriasDeLazer.has(t.categoriaId), nomesDosMembros),
      onAbrir,
    }),
    [categoriasMap, metodosMap, categoriasDeLazer, nomesDosMembros, onAbrir],
  );
  return { dados, categoriasMap, metodosMap };
};
