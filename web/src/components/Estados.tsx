'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotateRight, faTriangleExclamation, faFolderOpen } from '@fortawesome/free-solid-svg-icons';

export function Skeleton({
  largura = '100%',
  altura = '16px',
  raio = '10px',
  classe = '',
}: {
  largura?: string;
  altura?: string;
  raio?: string;
  classe?: string;
}) {
  return <span className={`skeleton ${classe}`} style={{ width: largura, height: altura, borderRadius: raio }} aria-hidden />;
}

export function SkeletonPainel() {
  return (
    <div className="sk-wrap" aria-busy="true" aria-label="A carregar">
      <div className="sk-header-curvo">
        <div className="sk-cabeca">
          <Skeleton largura="38px" altura="38px" raio="11px" classe="skeleton--claro" />
          <Skeleton largura="140px" altura="20px" classe="skeleton--claro" />
          <Skeleton largura="94px" altura="34px" raio="10px" classe="skeleton--claro" />
        </div>
      </div>
      <div className="sk-corpo">
        <Skeleton largura="62%" altura="26px" />
        <Skeleton largura="100%" altura="94px" raio="18px" />
        <div className="sk-dupla">
          <Skeleton largura="100%" altura="110px" raio="16px" />
          <Skeleton largura="100%" altura="110px" raio="16px" />
        </div>
        <Skeleton largura="100%" altura="58px" raio="14px" />
      </div>
    </div>
  );
}

export function SkeletonLista({ quantidade = 3 }: { quantidade?: number }) {
  return (
    <div className="sk-lista" aria-busy="true" aria-label="A carregar lista">
      {Array.from({ length: quantidade }).map((_, i) => (
        <div key={i} className="sk-card">
          <Skeleton largura="42%" altura="13px" />
          <Skeleton largura="88%" altura="18px" />
          <Skeleton largura="65%" altura="13px" />
        </div>
      ))}
    </div>
  );
}

export function Aviso({ mensagem, aoRepetir }: { mensagem: string; aoRepetir?: () => void }) {
  return (
    <div className="aviso" role="alert">
      <div className="aviso__conteudo">
        <FontAwesomeIcon icon={faTriangleExclamation} className="aviso__icone" />
        <p>{mensagem}</p>
      </div>
      {aoRepetir && (
        <button type="button" className="btn btn--contorno btn--sm" onClick={aoRepetir}>
          <FontAwesomeIcon icon={faRotateRight} /> Tentar novamente
        </button>
      )}
    </div>
  );
}

export function Vazio({ titulo, texto, accao }: { titulo: string; texto?: string; accao?: React.ReactNode }) {
  return (
    <div className="vazio">
      <span className="vazio__icone">
        <FontAwesomeIcon icon={faFolderOpen} />
      </span>
      <strong>{titulo}</strong>
      {texto && <p>{texto}</p>}
      {accao && <div className="vazio__accao">{accao}</div>}
    </div>
  );
}
