import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono } from 'next/font/google';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { TemaProvider } from '@/components/TemaContext';
import PwaManager from '@/components/PwaManager';
import './globals.css';

config.autoAddCss = false;

const fonteTitulo = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--fonte-titulo', display: 'swap' });
const fonteCorpo = Inter({ subsets: ['latin'], variable: '--fonte-corpo', display: 'swap' });
const fonteMono = JetBrains_Mono({ subsets: ['latin'], variable: '--fonte-mono', display: 'swap' });

const SITE_URL = 'https://ticaprende.web.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'TIC-APRENDE · Manual Digital de TIC (7ª à 12ª Classe)',
    template: '%s · TIC-APRENDE',
  },
  description:
    'TIC-APRENDE — Aprender hoje, transformar o amanhã! Manual Digital gratuito de TIC (7ª à 12ª Classe) idealizado pelo Professor Manuel Joaquim Manuel, Docente de TIC na Escola Secundária de Mafambisse, Distrito de Dondo, Província de Sofala, Moçambique.',
  keywords: [
    'TIC-APRENDE',
    'Manual Digital de TIC',
    'TIC Moçambique',
    'Ensino Secundário Moçambique',
    '7ª Classe TIC',
    '8ª Classe TIC',
    '9ª Classe TIC',
    '10ª Classe TIC',
    '11ª Classe TIC',
    '12ª Classe TIC',
    'INDE MEC',
    'Exercícios de TIC',
    'Professor Manuel Joaquim Manuel',
  ],
  authors: [{ name: 'Professor Manuel Joaquim Manuel' }],
  creator: 'Professor Manuel Joaquim Manuel',
  publisher: 'TIC-APRENDE',
  applicationName: 'TIC-APRENDE',
  manifest: '/manifest.json',
  referrer: 'strict-origin-when-cross-origin',
  verification: {
    google: 'LeUPzIC4Vt9TGt5PoDjdmMKoquym_so5EggfS6cn_5s',
  },
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '64x64', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TIC-APRENDE',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_MZ',
    url: SITE_URL,
    siteName: 'TIC-APRENDE',
    title: 'TIC-APRENDE · Manual Digital de TIC (7ª à 12ª Classe)',
    description:
      'Plataforma digital gratuita de Tecnologias de Informação e Comunicação fiel ao Programa Oficial INDE/MEC para estudantes e professores da 7ª à 12ª Classe.',
    images: [
      {
        url: '/icons/icon-512.png',
        width: 512,
        height: 512,
        alt: 'TIC-APRENDE — Manual Digital de TIC',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'TIC-APRENDE · Manual Digital de TIC',
    description:
      'Manual Digital de TIC da 7ª à 12ª Classe com conteúdos oficiais, resumos, exercícios com nota de 0 a 20 e biblioteca.',
    images: ['/icons/icon-512.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
    },
  },
};

export const viewport: Viewport = {
  themeColor: '#0284C7',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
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
  const bibApi = origem(process.env.NEXT_PUBLIC_BIBLIOTECA_API_URL);
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
    ? `https://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN}`
    : '';

  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    `connect-src 'self' ${authApi} ${contApi} ${bibApi} blob: https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://apis.google.com`,
    `frame-src 'self' blob: ${authDomain} https://accounts.google.com https://apis.google.com`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
}

const JSON_LD_SITE = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'TIC-APRENDE',
  alternateName: 'Manual Digital de TIC',
  url: SITE_URL,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'All',
  inLanguage: 'pt',
  description:
    'Manual Digital de Tecnologias de Informação e Comunicação para estudantes e professores da 7ª à 12ª Classe em Moçambique.',
  author: {
    '@type': 'Person',
    name: 'Professor Manuel Joaquim Manuel',
  },
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'MZN',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt" suppressHydrationWarning className={`${fonteTitulo.variable} ${fonteCorpo.variable} ${fonteMono.variable}`}>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={politicaSeguranca()} />
        <link rel="manifest" href="/manifest.json" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('tic_aprende_tema');if(t==='escuro'){document.documentElement.dataset.tema='escuro';}}catch(e){}",
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(function(){});});}",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_SITE) }}
        />
      </head>
      <body>
        <TemaProvider>
          <AuthProvider>
            {children}
            <PwaManager />
          </AuthProvider>
        </TemaProvider>
      </body>
    </html>
  );
}
