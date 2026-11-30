import type { PlanoMes, PlanoMesPessoaLazer } from '@nossagrana/types';
import { useState } from 'react';
import { Link } from 'react-router';

import { CartaoDeLazer } from '../components/plano/cartao-de-lazer';
import { CabecalhoDePasso } from '../components/plano/cabecalho-de-passo';
import { ConfirmarDesfazerLazer } from '../components/plano/confirmar-desfazer-lazer';
import { EstadoDoPlano } from '../components/plano/estado-do-plano';
import { PainelDeDireito } from '../components/plano/painel-de-direito';
import { RodapeDePasso } from '../components/plano/rodape-de-passo';
import {
  rotuloDaFatura,
  totalALiberar,
  type CartaoDoLazer,
} from '../components/plano/textos-do-lazer';
import { useCartoesDeCredito } from '../hooks/use-cartoes-de-credito';
import { useLazerDoPasso } from '../hooks/use-lazer-do-passo';
import { useMembrosDaFamilia } from '../hooks/use-membros-da-familia';
import { usePlanoMes } from '../hooks/use-plano-mes';
import { CAMINHOS } from '../routes/caminhos';
import { mesCorrenteEmSaoPaulo, nomeDoMes } from '../utils/date';
import { formatBRL } from '../utils/formatting';
import { situacaoDosPassos } from '../utils/plano-mes';
import { centavosParaDecimal } from '../utils/valor-monetario';

interface PassoLazerPageProps {
  familiaId: string;
  /** Mês do plano (AAAA-MM), vindo do Planejar pelo endereço. */
  mes: string;
}

const AVISO = 'rounded-[14px] bg-warning-soft px-4 py-3 text-sm font-semibold text-text';

const AvisosDoLazer = ({ lazer }: { lazer: PlanoMes['lazer'] }) => (
  <>
    {!lazer.categoriaLazerConfigurada && (
      <p className={AVISO}>A família não tem uma categoria de Lazer ativa</p>
    )}
    {lazer.cartoesSemDias.map((cartao) => (
      <p key={cartao.id} className={AVISO}>
        O cartão {cartao.nome} está sem dia de fechamento ou de vencimento: as compras dele contam
        no próprio mês{' '}
        <Link to={CAMINHOS.metodosPagamento} className="font-extrabold text-success underline">
          Métodos de pagamento
        </Link>
      </p>
    ))}
  </>
);

/** Sem a lista de membros não dá para saber quem é admin: avisa em vez de esconder o editar em silêncio. */
const AvisoDeMembros = ({ onTentarDeNovo }: { onTentarDeNovo: () => void }) => (
  <p role="alert" className={AVISO}>
    Não foi possível carregar a lista de pessoas.{' '}
    <button
      type="button"
      onClick={onTentarDeNovo}
      className="inline-flex min-h-11 items-center font-extrabold text-success underline"
    >
      Tentar de novo
    </button>
  </p>
);

interface RodapeDoLazerProps {
  pessoas: PlanoMesPessoaLazer[];
  categoriaConfigurada: boolean;
  enviando: boolean;
  onConfirmar: (usuarioIds: string[]) => void;
}

/** "Total a liberar" e "Confirmar lazer"; some quando todos já estão liberados. */
const RodapeDoLazer = ({
  pessoas,
  categoriaConfigurada,
  enviando,
  onConfirmar,
}: RodapeDoLazerProps) => {
  const { centavos, usuarioIds } = totalALiberar(pessoas);
  if (usuarioIds.length === 0) return null;
  const bloqueado = enviando || !categoriaConfigurada;
  return (
    <RodapeDePasso
      resumo={`Total a liberar · ${usuarioIds.length} ${usuarioIds.length === 1 ? 'pessoa' : 'pessoas'}`}
      total={formatBRL(centavosParaDecimal(centavos))}
      rotuloDoBotao={enviando ? 'Confirmando...' : 'Confirmar lazer'}
      desabilitado={bloqueado}
      motivo={
        enviando ? 'Confirmando, aguarde' : 'A família precisa de uma categoria de Lazer ativa'
      }
      onLancar={() => onConfirmar(usuarioIds)}
    />
  );
};

