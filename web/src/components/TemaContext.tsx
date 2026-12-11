'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMoon, faSun } from '@fortawesome/free-solid-svg-icons';

export type Tema = 'claro' | 'escuro';

const CHAVE_TEMA = 'tic_aprende_tema';

interface ContextoTemaTipo {
  tema: Tema;
  alternarTema: () => void;
  definirTema: (t: Tema) => void;
}

const ContextoTema = createContext<ContextoTemaTipo>({
  tema: 'claro',
  alternarTema: () => undefined,
  definirTema: () => undefined,
});

function aplicarTemaNoDom(t: Tema) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.tema = t;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'escuro' ? '#0c4a6e' : '#0284C7');
}

export function TemaProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>('claro');

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(CHAVE_TEMA);
      if (guardado === 'escuro' || guardado === 'claro') {
        setTema(guardado);
        aplicarTemaNoDom(guardado);
      } else {
        aplicarTemaNoDom('claro');
      }
    } catch {
      /* ignora storage indisponível */
    }
  }, []);

  const definirTema = useCallback((novo: Tema) => {
    setTema(novo);
    aplicarTemaNoDom(novo);
    try {
      localStorage.setItem(CHAVE_TEMA, novo);
    } catch {
      /* ignora */
    }
  }, []);

  const alternarTema = useCallback(() => {
    setTema((actual) => {
      const proximo: Tema = actual === 'escuro' ? 'claro' : 'escuro';
      aplicarTemaNoDom(proximo);
      try {
        localStorage.setItem(CHAVE_TEMA, proximo);
      } catch {
        /* ignora */
      }
      return proximo;
    });
  }, []);

  return (
    <ContextoTema.Provider value={{ tema, alternarTema, definirTema }}>
      {children}
    </ContextoTema.Provider>
  );
}

export function useTema() {
  return useContext(ContextoTema);
}

export function BotaoTema({ variante = 'topo' }: { variante?: 'topo' | 'sidebar' | 'drawer' }) {
  const { tema, alternarTema } = useTema();
  const escuro = tema === 'escuro';
  const titulo = escuro ? 'Mudar para modo claro' : 'Mudar para modo escuro';

  if (variante === 'sidebar') {
    return (
      <button type="button" className="sidebar__mini" onClick={alternarTema} aria-label={titulo}>
        <FontAwesomeIcon icon={escuro ? faSun : faMoon} /> {escuro ? 'Modo Claro' : 'Modo Escuro'}
      </button>
    );
  }

  if (variante === 'drawer') {
    return (
      <button type="button" className="menu-item" onClick={alternarTema} aria-label={titulo}>
        <span className="menu-item__icone">
          <FontAwesomeIcon icon={escuro ? faSun : faMoon} />
        </span>
        <span className="menu-item__label">{escuro ? 'Modo Claro' : 'Modo Escuro'}</span>
        <span className="tema-estado-pill">{escuro ? 'Escuro' : 'Claro'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className="btn-icone btn-icone--topo"
      onClick={alternarTema}
      title={titulo}
      aria-label={titulo}
    >
      <FontAwesomeIcon icon={escuro ? faSun : faMoon} />
    </button>
  );
}
