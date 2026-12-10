import { CLASSES } from '@/lib/util';
import ConteudoClasse from './ConteudoClasse';

// Rotas estáticas: /aprender/7/ … /aprender/12/
export const dynamicParams = false;

export function generateStaticParams() {
  return CLASSES.map((c) => ({ classe: String(c) }));
}

export default async function PaginaClasse({ params }: { params: Promise<{ classe: string }> }) {
  const { classe } = await params;
  return <ConteudoClasse classe={Number(classe)} />;
}
