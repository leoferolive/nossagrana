import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { TransacaoParaEditar } from '@/components/lancar/tipos-lancar';
import { TransacaoModal } from '@/components/transacao-modal';
import { ApiError } from '@/services/api-client';
import { familiaService } from '@/services/auth.service';
import { useAuthSessionStore } from '@/stores/auth-session.store';
import { useMembrosStore } from '@/stores/membros.store';
import {
  EDICAO,
  abrir,
  categoria,
  chip,
  configurarPainelDeTeste,
  digitarValor,
  grupo,
  maisOpcoes,
  metodo,
  poremCategorias,
  poremMetodos,
} from '@/test/painel-de-lancar';

vi.mock(
  '@/services/core-financeiro.service',
  async () => (await import('@/test/servicos-financeiros-falsos')).servicosFinanceirosFalsos,
);
vi.mock('@/services/auth.service', () => ({ familiaService: { listarMembros: vi.fn() } }));

configurarPainelDeTeste();

const TOKEN_DO_LEO = `h.${btoa(JSON.stringify({ sub: 'u-leo' }))}.s`;
const MEMBROS = [
  { usuarioId: 'u-leo', familiaId: 'f1', nome: 'Leo', role: 'admin', dataEntrada: '2026-01-01' },
  { usuarioId: 'u-ana', familiaId: 'f1', nome: 'Ana', role: 'membro', dataEntrada: '2026-01-01' },
] as const;

const LAZER = { ...categoria('c-lazer', 'Lazer'), papel: 'lazer' as 'lazer' | null };
const SO_NO_NOME = categoria('c-nome', 'Lazer parecido');
const MERCADO = categoria('c1', 'Mercado');
const NUBANK = { ...metodo('m1', 'Nubank', 'credito'), dataFechamento: 25, dataVencimento: 5 };

const preparar = (categorias = [LAZER, SO_NO_NOME, MERCADO]) => {
  poremCategorias(categorias);
  poremMetodos([NUBANK, metodo('m2', 'Pix', 'pix')]);
};

const NO_LAZER = { ...EDICAO, categoriaId: 'c-lazer', usuarioRegistrouId: 'u-leo' };

beforeEach(() => {
  vi.mocked(familiaService.listarMembros).mockResolvedValue({ membros: [...MEMBROS] });
  useAuthSessionStore.setState({ accessToken: TOKEN_DO_LEO });
  useMembrosStore.getState().reset();
});

describe('Lazer de quem > aparece só na categoria de papel lazer', () => {
  it('a categoria de lazer mostra os chips; a de outro nome ou de nome parecido, não', () => {
    preparar();
    abrir();
    expect(screen.queryByRole('group', { name: 'Lazer de quem' })).not.toBeInTheDocument();
    fireEvent.click(chip('Mercado'));
    expect(screen.queryByRole('group', { name: 'Lazer de quem' })).not.toBeInTheDocument();
    fireEvent.click(chip('Lazer parecido'));
    expect(screen.queryByRole('group', { name: 'Lazer de quem' })).not.toBeInTheDocument();
    fireEvent.click(chip('Lazer'));
    expect(grupo('Lazer de quem')).toBeInTheDocument();
  });

  it('receita nunca mostra "Lazer de quem"', () => {
    preparar([LAZER, categoria('c-sal', 'Salário', 'receita')]);
    abrir();
    fireEvent.click(chip('Lazer'));
    fireEvent.click(chip('Receita'));
    expect(screen.queryByRole('group', { name: 'Lazer de quem' })).not.toBeInTheDocument();
  });
});

