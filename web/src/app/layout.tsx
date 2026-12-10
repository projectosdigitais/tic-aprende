import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono } from 'next/font/google';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import './globals.css';

config.autoAddCss = false;

const fonteTitulo = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--fonte-titulo', display: 'swap' });
const fonteCorpo = Inter({ subsets: ['latin'], variable: '--fonte-corpo', display: 'swap' });
const fonteMono = JetBrains_Mono({ subsets: ['latin'], variable: '--fonte-mono', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'TIC-APRENDE · Manual Digital de TIC', template: '%s · TIC-APRENDE' },
  description:
    'Manual digital de Tecnologias de Informação e Comunicação para estudantes e professores da 7ª à 12ª Classe.',
  referrer: 'strict-origin-when-cross-origin',
};

export const viewport: Viewport = {
  themeColor: '#0D5C4B',
  width: 'device-width',
  initialScale: 1,
};

function politicaSeguranca(): string {
  const origem = (url?: string) => {
    try {
      return url ? new URL(url).origin : '';
    } catch {
      return '';
    }
  };
  const authApi = origem(process.env.NEXT_PUBLIC_AUTH_API_URL);
  const contApi = origem(process.env.NEXT_PUBLIC_CONTEUDOS_API_URL);
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
    ? `https://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN}`
    : '';

  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    `connect-src 'self' ${authApi} ${contApi} https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://apis.google.com`,
    `frame-src ${authDomain} https://accounts.google.com https://apis.google.com`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt" className={`${fonteTitulo.variable} ${fonteCorpo.variable} ${fonteMono.variable}`}>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={politicaSeguranca()} />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
