import { useMembrosStore } from '@/stores/membros.store';
import { useCallback, useEffect, useState } from 'react';

import { ErrorBanner } from '@/components/error-banner';
import { CabecalhoDetalhe } from '@/components/cabecalho-detalhe';
import { familiaService } from '@/services/auth.service';
import type {
  FamiliaListJoinRequestsResponse,
  FamiliaListMembersResponse,
} from '@nossagrana/types';
import { CAMINHOS } from '../routes/caminhos';

interface FamilySettingsPageProps {
  familiaId: string;
}

export const FamilySettingsPage = ({ familiaId }: FamilySettingsPageProps) => {
  const [membros, setMembros] = useState<FamiliaListMembersResponse['membros']>([]);
  const [solicitacoesPendentes, setSolicitacoesPendentes] = useState<
    FamiliaListJoinRequestsResponse['solicitacoes']
  >([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [isInviteCopied, setIsInviteCopied] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregarMembros = useCallback(() => {
    return familiaService
      .listarMembros(familiaId)
      .then((res) => setMembros(res.membros))
      .catch(() => {
        setErro('Erro ao carregar membros');
      });
  }, [familiaId]);

  useEffect(() => {
    if (!familiaId) return;
    void carregarMembros();
    familiaService
      .listarSolicitacoes(familiaId)
      .then((res) => setSolicitacoesPendentes(res.solicitacoes))
      .catch(() => {
        setErro('Erro ao carregar solicitações');
      });
  }, [familiaId, carregarMembros]);

  const removeMember = async (usuarioId: string) => {
    if (!familiaId) return;
    setErro(null);
    try {
      await familiaService.removerMembro(familiaId, usuarioId);
      setMembros((current) => current.filter((m) => m.usuarioId !== usuarioId));
      // Os chips de "Lazer de quem" e o Extrato leem a lista da store: quem saiu não pode seguir selecionável.
      useMembrosStore.getState().invalidar();
    } catch {
      setErro('Erro ao remover membro');
    }
  };

  const handleRevisarSolicitacao = async (id: string, acao: 'aprovar' | 'rejeitar') => {
    if (!familiaId) return;
    setErro(null);
    try {
      await familiaService.revisarSolicitacao(id, acao, familiaId);
      setSolicitacoesPendentes((current) => current.filter((s) => s.id !== id));
      // Aprovar cria um membro novo; rejeitar não muda a lista de membros.
      if (acao === 'aprovar') {
        useMembrosStore.getState().invalidar();
        await carregarMembros();
      }
    } catch {
      setErro('Erro ao revisar solicitação');
    }
  };

  const generateInviteCode = async () => {
    if (!familiaId) return;
    setErro(null);
    try {
      const res = await familiaService.gerarConvite(familiaId);
      setInviteCode(res.convite.codigo);
      setIsInviteCopied(false);
    } catch {
      setErro('Erro ao gerar convite');
    }
  };

  const copyInviteCode = async () => {
    if (!inviteCode || !navigator.clipboard?.writeText) {
      return;
    }

    await navigator.clipboard.writeText(inviteCode);
    setIsInviteCopied(true);
  };

  const content = (
    <>
      <ErrorBanner error={erro} />
      {/* Membros */}
      <section className="rounded-xl border border-border bg-panel p-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-text-muted">Membros</h2>
        <ul className="space-y-0">
          {membros.map((membro, i) => (
            <li
              key={membro.usuarioId}
              className={`flex items-center gap-3 py-3 ${i < membros.length - 1 ? 'border-b border-border' : ''}`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-success">
                {(membro.nome || membro.usuarioId)[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold text-text">
                  {membro.nome || membro.usuarioId.slice(-8)}
                </div>
              </div>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-bold ${membro.role === 'admin' ? 'bg-accent-soft text-success' : 'bg-surface text-text-muted'}`}
              >
                {membro.role === 'admin' ? 'Admin' : 'Membro'}
              </span>
              {membro.role !== 'admin' && (
                <button
                  type="button"
                  aria-label={`Remover ${membro.nome || membro.usuarioId}`}
                  onClick={() => {
                    void removeMember(membro.usuarioId);
                  }}
                  className="text-xs font-semibold text-danger transition hover:underline"
                >
                  Remover
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Convite */}
      <section className="rounded-xl border border-border bg-panel p-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-text-muted">Convite</h2>
        <button
          type="button"
          onClick={() => {
            void generateInviteCode();
          }}
          className="rounded-md border border-border px-3 py-2 text-xs font-semibold text-success transition hover:border-success"
        >
          Gerar código de convite
        </button>

        {inviteCode && (
          <div className="mt-3 flex items-center justify-between rounded-lg border border-border bg-bg px-4 py-3">
            <code className="text-sm font-semibold tracking-wider text-text">{inviteCode}</code>
            <button
              type="button"
              onClick={() => {
                void copyInviteCode();
              }}
              className="text-xs font-semibold text-success transition hover:underline"
            >
              Copiar
            </button>
          </div>
        )}
        {isInviteCopied && <p className="mt-1 text-xs text-success">Código copiado</p>}
      </section>

      {/* Solicitações Pendentes */}
      <section className="rounded-xl border border-border bg-panel p-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-text-muted">
          Solicitações Pendentes
        </h2>
        {solicitacoesPendentes.length === 0 ? (
          <p className="text-sm text-text-muted">Nenhuma solicitação pendente.</p>
        ) : (
          <ul className="space-y-3">
            {solicitacoesPendentes.map((solicitacao) => (
              <li
                key={solicitacao.id}
                className="flex items-center justify-between rounded-lg border border-border bg-bg px-4 py-3"
              >
                <span className="text-sm font-semibold text-text">{solicitacao.usuarioId}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleRevisarSolicitacao(solicitacao.id, 'aprovar')}
                    className="rounded-md bg-success px-3 py-1 text-xs font-bold text-white transition hover:bg-success-strong"
                  >
                    Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRevisarSolicitacao(solicitacao.id, 'rejeitar')}
                    className="rounded-md border border-border px-3 py-1 text-xs font-bold text-text-muted transition hover:text-text"
                  >
                    Rejeitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <CabecalhoDetalhe titulo="Família" origem={CAMINHOS.mais} />
      <div className="flex-1 space-y-4 p-4">{content}</div>
    </div>
  );
};
