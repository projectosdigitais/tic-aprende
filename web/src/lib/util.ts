export const CLASSES = [7, 8, 9, 10, 11, 12] as const;

export const nomeClasse = (n: number | null | undefined) => (n ? `${n}ª Classe` : '—');

export function saudacao(data = new Date()): string {
  const h = data.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? '';

/** Formata nota na escala moçambicana de 0 a 20 valores (ex.: 16,5). */
export function formatarNota20(nota: number): string {
  const segura = Math.max(0, Math.min(20, Number.isFinite(nota) ? nota : 0));
  return segura.toFixed(1).replace('.', ',');
}

export function calcularNota20(acertos: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((acertos / total) * 200) / 10;
}

export function classificarNota20(nota: number): { rotulo: string; tom: 'excelente' | 'bom' | 'suficiente' | 'melhorar' } {
  if (nota >= 17) return { rotulo: 'Excelente', tom: 'excelente' };
  if (nota >= 14) return { rotulo: 'Muito Bom', tom: 'bom' };
  if (nota >= 10) return { rotulo: 'Suficiente', tom: 'suficiente' };
  return { rotulo: 'Precisa reforço', tom: 'melhorar' };
}

export function formatarDataCurta(iso: string): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('pt-MZ', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

/** Gera links seguros para os contactos (WhatsApp abre directamente o chat de suporte). */
export function linkContacto(tipo: 'whatsapp' | 'email' | 'sms', valor: string): string | null {
  if (tipo === 'email') {
    return /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i.test(valor) ? `mailto:${valor}` : null;
  }
  const digitos = valor.replace(/[^\d+]/g, '');
  if (!/^\+?\d{9,15}$/.test(digitos)) return null;
  if (tipo === 'whatsapp') {
    const msg = encodeURIComponent('Olá! Preciso de suporte na plataforma TIC-APRENDE.');
    return `https://wa.me/${digitos.replace('+', '')}?text=${msg}`;
  }
  return `sms:${digitos}`;
}

/* ---------- Foto de Perfil (Guardada EXCLUSIVAMENTE no dispositivo local) ---------- */
const PREFIXO_FOTO = 'tic_aprende_foto_local_';
export const EVENTO_FOTO_LOCAL = 'tic-aprende-foto-local';

export function obterFotoLocal(uid: string | undefined | null): string | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const v = localStorage.getItem(`${PREFIXO_FOTO}${uid}`);
    return v && v.startsWith('data:image/') ? v : null;
  } catch {
    return null;
  }
}

export function guardarFotoLocal(uid: string, dataUrl: string): boolean {
  if (typeof window === 'undefined' || !uid) return false;
  try {
    localStorage.setItem(`${PREFIXO_FOTO}${uid}`, dataUrl);
    window.dispatchEvent(new CustomEvent(EVENTO_FOTO_LOCAL));
    return true;
  } catch {
    return false;
  }
}

export function removerFotoLocal(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    localStorage.removeItem(`${PREFIXO_FOTO}${uid}`);
    window.dispatchEvent(new CustomEvent(EVENTO_FOTO_LOCAL));
  } catch {
    /* ignora */
  }
}