describe('Lazer de quem > falha ao carregar os membros', () => {
  it('avisa em vez de mostrar só "Eu | Da família" em silêncio, e "Tentar de novo" recupera', async () => {
    preparar();
    vi.mocked(familiaService.listarMembros).mockRejectedValueOnce(new Error('429'));
    abrir();
    fireEvent.click(chip('Lazer'));
    expect(await screen.findByRole('alert')).toHaveTextContent('lista de pessoas');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('button', { name: 'Ana' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('Lazer de quem > lançamento novo', () => {
  const lancar = () => {
    preparar();
    const { onSubmit } = abrir();
    digitarValor('60');
    return onSubmit;
  };

  it('abre com "Eu" marcado e envia o id de quem está logado', () => {
    const onSubmit = lancar();
    fireEvent.click(chip('Lazer'));
    expect(chip('Eu')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chip('Salvar despesa'));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ categoriaId: 'c-lazer', lazerDeUsuarioId: 'u-leo' }),
    );
    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('lazerDaFamilia');
  });

  it('escolher outra pessoa envia o id dela', async () => {
    const onSubmit = lancar();
    fireEvent.click(chip('Lazer'));
    fireEvent.click(await screen.findByRole('button', { name: 'Ana' }));
    fireEvent.click(chip('Salvar despesa'));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ lazerDeUsuarioId: 'u-ana' }));
  });

  it('"Da família" envia lazerDaFamilia e nenhum dono', () => {
    const onSubmit = lancar();
    fireEvent.click(chip('Lazer'));
    fireEvent.click(chip('Da família'));
    fireEvent.click(chip('Salvar despesa'));
    const corpo = onSubmit.mock.calls[0]?.[0];
    expect(corpo).toMatchObject({ lazerDaFamilia: true });
    expect(corpo).not.toHaveProperty('lazerDeUsuarioId');
  });

  it('categoria que não é lazer não envia campos de lazer', () => {
    const onSubmit = lancar();
    fireEvent.click(chip('Mercado'));
    fireEvent.click(chip('Salvar despesa'));
    const corpo = onSubmit.mock.calls[0]?.[0];
    expect(corpo).not.toHaveProperty('lazerDeUsuarioId');
    expect(corpo).not.toHaveProperty('lazerDaFamilia');
  });

  it('trocar de lazer para outra categoria depois de mexer no chip não envia lazer', () => {
    const onSubmit = lancar();
    fireEvent.click(chip('Lazer'));
    fireEvent.click(chip('Da família'));
    fireEvent.click(chip('Mercado'));
    fireEvent.click(chip('Salvar despesa'));
    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('lazerDaFamilia');
  });
});

describe('Lazer de quem > edição', () => {
  const editar = (transacao: Partial<TransacaoParaEditar>) => {
    preparar();
    const onUpdate = vi.fn();
    abrir({
      onUpdate,
      transacaoParaEditar: {
        ...NO_LAZER,
        lazerDeUsuarioId: null,
        lazerDaFamilia: false,
        ...transacao,
      },
    });
    return onUpdate;
  };

  it('marca o dono gravado e, sem mexer no chip, não envia campos de lazer', async () => {
    const onUpdate = editar({ lazerDeUsuarioId: 'u-ana' });
    expect(await screen.findByRole('button', { name: 'Ana' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(chip('Salvar alterações'));
    const corpo = onUpdate.mock.calls[0]?.[1];
    expect(corpo).not.toHaveProperty('lazerDeUsuarioId');
    expect(corpo).not.toHaveProperty('lazerDaFamilia');
  });

  it('lançamento antigo sem dono: marca quem registrou e não cria dono ao salvar', () => {
    const onUpdate = editar({ usuarioRegistrouId: 'u-leo' });
    expect(chip('Eu')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate.mock.calls[0]?.[1]).not.toHaveProperty('lazerDeUsuarioId');
  });

  it('lançamento da família marca "Da família"', () => {
    editar({ lazerDaFamilia: true });
    expect(chip('Da família')).toHaveAttribute('aria-pressed', 'true');
  });

  it('mudar o chip envia o dono novo', () => {
    const onUpdate = editar({ lazerDeUsuarioId: 'u-ana' });
    fireEvent.click(chip('Eu'));
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate).toHaveBeenCalledWith(
      't1',
      expect.objectContaining({ lazerDeUsuarioId: 'u-leo' }),
    );
  });

  it('mudar para "Da família" envia lazerDaFamilia', () => {
    const onUpdate = editar({ lazerDeUsuarioId: 'u-ana' });
    fireEvent.click(chip('Da família'));
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate.mock.calls[0]?.[1]).toMatchObject({ lazerDaFamilia: true });
  });

  it('trocar para categoria que não é lazer limpa o dono gravado', () => {
    const onUpdate = editar({ lazerDeUsuarioId: 'u-ana' });
    fireEvent.click(chip('Mercado'));
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate.mock.calls[0]?.[1]).toMatchObject({
      lazerDeUsuarioId: null,
      lazerDaFamilia: false,
    });
  });

  it('trocar de categoria sem dono gravado não envia campos de lazer', () => {
    const onUpdate = editar({});
    fireEvent.click(chip('Mercado'));
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate.mock.calls[0]?.[1]).not.toHaveProperty('lazerDeUsuarioId');
  });
});