interface PessoasDoLazerProps {
  plano: PlanoMes;
  mes: string;
  cartoes: CartaoDoLazer[];
  somenteLeitura: boolean;
  souAdmin: boolean;
  lazer: ReturnType<typeof useLazerDoPasso>;
  onEditarDireito: (pessoa: PlanoMesPessoaLazer, origem: HTMLElement | null) => void;
  onDesfazer: (pessoa: PlanoMesPessoaLazer, origem: HTMLElement | null) => void;
}

const PessoasDoLazer = ({
  plano,
  mes,
  cartoes,
  somenteLeitura,
  souAdmin,
  lazer,
  onEditarDireito,
  onDesfazer,
}: PessoasDoLazerProps) => (
  <ul aria-label="Lazer por pessoa" className="flex flex-col gap-3">
    {plano.lazer.pessoas.map((pessoa) => (
      <li key={pessoa.usuarioId}>
        <CartaoDeLazer
          pessoa={pessoa}
          mes={mes}
          rotuloDaFatura={rotuloDaFatura(pessoa, cartoes, plano.lazer.mesVencimento)}
          somenteLeitura={somenteLeitura}
          podeEditarDireito={souAdmin}
          enviando={lazer.enviando}
          onEditarDireito={() => onEditarDireito(pessoa, document.activeElement as HTMLElement)}
          onRefazer={() => void lazer.liberar([pessoa.usuarioId], 'Lazer refeito')}
          onDesfazer={() => onDesfazer(pessoa, document.activeElement as HTMLElement)}
        />
      </li>
    ))}
  </ul>
);

interface PainelAberto {
  tipo: 'direito' | 'desfazer';
  pessoa: PlanoMesPessoaLazer;
  origem: HTMLElement | null;
}

/** Os dois painéis do passo (editar direito e desfazer), no máximo um aberto por vez. */
const PaineisDoLazer = ({
  aberto,
  lazer,
  onFechar,
}: {
  aberto: PainelAberto | null;
  lazer: ReturnType<typeof useLazerDoPasso>;
  onFechar: () => void;
}) => {
  if (aberto === null) return null;
  const { pessoa, origem } = aberto;
  const concluir = async (acao: Promise<boolean>) => {
    if (await acao) onFechar();
  };
  if (aberto.tipo === 'direito') {
    return (
      <PainelDeDireito
        nome={pessoa.nome}
        direito={pessoa.direito}
        salvando={lazer.enviando}
        erro={lazer.erro}
        devolverFocoPara={origem}
        onCancelar={onFechar}
        onSalvar={(valor) => void concluir(lazer.definirDireito(pessoa.usuarioId, valor))}
      />
    );
  }
  return (
    <ConfirmarDesfazerLazer
      nome={pessoa.nome}
      valor={pessoa.liberacao?.valor ?? '0.00'}
      desfazendo={lazer.enviando}
      erro={lazer.erro}
      devolverFocoPara={origem}
      onCancelar={onFechar}
      onConfirmar={() =>
        void concluir(lazer.desfazer(pessoa.usuarioId, pessoa.nome, 'Lazer desfeito'))
      }
    />
  );
};

interface ConteudoDoLazerProps {
  plano: PlanoMes;
  mes: string;
  familiaId: string;
  somenteLeitura: boolean;
  lazer: ReturnType<typeof useLazerDoPasso>;
  onAbrir: (tipo: PainelAberto['tipo']) => PessoasDoLazerProps['onDesfazer'];
  painelAberto: boolean;
}

