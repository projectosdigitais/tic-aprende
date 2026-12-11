'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUsers, faBookBookmark, faDatabase, faShieldHalved, faLock } from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import AbaUtilizadores from '@/components/admin/AbaUtilizadores';
import AbaBiblioteca from '@/components/admin/AbaBiblioteca';
import AbaBancoD1 from '@/components/admin/AbaBancoD1';
import { useAuth } from '@/context/AuthContext';

type Aba = 'utilizadores' | 'biblioteca' | 'd1';

function PainelAdmin() {
  const { ehAdmin } = useAuth();
  const [aba, setAba] = useState<Aba>('utilizadores');

  if (!ehAdmin) {
    return (
      <AppShell titulo="Acesso Restrito" subtitulo="Área exclusiva para administradores" voltarPara="/dashboard/">
        <section className="vazio">
          <span className="vazio__icone">
            <FontAwesomeIcon icon={faLock} />
          </span>
          <strong>Acesso reservado à administração</strong>
          <p>A sua conta não possui permissões administrativas para gerir o TIC-APRENDE.</p>
          <div className="vazio__accao">
            <Link href="/dashboard/" className="btn btn--primario btn--sm">
              Voltar ao Painel
            </Link>
          </div>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell
      titulo="Painel Administrativo"
      subtitulo="Gestão completa de Utilizadores, Biblioteca e Banco D1"
      voltarPara="/dashboard/"
    >
      <div className="admin-tabs" role="tablist" aria-label="Secções administrativas">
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
        <FontAwesomeIcon icon={faShieldHalved} /> Sessão administrativa verificada · Todas as alterações são validadas nos servidores Cloudflare Workers.
      </div>

      {aba === 'utilizadores' && <AbaUtilizadores />}
      {aba === 'biblioteca' && <AbaBiblioteca />}
      {aba === 'd1' && <AbaBancoD1 />}
    </AppShell>
  );
}

export default function PaginaAdmin() {
  return (
    <RotaProtegida>
      <PainelAdmin />
    </RotaProtegida>
  );
}
