'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotateRight, faTriangleExclamation, faFolderOpen } from '@fortawesome/free-solid-svg-icons';

export function Skeleton({ largura = '100%', altura = '18px', raio = '10px', classe = '' }: { largura?: string; altura?: string; raio?: string; classe?: string }) {
  return <span className={`skeleton ${classe}`} style={{ width: largura, height: altura, borderRadius: raio }} aria-hidden />;
}

export function SkeletonPainel() {
  return (
    <div className="sk-wrap" aria-busy="true" aria-label="A carregar">
      <div className="sk-cabeca">
        <Skeleton largura="42px" altura="42px" raio="12px" />
        <Skeleton largura="160px" altura="24px" />
        <Skeleton largura="110px" altura="40px" raio="12px" />
      </div>
      <Skeleton largura="180px" altura="14px" />
      <div className="sk-bloco">
        <Skeleton largura="120px" altura="16px" />
        <Skeleton largura="260px" altura="34px" />
        <Skeleton largura="220px" altura="16px" />
      </div>
      <Skeleton largura="100%" altura="118px" raio="20px" />
      <div className="sk-dupla">
        <Skeleton largura="100%" altura="130px" raio="18px" />
        <Skeleton largura="100%" altura="130px" raio="18px" />
      </div>
    </div>
  );
}

export function SkeletonLista({ quantidade = 3 }: { quantidade?: number }) {
  return (
    <div className="sk-lista" aria-busy="true">
      {Array.from({ length: quantidade }).map((_, i) => (
        <div key={i} className="sk-card">
          <Skeleton largura="38%" altura="14px" />
          <Skeleton largura="85%" altura="20px" />
          <Skeleton largura="68%" altura="14px" />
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
