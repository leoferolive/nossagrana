import type { TransacaoCreateRequest, TransacaoUpdateRequest } from '@nossagrana/types';
import { useEffect } from 'react';

import type { DadosVoz, TransacaoParaEditar } from '@/components/lancar/tipos-lancar';
import { categoriaService, metodoPagamentoService } from '@/services/core-financeiro.service';
import {
  categoriaIdCompativel,
  categoriasParaSelecao,
  useCategoriaStore,
} from '@/stores/categoria.store';
import { useAuthSessionStore } from '@/stores/auth-session.store';
import { useMetodoPagamentoStore } from '@/stores/metodo-pagamento.store';
import { aindaEhAFamiliaAtiva } from '@/utils/familia-ativa';
import {
  donoGravado,
  lazerNaCriacao,
  lazerNaEdicao,
  type CamposDeLazer,
} from '@/utils/lazer-do-lancamento';
import { usuarioIdDoToken } from '@/utils/usuario-do-token';

import { useCategoriasMaisUsadas } from './use-categorias-mais-usadas';
import { montarCriacao, montarEdicao, useFormularioLancamento } from './use-formulario-lancamento';

interface EntradaDoPainel {
  familiaId: string;
  transacaoParaEditar?: TransacaoParaEditar | null;
  dadosVoz?: DadosVoz | null;
  onSubmit: (payload: TransacaoCreateRequest) => void | Promise<void>;
  onUpdate?: (id: string, payload: TransacaoUpdateRequest) => void | Promise<void>;
}

/** Carrega categorias e formas de pagamento da família se as stores ainda estão vazias. */
const useReferenciasDaFamilia = (familiaId: string) => {
  const categorias = useCategoriaStore((s) => s.categorias);
  const setCategorias = useCategoriaStore((s) => s.setCategorias);
  const metodos = useMetodoPagamentoStore((s) => s.metodos);
  const setMetodos = useMetodoPagamentoStore((s) => s.setMetodos);

  useEffect(() => {
    if (!familiaId) return;
    if (categorias.length === 0) {
      categoriaService
        .listar(familiaId)
        .then((res) => {
          if (aindaEhAFamiliaAtiva(familiaId)) setCategorias(res.categorias);
        })
        .catch(() => {});
    }
    if (metodos.length === 0) {
      metodoPagamentoService
        .listar(familiaId)
        .then((res) => {
          if (aindaEhAFamiliaAtiva(familiaId)) setMetodos(res.metodosPagamento);
        })
        .catch(() => {});
    }
  }, [familiaId, categorias.length, metodos.length, setCategorias, setMetodos]);

  return { categorias, metodos };
};

interface DonoDoLazer {
  /** O painel mostra "Lazer de quem": despesa numa categoria de papel lazer. */
  visivel: boolean;
  /** O dono marcado (id de membro ou "da família"); `null` quando não há como saber. */
  dono: string | null;
  /** O que entra no corpo do `POST` ou do `PATCH`. */
  campos: CamposDeLazer;
}

interface EntradaDoLazer {
  tipo: 'receita' | 'despesa';
  /** `undefined` quando a categoria não está na lista do painel (não carregou ou está inativa). */
  categoriaPapel: 'lazer' | null | undefined;
  categoriaId: string;
  escolhido: string | null;
  edicao: TransacaoParaEditar | null | undefined;
  usuarioId: string | null;
}

/**
 * O lazer do lançamento: quando o painel pergunta "de quem", quem está marcado (o escolhido; senão
 * o dono gravado na edição, ou quem está logado num lançamento novo) e o que enviar. Na edição o
 * dono só vai se a pessoa mexeu no chip.
 */
const donoDoLazer = ({
  tipo,
  categoriaPapel,
  categoriaId,
  escolhido,
  edicao,
  usuarioId,
}: EntradaDoLazer): DonoDoLazer => {
  const visivel = tipo === 'despesa' && categoriaPapel === 'lazer';
  const dono = escolhido ?? (edicao ? donoGravado(edicao) : usuarioId);
  const campos = edicao
    ? lazerNaEdicao({
        ehLazer: visivel,
        dono,
        mexido: escolhido !== null,
        haviaDono: edicao.lazerDeUsuarioId !== null || edicao.lazerDaFamilia,
        trocouParaCategoriaConhecida:
          categoriaPapel !== undefined &&
          (tipo !== edicao.tipo || categoriaId !== edicao.categoriaId),
      })
    : lazerNaCriacao(visivel, dono);
  return { visivel, dono, campos };
};

