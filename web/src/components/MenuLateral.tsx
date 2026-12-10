'use client';

import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleInfo,
  faFileContract,
  faHeart,
  faChevronRight,
  faRightFromBracket,
  faHeadset,
} from '@fortawesome/free-solid-svg-icons';
import Modal from './Modal';
import { useAuth } from '@/context/AuthContext';
import { nomeClasse } from '@/lib/util';
import type { SlugInfo } from '@/data/site';

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  aoAbrirInfo: (slug: SlugInfo) => void;
  aoAbrirContactos?: () => void;
}

const ITENS = [
  { slug: 'sobre' as SlugInfo, rotulo: 'Sobre o TIC-APRENDE', detalhe: 'Missão e objectivo do projecto', icone: faCircleInfo },
  { slug: 'termos' as SlugInfo, rotulo: 'Termos de Uso e Privacidade', detalhe: 'Regras de utilização e segurança', icone: faFileContract },
  { slug: 'doar' as SlugInfo, rotulo: 'Doar / Apoiar', detalhe: 'Ajude a manter a educação gratuita', icone: faHeart },
];

export default function MenuLateral({ aberto, aoFechar, aoAbrirInfo, aoAbrirContactos }: Props) {
  const router = useRouter();
  const { perfil, sair } = useAuth();

  async function terminar() {
    aoFechar();
    await sair();
    router.replace('/');
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Menu" variante="lado">
      {perfil && (
        <div className="drawer-perfil">
          <span className="avatar avatar--sm">{perfil.nome.trim().charAt(0).toUpperCase()}</span>
          <div className="drawer-perfil__info">
            <strong>{perfil.nome}</strong>
            <small>
              {perfil.nivel === 'professor' ? 'Professor' : 'Estudante'} · {nomeClasse(perfil.classe)}
            </small>
          </div>
        </div>
      )}

      <nav aria-label="Menu institucional">
        <ul className="menu-lista">
          {ITENS.map((i) => (
            <li key={i.slug}>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  aoFechar();
                  aoAbrirInfo(i.slug);
                }}
              >
                <span className="menu-item__icone">
                  <FontAwesomeIcon icon={i.icone} />
                </span>
                <span className="menu-item__textos">
                  <strong>{i.rotulo}</strong>
                  <small>{i.detalhe}</small>
                </span>
                <FontAwesomeIcon icon={faChevronRight} className="menu-item__seta" />
              </button>
            </li>
          ))}

          {aoAbrirContactos && (
            <li>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  aoFechar();
                  aoAbrirContactos();
                }}
              >
                <span className="menu-item__icone">
                  <FontAwesomeIcon icon={faHeadset} />
                </span>
                <span className="menu-item__textos">
                  <strong>Contactos</strong>
                  <small>WhatsApp, Email e SMS</small>
                </span>
                <FontAwesomeIcon icon={faChevronRight} className="menu-item__seta" />
              </button>
            </li>
          )}
        </ul>
      </nav>

      <div className="drawer-rodape">
        {perfil && (
          <button type="button" className="btn btn--fantasma-perigo btn--bloco" onClick={terminar}>
            <FontAwesomeIcon icon={faRightFromBracket} /> Terminar sessão
          </button>
        )}
        <p className="drawer-assinatura">TIC-APRENDE · Manual Digital de TIC</p>
      </div>
    </Modal>
  );
}
