'use client';

import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBook, faFileLines } from '@fortawesome/free-solid-svg-icons';
import { obterPdfBiblioteca } from '@/lib/api';

interface Props {
  caminho: string | null;
  disponivel: boolean;
  classe: number | null;
  categoria: 'manual' | 'programa' | 'guia';
}

export default function CapaPdf({ caminho, disponivel, classe, categoria }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [estado, setEstado] = useState<'placeholder' | 'carregando' | 'pronta'>(
    disponivel && caminho ? 'carregando' : 'placeholder'
  );

  useEffect(() => {
    if (!disponivel || !caminho) {
      setEstado('placeholder');
      return;
    }

    const ctrl = new AbortController();
    let cancelado = false;
    setEstado('carregando');

    (async () => {
      try {
        const blob = await obterPdfBiblioteca(caminho, 'ver', ctrl.signal);
        if (cancelado) return;
        const buffer = await blob.arrayBuffer();
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const doc = await pdfjs.getDocument({ data: buffer }).promise;
        if (cancelado) return;
        const pagina = await doc.getPage(1);
        const viewportBase = pagina.getViewport({ scale: 1 });
        const escala = Math.min(1.4, 340 / viewportBase.width);
        const viewport = pagina.getViewport({ scale: escala });

        const canvas = canvasRef.current;
        if (!canvas || cancelado) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        await pagina.render({ canvasContext: ctx, viewport }).promise;
        if (!cancelado) setEstado('pronta');
      } catch {
        if (!cancelado) setEstado('placeholder');
      }
    })();

    return () => {
      cancelado = true;
      ctrl.abort();
    };
  }, [caminho, disponivel]);

  return (
    <div className="card-livro__capa">
      <canvas
        ref={canvasRef}
        className={`card-livro__canvas${estado === 'pronta' ? ' visivel' : ''}`}
        aria-hidden={estado !== 'pronta'}
      />
      {estado === 'carregando' && <div className="skeleton card-livro__sk" aria-hidden />}
      {estado === 'placeholder' && (
        <div className={`card-livro__placeholder card-livro__placeholder--${categoria}`}>
          <FontAwesomeIcon icon={categoria === 'programa' ? faFileLines : faBook} />
          <span>{classe ? `${classe}ª Classe` : categoria === 'programa' ? 'Programa Oficial' : 'Guia TIC'}</span>
        </div>
      )}
    </div>
  );
}