const motivoDoBloqueio = (
  tipo: 'receita' | 'despesa',
  valor: string,
  categoriaId: string,
): string | null => {
  const faltas: string[] = [];
  if (!(Number(valor) > 0)) faltas.push('digite o valor');
  if (!categoriaId) faltas.push(`escolha uma categoria de ${tipo}`);
  if (faltas.length === 0) return null;
  const frase = faltas.join(' e ');
  return frase.charAt(0).toUpperCase() + frase.slice(1);
};

interface OpcaoDePagamento {
  id: string;
  nome: string;
}

/**
 * Formas de pagamento oferecidas: as ativas e, na edição, a que o lançamento já tem mesmo se foi
 * desativada (a API aceita manter o mesmo vínculo inativo, e remover). Sem ela o chip sumiria e o
 * id inativo ficaria no payload sem como tirar. A loja só traz as ativas, então o nome pode ser
 * desconhecido.
 */
const opcoesDePagamento = (
  metodos: { id: string; nome: string; ativo: boolean }[],
  idAtual: string | null | undefined,
): OpcaoDePagamento[] => {
  const ativas = metodos.filter((m) => m.ativo);
  if (!idAtual || ativas.some((m) => m.id === idAtual)) return ativas;
  const atual = metodos.find((m) => m.id === idAtual);
  const nome = atual ? `${atual.nome} (inativo)` : 'Forma de pagamento (inativa)';
  return [...ativas, { id: idAtual, nome }];
};

/** Tudo o que o painel de lançar mostra e decide: campos, categorias, bloqueio e a gravação. */
export const useDadosDoPainel = ({
  familiaId,
  transacaoParaEditar,
  dadosVoz,
  onSubmit,
  onUpdate,
}: EntradaDoPainel) => {
  const { categorias, metodos } = useReferenciasDaFamilia(familiaId);
  const formulario = useFormularioLancamento(transacaoParaEditar, dadosVoz);
  const { campos, mudar } = formulario;
  const maisUsadas = useCategoriasMaisUsadas(familiaId, campos.tipo);
  const editando = !!transacaoParaEditar;
  // Derivado para cobrir voz/edição preenchidas antes das categorias carregarem.
  const categoriaIdValido = categoriaIdCompativel(categorias, campos.tipo, campos.categoriaId);
  const ehCredito = metodos.some((m) => m.id === campos.metodoPagamentoId && m.tipo === 'credito');
  const tipoOriginal = transacaoParaEditar?.tipo;
  const usuarioId = usuarioIdDoToken(useAuthSessionStore((s) => s.accessToken));
  const lazer = donoDoLazer({
    tipo: campos.tipo,
    categoriaPapel: categorias.find((c) => c.id === categoriaIdValido)?.papel,
    categoriaId: categoriaIdValido,
    escolhido: campos.lazerDono,
    edicao: transacaoParaEditar,
    usuarioId,
  });
  const cartaoEscolhido = metodos.find(
    (m) => m.id === campos.metodoPagamentoId && m.tipo === 'credito',
  );

  // Troca de tipo só preserva categoria ativa do novo tipo: uma inativa (fora
  // da lista) tem tipo desconhecido e a API rejeitaria a combinação.
  const trocarTipo = (novoTipo: 'receita' | 'despesa') => {
    if (novoTipo === campos.tipo) return;
    const serve = categorias.some((c) => c.id === campos.categoriaId && c.tipo === novoTipo);
    mudar({ tipo: novoTipo, categoriaId: serve ? campos.categoriaId : '' });
  };

  const gravar = async () => {
    const entrada = { campos, categoriaId: categoriaIdValido, ehCredito, lazer: lazer.campos };
    if (editando && onUpdate) return onUpdate(transacaoParaEditar.id, montarEdicao(entrada));
    return onSubmit(montarCriacao(entrada));
  };

  return {
    ...formulario,
    familiaId,
    editando,
    metodos: opcoesDePagamento(metodos, transacaoParaEditar?.metodoPagamentoId),
    maisUsadas,
    categoriaIdValido,
    ehCredito,
    lazer,
    usuarioId,
    cartaoEscolhido: cartaoEscolhido
      ? {
          dataFechamento: cartaoEscolhido.dataFechamento,
          dataVencimento: cartaoEscolhido.dataVencimento,
        }
      : null,
    trocarTipo,
    gravar,
    motivo: motivoDoBloqueio(campos.tipo, campos.valor, categoriaIdValido),
    opcoesDeCategoria: categoriasParaSelecao(categorias, campos.tipo, {
      id: campos.tipo === tipoOriginal ? (transacaoParaEditar?.categoriaId ?? null) : null,
    }),
    nomeDaCategoria:
      categorias.find((c) => c.id === transacaoParaEditar?.categoriaId)?.nome ?? 'Lançamento',
  };
};

export type DadosDoPainel = ReturnType<typeof useDadosDoPainel>;
