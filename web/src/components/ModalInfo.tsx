'use client';

import Modal from './Modal';
import Markdown from './Markdown';
import { Aviso, Carregador } from './Estados';
import { useApi } from '@/lib/useApi';
import type { Pagina } from '@/lib/tipos';

export type SlugInfo = 'sobre' | 'termos' | 'doar';

const TITULOS: Record<SlugInfo, string> = {
  sobre: 'Sobre o TIC-APRENDE',
  termos: 'Termos de uso',
  doar: 'Apoie o projecto',
};

/** Exibe Sobre, Termos de uso ou Doar em modal (conteúdo vem da tabela "paginas" do D1). */
export default function ModalInfo({ slug, aoFechar }: { slug: SlugInfo | null; aoFechar: () => void }) {
  const { dados, erro, carregando, repetir } = useApi<{ pagina: Pagina }>(slug ? `/paginas/${slug}` : null, false);

  return (
    <Modal aberto={Boolean(slug)} aoFechar={aoFechar} titulo={dados?.pagina.titulo ?? (slug ? TITULOS[slug] : '')}>
      <div style={{ maxHeight: '70dvh', overflowY: 'auto' }}>
        {carregando && <Carregador />}
        {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}
        {dados && <Markdown texto={dados.pagina.conteudo} />}
      </div>
    </Modal>
  );
}
