import type { Metadata, Viewport } from 'next';
import { Fraunces, Source_Sans_3 } from 'next/font/google';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import './globals.css';

const fonteTitulo = Fraunces({ subsets: ['latin'], variable: '--fonte-titulo', display: 'swap' });
const fonteCorpo = Source_Sans_3({ subsets: ['latin'], variable: '--fonte-corpo', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'TIC-APRENDE · Manual Digital de TIC', template: '%s · TIC-APRENDE' },
  description:
    'Manual digital de Tecnologias de Informação e Comunicação para estudantes e professores da 7ª à 12ª Classe.',
  referrer: 'strict-origin-when-cross-origin',
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#1F4D3A',
  width: 'device-width',
  initialScale: 1,
};

// Content-Security-Policy (o GitHub Pages não permite cabeçalhos HTTP, por isso usamos <meta>)
function politicaSeguranca(): string {
  const origem = (url?: string) => {
    try {
      return url ? new URL(url).origin : '';
    } catch {
      return '';
    }
  };
  const api = origem(process.env.NEXT_PUBLIC_API_URL);
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
    ? `https://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN}`
    : '';

  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    `connect-src 'self' ${api} https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com`,
    `frame-src ${authDomain} https://accounts.google.com`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt" className={`${fonteTitulo.variable} ${fonteCorpo.variable}`}>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={politicaSeguranca()} />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