describe('Lazer de quem > edição com categoria desconhecida no painel', () => {
  const salvarSoOValor = (categorias: Parameters<typeof poremCategorias>[0], extra = {}) => {
    poremCategorias(categorias);
    poremMetodos([NUBANK, metodo('m2', 'Pix', 'pix')]);
    const onUpdate = vi.fn();
    abrir({
      onUpdate,
      transacaoParaEditar: {
        ...NO_LAZER,
        lazerDeUsuarioId: 'u-ana',
        lazerDaFamilia: false,
        ...extra,
      },
    });
    digitarValor('90');
    fireEvent.click(chip('Salvar alterações'));
    return onUpdate.mock.calls[0]?.[1];
  };

  it('lista de categorias vazia (falha ou carregando): o PATCH não leva campo de lazer', () => {
    const corpo = salvarSoOValor([]);
    expect(corpo).not.toHaveProperty('lazerDeUsuarioId');
    expect(corpo).not.toHaveProperty('lazerDaFamilia');
  });

  it('categoria de lazer inativa (fora da lista): o PATCH não leva campo de lazer', () => {
    const corpo = salvarSoOValor([MERCADO]);
    expect(corpo).not.toHaveProperty('lazerDeUsuarioId');
    expect(corpo).not.toHaveProperty('lazerDaFamilia');
  });

  it('despesa da família com a lista vazia também preserva o gravado', () => {
    const corpo = salvarSoOValor([], { lazerDeUsuarioId: null, lazerDaFamilia: true });
    expect(corpo).not.toHaveProperty('lazerDaFamilia');
  });

  it('trocar de Lazer para uma categoria conhecida que não é lazer limpa o dono', () => {
    const corpo = salvarSoOValor([LAZER, MERCADO]);
    expect(corpo).not.toHaveProperty('lazerDeUsuarioId');
    poremCategorias([LAZER, MERCADO]);
    cleanup();
    const onUpdate = vi.fn();
    abrir({
      onUpdate,
      transacaoParaEditar: { ...NO_LAZER, lazerDeUsuarioId: 'u-ana', lazerDaFamilia: false },
    });
    fireEvent.click(chip('Mercado'));
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate.mock.calls[0]?.[1]).toMatchObject({
      lazerDeUsuarioId: null,
      lazerDaFamilia: false,
    });
  });
});

describe('Lazer de quem > troca de tipo e categorias que chegam depois', () => {
  const SALARIO = categoria('c-sal', 'Salário', 'receita');
  const editarComDono = () => {
    const onUpdate = vi.fn();
    const utils = abrir({
      onUpdate,
      transacaoParaEditar: { ...NO_LAZER, lazerDeUsuarioId: 'u-ana', lazerDaFamilia: false },
    });
    return { onUpdate, ...utils };
  };

  it('de despesa de lazer para receita (categoria conhecida): o PATCH limpa o dono', () => {
    poremCategorias([LAZER, MERCADO, SALARIO]);
    poremMetodos([NUBANK]);
    const { onUpdate } = editarComDono();
    fireEvent.click(chip('Receita'));
    expect(screen.queryByRole('group', { name: 'Lazer de quem' })).not.toBeInTheDocument();
    fireEvent.click(chip('Salário'));
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate.mock.calls[0]?.[1]).toMatchObject({
      tipo: 'receita',
      categoriaId: 'c-sal',
      lazerDeUsuarioId: null,
      lazerDaFamilia: false,
    });
  });

  it('categorias que ainda não chegaram: o PATCH não leva dono e o painel não mostra o lazer', () => {
    poremCategorias([]);
    poremMetodos([NUBANK]);
    const { onUpdate } = editarComDono();
    expect(screen.queryByRole('group', { name: 'Lazer de quem' })).not.toBeInTheDocument();
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate.mock.calls[0]?.[1]).not.toHaveProperty('lazerDeUsuarioId');
    expect(onUpdate.mock.calls[0]?.[1]).not.toHaveProperty('lazerDaFamilia');
  });

  it('categorias que chegam depois de o painel abrir: os chips aparecem e trocar de categoria limpa o dono', () => {
    poremCategorias([]);
    poremMetodos([NUBANK]);
    const { onUpdate } = editarComDono();
    act(() => poremCategorias([LAZER, MERCADO]));
    expect(grupo('Lazer de quem')).toBeInTheDocument();
    fireEvent.click(chip('Mercado'));
    fireEvent.click(chip('Salvar alterações'));
    expect(onUpdate.mock.calls[0]?.[1]).toMatchObject({
      lazerDeUsuarioId: null,
      lazerDaFamilia: false,
    });
  });
});

