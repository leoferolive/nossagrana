import type { PlanoMesPessoaLazer } from '@nossagrana/types';

import { formatBRL } from '../../utils/formatting';
import { nomeDoMes } from '../../utils/date';
import { decimalParaCentavos } from '../../utils/valor-monetario';
import { IconEditar } from '../icons';
import { ALVO_TOQUE_CLASSES } from '../ui/campo-classes';

import { dataDaLiberacao, diaEMes, liberacaoDesatualizada } from './textos-do-lazer';
import { valorDeDesconto } from './textos-do-plano';

interface CartaoDeLazerProps {
  pessoa: PlanoMesPessoaLazer;
  mes: string;
  /** "Lazer na fatura que vence em 05/11" (ver `rotuloDaFatura`). */
  rotuloDaFatura: string;
  /** Mês que não é o corrente: o cartão só informa. */
  somenteLeitura: boolean;
  podeEditarDireito: boolean;
  enviando: boolean;
  onEditarDireito: () => void;
  onRefazer: () => void;
  onDesfazer: () => void;
}

const BOTAO_SECUNDARIO =
  'inline-flex min-h-11 items-center rounded-full border border-border-strong px-4 text-sm font-bold text-text transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50';

const Compras = ({ pessoa }: { pessoa: PlanoMesPessoaLazer }) => (
  <ul className="flex flex-col gap-1">
    {pessoa.compras.map((compra) => (
      <li
        key={compra.transacaoId}
        className="flex items-baseline justify-between gap-3 text-xs font-semibold text-text-dim"
      >
        <span className="min-w-0 break-words">
          {compra.descricao ?? 'Lazer'} · {diaEMes(compra.data)} · {compra.cartaoNome}
        </span>
        <span className="tabular-nums">{formatBRL(compra.valor)}</span>
      </li>
    ))}
  </ul>
);

const LinhaDoDireito = ({
  pessoa,
  mostrarEditar,
  onEditar,
}: {
  pessoa: PlanoMesPessoaLazer;
  mostrarEditar: boolean;
  onEditar: () => void;
}) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-[15px] font-semibold text-text">Direito do mês</span>
    <span className="flex items-center gap-1">
      <span className="text-[15px] font-bold tabular-nums text-text">
        {formatBRL(pessoa.direito)}
      </span>
      {mostrarEditar && (
        <button
          type="button"
          aria-label={`Editar direito de ${pessoa.nome}`}
          onClick={onEditar}
          className={`${ALVO_TOQUE_CLASSES} rounded-full text-text-muted hover:bg-surface`}
        >
          <IconEditar size={18} aria-hidden="true" />
        </button>
      )}
    </span>
  </div>
);

const AcoesDaLiberacao = ({
  nome,
  enviando,
  onRefazer,
  onDesfazer,
}: Pick<CartaoDeLazerProps, 'enviando' | 'onRefazer' | 'onDesfazer'> & { nome: string }) => (
  <div className="flex gap-2">
    <button
      type="button"
      aria-label={`Refazer o lazer de ${nome}`}
      disabled={enviando}
      onClick={onRefazer}
      className={BOTAO_SECUNDARIO}
    >
      Refazer
    </button>
    <button
      type="button"
      aria-label={`Desfazer o lazer de ${nome}`}
      disabled={enviando}
      onClick={onDesfazer}
      className={`${BOTAO_SECUNDARIO} text-danger`}
    >
      Desfazer
    </button>
  </div>
);

const Liberacao = ({
  pessoa,
  somenteLeitura,
  enviando,
  onRefazer,
  onDesfazer,
}: Pick<
  CartaoDeLazerProps,
  'pessoa' | 'somenteLeitura' | 'enviando' | 'onRefazer' | 'onDesfazer'
>) => {
  const { liberacao } = pessoa;
  if (liberacao === null) return null;
  return (
    <div className="flex flex-col gap-2 border-t border-border-soft pt-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-bold text-success">
          Liberado em {dataDaLiberacao(liberacao.liberadoEm)}
        </span>
        <span className="text-[15px] font-bold tabular-nums text-text">
          {formatBRL(liberacao.valor)} liberados
        </span>
      </div>
      {liberacaoDesatualizada(pessoa) && (
        <p className="text-[13px] font-semibold text-warning">
          O valor mudou desde a liberação: agora {formatBRL(pessoa.disponivel)}
        </p>
      )}
      {!somenteLeitura && (
        <AcoesDaLiberacao
          nome={pessoa.nome}
          enviando={enviando}
          onRefazer={onRefazer}
          onDesfazer={onDesfazer}
        />
      )}
    </div>
  );
};

const Identificacao = ({ nome }: { nome: string }) => (
  <div className="flex items-center gap-3">
    <span
      aria-hidden="true"
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-base font-extrabold text-success"
    >
      {nome.charAt(0).toUpperCase()}
    </span>
    <h2 className="min-w-0 flex-1 break-words text-[17px] font-extrabold text-text">{nome}</h2>
  </div>
);

const DisponivelDoMes = ({ pessoa, mes }: { pessoa: PlanoMesPessoaLazer; mes: string }) => (
  <div>
    <p className="text-[13px] font-semibold text-text-dim">Disponível em {nomeDoMes(mes)}</p>
    <p className="text-[26px] font-extrabold leading-tight tabular-nums text-text">
      {formatBRL(pessoa.disponivel)}
    </p>
    {decimalParaCentavos(pessoa.excedente) > 0 && (
      <p className="mt-1 text-[13px] font-semibold text-warning">
        O cartão passou {formatBRL(pessoa.excedente)} do direito
      </p>
    )}
  </div>
);

const LinhaDaFatura = ({ pessoa, rotulo }: { pessoa: PlanoMesPessoaLazer; rotulo: string }) => (
  <div className="flex items-baseline justify-between gap-3">
    <span className="min-w-0 break-words text-[15px] font-semibold text-text">{rotulo}</span>
    <span className="text-[15px] font-bold tabular-nums text-text">
      {pessoa.compras.length === 0 ? 'nenhum' : valorDeDesconto(pessoa.desconto)}
    </span>
  </div>
);

/**
 * Cartão de uma pessoa no passo 4: o disponível do mês em destaque (26/800), o direito, o lazer
 * descontado da fatura com as compras em sublinhas e, depois de liberado, a data, o valor e as
 * ações de refazer e desfazer.
 */
export const CartaoDeLazer = ({
  pessoa,
  mes,
  rotuloDaFatura,
  somenteLeitura,
  podeEditarDireito,
  enviando,
  onEditarDireito,
  onRefazer,
  onDesfazer,
}: CartaoDeLazerProps) => (
  <section
    aria-label={`Lazer de ${pessoa.nome}`}
    className="flex flex-col gap-3 rounded-[18px] bg-panel p-4 shadow-soft"
  >
    <Identificacao nome={pessoa.nome} />
    <DisponivelDoMes pessoa={pessoa} mes={mes} />
    <div className="flex flex-col gap-3 border-t border-border-soft pt-3">
      <LinhaDoDireito
        pessoa={pessoa}
        mostrarEditar={podeEditarDireito && !somenteLeitura}
        onEditar={onEditarDireito}
      />
      <LinhaDaFatura pessoa={pessoa} rotulo={rotuloDaFatura} />
      <Compras pessoa={pessoa} />
    </div>
    <Liberacao
      pessoa={pessoa}
      somenteLeitura={somenteLeitura}
      enviando={enviando}
      onRefazer={onRefazer}
      onDesfazer={onDesfazer}
    />
  </section>
);
