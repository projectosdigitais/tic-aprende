import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';

/**
 * Firebase é usado APENAS para autenticação no browser.
 * Os dados do perfil são lidos/escritos pelo Worker (nunca directamente aqui).
 */
const configuracao = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let instancia: Auth | null = null;

export function obterAuth(): Auth {
  if (typeof window === 'undefined') throw new Error('Firebase Auth só funciona no browser.');
  if (!instancia) {
    const app = getApps().length ? getApp() : initializeApp(configuracao);
    instancia = getAuth(app);
    instancia.languageCode = 'pt';
  }
  return instancia;
}

export function provedorGoogle(): GoogleAuthProvider {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
}

/** Traduz códigos de erro do Firebase para mensagens claras (sem revelar se o email existe). */
export function mensagemErroAuth(codigo: string | undefined): string | null {
  switch (codigo) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela do Google. Permita pop-ups e tente de novo.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Email ou senha incorrectos.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta com este email. Use "Entrar".';
    case 'auth/weak-password':
      return 'A senha é demasiado fraca.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    case 'auth/network-request-failed':
      return 'Sem ligação à internet.';
    case 'auth/account-exists-with-different-credential':
      return 'Este email já está associado a outro método de entrada.';
    default:
      return 'Não foi possível concluir. Tente novamente.';
  }
}