describe('Lazer de quem > nota do mês em que desconta', () => {
  const editarNoCartao = (extra: Partial<TransacaoParaEditar> = {}) => {
    preparar();
    abrir({
      onUpdate: vi.fn(),
      transacaoParaEditar: {
        ...NO_LAZER,
        valor: '60.00',
        lazerDeUsuarioId: 'u-leo',
        lazerDaFamilia: false,
        metodoPagamentoId: 'm1',
        ...extra,
      },
    });
  };

  it('categoria de lazer no cartão: diz a fatura e o mês, com o nome do dono', async () => {
    editarNoCartao();
    expect(
      await screen.findByText(
        /Entra na fatura que vence em 05\/04 e desconta R\$\s60,00 do lazer de Leo em abril/,
      ),
    ).toBeInTheDocument();
  });

  it('com data depois do fechamento a nota vai para o mês seguinte', async () => {
    editarNoCartao({ data: '2026-03-26' });
    expect(await screen.findByText(/vence em 05\/05 .* em maio/)).toBeInTheDocument();
  });

  it('fora do cartão, a nota diz que não precisa lançar', () => {
    editarNoCartao({ metodoPagamentoId: 'm2' });
    expect(
      screen.getByText(
        'Lazer fora do cartão sai da conta de lazer de cada um e não precisa ser lançado',
      ),
    ).toBeInTheDocument();
  });

  it('categoria que não é lazer não tem nota', () => {
    editarNoCartao({ categoriaId: 'c1' });
    expect(screen.queryByText(/Entra na fatura|fora do cartão/)).not.toBeInTheDocument();
  });
});

describe('Lazer de quem > lançamento liberado pelo plano (409)', () => {
  const montarEdicao = (props: {
    onUpdate?: () => Promise<void>;
    onDelete?: () => Promise<void>;
  }) => {
    preparar();
    render(
      <MemoryRouter>
        <TransacaoModal
          open
          familiaId="f1"
          onClose={vi.fn()}
          onSubmit={vi.fn()}
          transacaoParaEditar={{ ...NO_LAZER, lazerDeUsuarioId: 'u-leo', lazerDaFamilia: false }}
          {...props}
        />
      </MemoryRouter>,
    );
  };
  const MENSAGEM = 'Este é o lazer liberado no plano do mês. Refaça ou desfaça no passo 4.';

  it('salvar: mostra a mensagem com o link para o passo 4 no mês do lançamento', async () => {
    montarEdicao({
      onUpdate: vi
        .fn()
        .mockRejectedValue(new ApiError(409, 'x', undefined, 'LANCAMENTO_DE_LIBERACAO_LAZER')),
    });
    fireEvent.click(chip('Salvar alterações'));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(MENSAGEM);
    expect(screen.getByRole('link', { name: 'Abrir o passo 4' })).toHaveAttribute(
      'href',
      '/planejar/passo/lazer?mes=2026-03',
    );
  });

  it('excluir: a mesma mensagem aparece na confirmação de exclusão', async () => {
    montarEdicao({
      onDelete: vi
        .fn()
        .mockRejectedValue(new ApiError(409, 'x', undefined, 'LANCAMENTO_DE_LIBERACAO_LAZER')),
    });
    maisOpcoes();
    fireEvent.click(chip('Excluir lançamento'));
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }));
    await waitFor(() =>
      expect(screen.getAllByRole('alert').some((a) => a.textContent?.includes(MENSAGEM))).toBe(
        true,
      ),
    );
    expect(screen.getByRole('link', { name: 'Abrir o passo 4' })).toBeInTheDocument();
  });

  it('outro 409, de outro código, não vira a mensagem do lazer liberado', async () => {
    montarEdicao({
      onUpdate: vi.fn().mockRejectedValue(new ApiError(409, 'x', undefined, 'OUTRO')),
    });
    fireEvent.click(chip('Salvar alterações'));
    const alerta = await screen.findByRole('alert');
    expect(alerta).not.toHaveTextContent(MENSAGEM);
    expect(screen.queryByRole('link', { name: 'Abrir o passo 4' })).not.toBeInTheDocument();
  });

  it('outro erro continua com a mensagem genérica', async () => {
    montarEdicao({ onUpdate: vi.fn().mockRejectedValue(new Error('rede')) });
    fireEvent.click(chip('Salvar alterações'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar');
    expect(screen.queryByRole('link', { name: 'Abrir o passo 4' })).not.toBeInTheDocument();
  });
});
