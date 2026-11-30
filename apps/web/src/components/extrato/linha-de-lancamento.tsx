import type { TransacaoListResponse } from '@nossagrana/types';

import { formatarComSinal, valorAssinadoCentavos } from '@/utils/extrato';

import { useDadosDoExtrato } from './extrato-contexto';
import { IconeCategoria } from './icone-categoria';

type Transacao = TransacaoListResponse['transacoes'][number];

const parcelaDe = (t: Transacao): string | null =>
  t.parcelado && t.parcelaAtual != null && t.numeroParcelas != null
    ? `${t.parcelaAtual}/${t.numeroParcelas}`
    : null;

interface PartesDoMetadado {
  categoriaNome: string;
  /** "Lazer de Leo": vem logo depois da categoria, onde o corte do `truncate` chega por último. */
  lazer: string | null;
  metodoNome: string | null;
}

const metadadoDe = (t: Transacao, { categoriaNome, lazer, metodoNome }: PartesDoMetadado): string =>
  [categoriaNome, lazer, metodoNome, parcelaDe(t), t.recorrente ? 'Recorrente' : null]
    .filter((parte): parte is string => Boolean(parte))
    .join(' · ');

/**
 * Linha do Extrato: ícone da categoria, título, metadado e valor. A linha inteira é um botão
 * (mínimo de 52px, que vence a regra base de 44px) que abre a edição. Nomes e ação vêm do
 * contexto do Extrato.
 */
export const LinhaDeLancamento = ({ transacao }: { transacao: Transacao }) => {
  const { nomeDaCategoria, nomeDoMetodo, rotuloDoLazer, onAbrir } = useDadosDoExtrato();
  const categoriaNome = nomeDaCategoria(transacao.categoriaId);
  const titulo = transacao.descricao || categoriaNome;
  const metadado = metadadoDe(transacao, {
    categoriaNome,
    // A despesa criada pela liberação já se chama "Lazer de Ana": não repete no metadado.
    lazer: rotuloDoLazer(transacao) === titulo ? null : rotuloDoLazer(transacao),
    metodoNome: nomeDoMetodo(transacao.metodoPagamentoId),
  });
  const valor = formatarComSinal(valorAssinadoCentavos(transacao));
  return (
    <li>
      <button
        type="button"
        aria-label={`${titulo}, ${metadado}, ${valor}`}
        onClick={() => onAbrir(transacao)}
        className="flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-surface"
      >
        <IconeCategoria nome={categoriaNome} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-text">{titulo}</span>
          <span className="block truncate text-xs text-text-dim">{metadado}</span>
        </span>
        <span
          className={`shrink-0 text-[15px] font-bold tabular-nums ${transacao.tipo === 'receita' ? 'text-success' : 'text-text'}`}
        >
          {valor}
        </span>
      </button>
    </li>
  );
};
