'use client';

import Modal from './Modal';
import Markdown from './Markdown';
import { PAGINAS_INFO, type SlugInfo } from '@/data/site';

/** Exibe Sobre, Termos de Uso e Privacidade ou Doar (100% inline, sem chamadas ao D1). */
export default function ModalInfo({ slug, aoFechar }: { slug: SlugInfo | null; aoFechar: () => void }) {
  const pagina = slug ? PAGINAS_INFO[slug] : null;

  return (
    <Modal aberto={Boolean(pagina)} aoFechar={aoFechar} titulo={pagina?.titulo ?? ''}>
      {pagina && (
        <div className="modal-scroll">
          <Markdown texto={pagina.conteudo} />
        </div>
      )}
    </Modal>
  );
}
