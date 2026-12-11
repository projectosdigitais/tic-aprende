'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUsers, faBookBookmark, faDatabase, faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import AbaUtilizadores from '@/components/admin/AbaUtilizadores';
import AbaBiblioteca from '@/components/admin/AbaBiblioteca';
import AbaBancoD1 from '@/components/admin/AbaBancoD1';
import { useAuth } from '@/context/AuthContext';

type Aba = 'utilizadores' | 'biblioteca' | 'd1';

function PainelGestao() {
  const { ehAdmin } = useAuth();
  const [aba, setAba] = useState<Aba>('utilizadores');

  // Para utilizadores comuns, apresenta resposta neutra de página inexistente (sem expor que é área administrativa)
  if (!ehAdmin) {
    return (
      <div className="auth-layout">
        <main className="auth-card" style={{ textAlign: 'center', marginTop: '3rem' }}>
          <p style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--primaria)', lineHeight: 1 }}>404</p>
          <h1 className="auth-card__titulo" style={{ justifyContent: 'center', marginTop: '0.6rem' }}>
            Página não encontrada
          </h1>
          <p className="auth-card__sub">O endereço solicitado não está disponível.</p>
          <Link href="/dashboard/" className="btn btn--primario btn--sm">
            Voltar ao início
          </Link>
        </main>
      </div>
    );
  }

  return (
    <AppShell
      titulo="Painel de Gestão"
      subtitulo="Utilizadores, Biblioteca (PDFs) e Banco D1"
      voltarPara="/dashboard/"
    >
      <div className="admin-tabs" role="tablist" aria-label="Secções de gestão">
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'utilizadores'}
          className={`admin-tab${aba === 'utilizadores' ? ' activo' : ''}`}
          onClick={() => setAba('utilizadores')}
        >
          <FontAwesomeIcon icon={faUsers} /> <span>Utilizadores</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'biblioteca'}
          className={`admin-tab${aba === 'biblioteca' ? ' activo' : ''}`}
          onClick={() => setAba('biblioteca')}
        >
          <FontAwesomeIcon icon={faBookBookmark} /> <span>Biblioteca (PDFs)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'd1'}
          className={`admin-tab${aba === 'd1' ? ' activo' : ''}`}
          onClick={() => setAba('d1')}
        >
          <FontAwesomeIcon icon={faDatabase} /> <span>Banco D1 & Planilha</span>
        </button>
      </div>

      <div className="admin-badge-seg">
        <FontAwesomeIcon icon={faShieldHalved} /> Sessão administrativa verificada · Rota privada com validação nos 3 Workers.
      </div>

      {aba === 'utilizadores' && <AbaUtilizadores />}
      {aba === 'biblioteca' && <AbaBiblioteca />}
      {aba === 'd1' && <AbaBancoD1 />}
    </AppShell>
  );
}

export default function PaginaTarget() {
  return (
    <RotaProtegida>
      <PainelGestao />
    </RotaProtegida>
  );
}