/** O que a tela mostra com o plano na mão: frase de regra, avisos, cartões e as notas. */
const ConteudoDoLazer = ({
  plano,
  mes,
  familiaId,
  somenteLeitura,
  lazer,
  onAbrir,
  painelAberto,
}: ConteudoDoLazerProps) => {
  const { souAdmin, erro: erroDeMembros, tentarDeNovo } = useMembrosDaFamilia(familiaId);
  const cartoes = useCartoesDeCredito(familiaId);
  return (
    <>
      <p className="px-1 text-sm font-semibold text-text-muted">
        O direito de cada um no mês, menos o lazer que já entrou na fatura do cartão que vence em{' '}
        {nomeDoMes(plano.lazer.mesVencimento)}.
      </p>
      <AvisosDoLazer lazer={plano.lazer} />
      {erroDeMembros && <AvisoDeMembros onTentarDeNovo={tentarDeNovo} />}
      <PessoasDoLazer
        plano={plano}
        mes={mes}
        cartoes={cartoes}
        somenteLeitura={somenteLeitura}
        souAdmin={souAdmin}
        lazer={lazer}
        onEditarDireito={onAbrir('direito')}
        onDesfazer={onAbrir('desfazer')}
      />
      <p className="px-1 text-[13px] font-semibold text-text-dim">
        O desconto soma os lançamentos da categoria Lazer que cada pessoa fez no cartão.
      </p>
      {somenteLeitura && (
        <p className="px-1 text-sm font-bold text-text-muted">
          Só o mês corrente pode liberar o lazer.
        </p>
      )}
      {!painelAberto && lazer.erro && (
        <p role="alert" className="px-1 text-sm font-semibold text-danger">
          {lazer.erro}
        </p>
      )}
    </>
  );
};

/**
 * Passo 4 do plano: por pessoa, o direito, o lazer descontado da fatura que vence no mês e o
 * disponível. "Confirmar lazer" libera o de quem ainda não foi liberado; quem já foi pode refazer
 * ou desfazer. Só o mês corrente escreve: qualquer outro mês (a API responderia 409) só informa.
 */
export const PassoLazerPage = ({ familiaId, mes }: PassoLazerPageProps) => {
  const { plano, carregando, erro, recarregar } = usePlanoMes(familiaId, mes);
  const lazer = useLazerDoPasso({ familiaId, mes });
  const [aberto, setAberto] = useState<PainelAberto | null>(null);
  const somenteLeitura = mes !== mesCorrenteEmSaoPaulo();
  const abrir =
    (tipo: PainelAberto['tipo']): PessoasDoLazerProps['onDesfazer'] =>
    (pessoa, origem) => {
      lazer.limparErro();
      setAberto({ tipo, pessoa, origem });
    };

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <CabecalhoDePasso
        titulo="Lazer de cada um"
        numero={4}
        origem={`${CAMINHOS.planejar}?mes=${mes}`}
        estados={plano ? situacaoDosPassos(plano).map((s) => s.estado) : undefined}
      />
      <div className="flex flex-1 flex-col gap-4 px-3.5 pb-6 md:px-6">
        {plano ? (
          <ConteudoDoLazer
            plano={plano}
            mes={mes}
            familiaId={familiaId}
            somenteLeitura={somenteLeitura}
            lazer={lazer}
            onAbrir={abrir}
            painelAberto={aberto !== null}
          />
        ) : (
          <EstadoDoPlano carregando={carregando} erro={erro} onTentarDeNovo={recarregar} />
        )}
      </div>
      {plano && !somenteLeitura && (
        <RodapeDoLazer
          pessoas={plano.lazer.pessoas}
          categoriaConfigurada={plano.lazer.categoriaLazerConfigurada}
          enviando={lazer.enviando}
          onConfirmar={(ids) => void lazer.liberar(ids, 'Lazer liberado')}
        />
      )}
      <PaineisDoLazer aberto={aberto} lazer={lazer} onFechar={() => setAberto(null)} />
    </div>
  );
};
