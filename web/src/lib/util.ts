export const CLASSES = [7, 8, 9, 10, 11, 12] as const;

export const nomeClasse = (n: number | null | undefined) => (n ? `${n}ª Classe` : '—');

export function saudacao(data = new Date()): string {
  const h = data.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? '';

/** Gera links seguros para os contactos (só dígitos / email validado). */
export function linkContacto(tipo: 'whatsapp' | 'email' | 'sms', valor: string): string | null {
  if (tipo === 'email') {
    return /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i.test(valor) ? `mailto:${valor}` : null;
  }
  const digitos = valor.replace(/[^\d+]/g, '');
  if (!/^\+?\d{9,15}$/.test(digitos)) return null;
  return tipo === 'whatsapp' ? `https://wa.me/${digitos.replace('+', '')}` : `sms:${digitos}`;
}
