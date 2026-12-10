'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faCommentSms, faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import Modal from './Modal';
import { CONTACTOS } from '@/data/site';
import { linkContacto } from '@/lib/util';

const ICONES = {
  whatsapp: faWhatsapp,
  email: faEnvelope,
  sms: faCommentSms,
};

export default function ModalContactos({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Contactos">
      <p className="modal__intro">Escolha o canal mais conveniente para falar com a equipa do TIC-APRENDE.</p>
      <ul className="lista-contactos">
        {CONTACTOS.map((c) => {
          const href = linkContacto(c.tipo, c.valor);
          if (!href) return null;
          return (
            <li key={c.tipo}>
              <a
                href={href}
                className={`contacto contacto--${c.tipo}`}
                target={c.tipo === 'whatsapp' ? '_blank' : undefined}
                rel="noopener noreferrer"
              >
                <span className="contacto__icone">
                  <FontAwesomeIcon icon={ICONES[c.tipo]} />
                </span>
                <span className="contacto__textos">
                  <strong>{c.rotulo}</strong>
                  <small>{c.descricao}</small>
                  <span className="contacto__valor">{c.valor}</span>
                </span>
                <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="contacto__ext" />
              </a>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
