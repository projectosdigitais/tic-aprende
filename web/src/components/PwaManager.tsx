'use client';

import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDownload, faXmark, faMobileScreen } from '@fortawesome/free-solid-svg-icons';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const CHAVE_DISPENSA = 'tic_aprende_pwa_dispensado_ate';

export default function PwaManager() {
  const [eventoInstalacao, setEventoInstalacao] = useState<BeforeInstallPromptEvent | null>(null);
  const [mostrarBanner, setMostrarBanner] = useState(false);
  const [modoIos, setModoIos] = useState(false);
  const [instalando, setInstalando] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1) Registar o Service Worker oficial
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
    }

    // Já está a correr como app instalada?
    const jaInstalado =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (jaInstalado) return;

    // Respeita se o utilizador fechou recentemente (24h)
    try {
      const ate = Number(localStorage.getItem(CHAVE_DISPENSA) || 0);
      if (ate > Date.now()) return;
    } catch {
      /* ignora */
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setEventoInstalacao(e as BeforeInstallPromptEvent);
      setMostrarBanner(true);
    };

    const onInstalled = () => {
      setEventoInstalacao(null);
      setMostrarBanner(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    // Fallback suave para Safari em iPhone/iPad (que não dispara beforeinstallprompt)
    const ua = window.navigator.userAgent;
    const ehIos = /iPhone|iPad|iPod/i.test(ua) && !/CriOS|FxiOS/i.test(ua);
    let timerIos: ReturnType<typeof setTimeout> | null = null;
    if (ehIos) {
      timerIos = setTimeout(() => {
        setModoIos(true);
        setMostrarBanner(true);
      }, 3500);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      if (timerIos) clearTimeout(timerIos);
    };
  }, []);

  async function instalarAgora() {
    if (!eventoInstalacao) return;
    setInstalando(true);
    try {
      await eventoInstalacao.prompt();
      const escolha = await eventoInstalacao.userChoice;
      if (escolha.outcome === 'accepted') {
        setMostrarBanner(false);
        setEventoInstalacao(null);
      }
    } finally {
      setInstalando(false);
    }
  }

  function dispensar() {
    setMostrarBanner(false);
    try {
      localStorage.setItem(CHAVE_DISPENSA, String(Date.now() + 24 * 60 * 60 * 1000));
    } catch {
      /* ignora */
    }
  }

  if (!mostrarBanner) return null;

  return (
    <div className="pwa-banner" role="dialog" aria-label="Instalar aplicativo TIC-APRENDE">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="Ícone TIC-APRENDE" className="pwa-banner__icone" width={44} height={44} />
      <div className="pwa-banner__texto">
        <strong>Aplicativo TIC-APRENDE disponível</strong>
        {modoIos ? (
          <small>Toque em Partilhar e escolha &ldquo;Adicionar ao ecrã inicial&rdquo;.</small>
        ) : (
          <small>Instale no seu dispositivo para estudar mais rápido, em ecrã inteiro.</small>
        )}
      </div>
      <div className="pwa-banner__accoes">
        {!modoIos && eventoInstalacao ? (
          <button type="button" className="btn btn--primario btn--sm" onClick={instalarAgora} disabled={instalando}>
            <FontAwesomeIcon icon={faDownload} /> {instalando ? 'A instalar…' : 'Instalar'}
          </button>
        ) : (
          <span className="pwa-ios-tag">
            <FontAwesomeIcon icon={faMobileScreen} /> Ecrã inicial
          </span>
        )}
        <button type="button" className="pwa-banner__fechar" onClick={dispensar} aria-label="Fechar aviso de instalação">
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>
    </div>
  );
}
