import type { ReactNode } from 'react';
import { useLocation } from 'react-router';

import { abaDoCaminho, ehTelaDeFluxo, telaDoCaminho } from '../routes/caminhos';

import { BottomNav } from './bottom-nav';
import { Sidebar } from './sidebar';
import { TopBar } from './top-bar';

interface AppShellProps {
  onNovaTransacao: () => void;
  onVoiceActivate?: () => void;
  onLogout: () => void;
  familiaNome?: string;
  children: ReactNode;
}

export const AppShell = ({
  onNovaTransacao,
  onVoiceActivate,
  onLogout,
  familiaNome,
  children,
}: AppShellProps) => {
  const { pathname } = useLocation();
  // Tela de fluxo (passo do plano) tem o próprio rodapé: sem a barra nem a folga dela.
  const comBarra = !ehTelaDeFluxo(pathname);

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Sidebar: visível apenas no desktop */}
      <div className="hidden md:flex">
        <Sidebar onLogout={onLogout} familiaNome={familiaNome} />
      </div>

      {/* Área principal */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* TopBar: visível apenas no desktop */}
        <div className="hidden md:block">
          <TopBar currentScreen={telaDoCaminho(pathname)} onNovaTransacao={onNovaTransacao} />
        </div>

        {/* Conteúdo — padding-bottom no mobile para o último item rolar acima da BottomNav e do "+" (84px + 28px) */}
        <main
          className={`flex-1 overflow-y-auto md:pb-0 ${
            comBarra ? 'pb-[calc(112px+env(safe-area-inset-bottom))]' : ''
          }`}
        >
          {children}
        </main>

        {/* BottomNav: visível apenas no mobile; o "+" mora dentro dela */}
        {comBarra && (
          <div className="md:hidden">
            <BottomNav
              abaAtiva={abaDoCaminho(pathname)}
              onLancar={onNovaTransacao}
              onSegurarLancar={onVoiceActivate}
            />
          </div>
        )}
      </div>
    </div>
  );
};
