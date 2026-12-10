'use client';

import Modal from './Modal';
import { IconeEmail, IconeSms, IconeWhatsapp } from './Icones';
import { useConfig } from '@/lib/useConfig';
import { linkContacto } from '@/lib/util';
import { Carregador } from './Estados';

const ICONES = { whatsapp: IconeWhatsapp, email: IconeEmail, sms: IconeSms };
const NOMES = { whatsapp: 'WhatsApp', email: 'Email', sms: 'SMS' };

export default function ModalContactos({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const config = useConfig();

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Contactos">
      {!config ? (
        <Carregador />
      ) : (
        <ul className="lista-contactos">
          {config.contactos.map((c) => {
            const href = linkContacto(c.tipo, c.valor);
            if (!href) return null;
            const Icone = ICONES[c.tipo];
            return (
              <li key={`${c.tipo}-${c.valor}`}>
                <a
                  href={href}
                  className={`contacto contacto--${c.tipo}`}
                  target={c.tipo === 'whatsapp' ? '_blank' : undefined}
                  rel="noopener noreferrer"
                >
                  <span className="contacto__icone">
                    <Icone />
                  </span>
                  <span className="contacto__textos">
                    <strong>{NOMES[c.tipo]}</strong>
                    <small>{c.rotulo || c.valor}</small>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
