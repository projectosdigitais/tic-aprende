import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';

/**
 * Firebase é usado APENAS para autenticação no browser.
 * Os dados do perfil, erros e progresso são geridos pelo Worker Auth.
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

/** Traduz todos os códigos de erro do Firebase para mensagens amigáveis e claras. */
export function mensagemErroAuth(codigo: string | undefined): string | null {
  switch (codigo) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/popup-blocked':
      return 'O seu navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email ou senha incorrectos. Verifique os dados ou clique em "Esqueci a senha" para recuperar o acesso.';
    case 'auth/invalid-email':
      return 'O endereço de email introduzido não parece válido. Verifique se há espaços ou erros de escrita.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta registada com este email. Utilize a opção "Entrar" ou recupere a sua senha.';
    case 'auth/weak-password':
      return 'A senha escolhida é demasiado fraca. Use pelo menos 8 caracteres combinando letras e números.';
    case 'auth/too-many-requests':
      return 'Demasiadas tentativas num curto espaço de tempo. Aguarde alguns minutos ou recupere a sua senha.';
    case 'auth/user-disabled':
      return 'Esta conta foi temporariamente desactivada. Contacte o suporte pelo WhatsApp ou Email.';
    case 'auth/network-request-failed':
      return 'Sem ligação à internet. Verifique a sua rede móvel ou Wi-Fi e tente novamente.';
    case 'auth/account-exists-with-different-credential':
      return 'Este email já está associado a outro método de entrada (por exemplo, Google ou Email/Senha).';
    case 'auth/operation-not-allowed':
      return 'Este método de autenticação não está activo de momento. Tente outra opção ou contacte o suporte.';
    default:
      return 'Não foi possível concluir a autenticação. Verifique a sua ligação e tente novamente.';
  }
}
