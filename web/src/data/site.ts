/**
 * Dados institucionais e contactos inline (no repositório GitHub — nunca no D1).
 * Edite aqui os seus números reais de WhatsApp/SMS ou textos sempre que quiser.
 */

export const SITE = {
  nome: 'TIC-APRENDE',
  subtitulo: 'Manual Digital de TIC',
  lema: 'Aprende a praticar e criar com TIC',
  descricao:
    'Plataforma de aprendizagem de Tecnologias de Informação e Comunicação para estudantes e professores da 7ª à 12ª Classe, fiel ao Programa Oficial INDE/MEC.',
};

export interface ContactoItem {
  tipo: 'whatsapp' | 'email' | 'sms';
  rotulo: string;
  valor: string;
  descricao: string;
}

export const CONTACTOS: ContactoItem[] = [
  {
    tipo: 'whatsapp',
    rotulo: 'WhatsApp',
    valor: '+258840000000',
    descricao: 'Fale connosco directamente pelo WhatsApp',
  },
  {
    tipo: 'email',
    rotulo: 'Email',
    valor: 'projectosdigitais08@gmail.com',
    descricao: 'Envie dúvidas, sugestões ou parcerias',
  },
  {
    tipo: 'sms',
    rotulo: 'SMS',
    valor: '+258840000000',
    descricao: 'Envie uma mensagem de texto rápida',
  },
];

export type SlugInfo = 'sobre' | 'termos' | 'doar';

export const PAGINAS_INFO: Record<SlugInfo, { titulo: string; conteudo: string }> = {
  sobre: {
    titulo: 'Sobre o TIC-APRENDE',
    conteudo: `## A nossa missão

O **TIC-APRENDE** é um manual digital interactivo de Tecnologias de Informação e Comunicação (TIC), concebido para estudantes e professores do Ensino Secundário em Moçambique (1º e 2º Ciclo — da 7ª à 12ª Classe).

## O que oferecemos

- **Conteúdos estruturados por trimestre, unidade temática, tema e subtema**, fiéis ao Programa de Ensino Oficial (INDE/MEC).
- **Filtros inteligentes em cascata** para estudar exactamente os subtemas que precisa, com modo de leitura completo ou **apenas resumo**.
- **Exercícios aleatórios com correcção em tempo real** e explicação imediata para consolidar a aprendizagem.
- **Caderno de Meus Erros** para rever os pontos que precisam de mais atenção até os dominar por completo.

## Para quem foi criado

Tanto para **estudantes** que querem estudar e praticar a partir do telemóvel ou computador, como para **professores** que procuram um apoio didáctico estruturado com objectivos claros e sugestões metodológicas STEM.`,
  },
  termos: {
    titulo: 'Termos de Uso e Privacidade',
    conteudo: `## 1. Utilização da plataforma

Ao criar conta no **TIC-APRENDE**, o utilizador compromete-se a fornecer dados verdadeiros e a utilizar a plataforma exclusivamente para fins educativos.

## 2. Privacidade e protecção de dados

- Recolhemos apenas os dados necessários para personalizar o estudo: **nome, número de celular, nível (estudante ou professor), classe, escola e email**.
- A autenticação é gerida com segurança pelo **Firebase Authentication** e os dados do perfil são processados exclusivamente pelo nosso servidor isolado com encriptação em trânsito (HTTPS/TLS).
- Os seus dados **nunca** são vendidos nem partilhados com terceiros.

## 3. Propriedade dos conteúdos

Os conteúdos didácticos, resumos e exercícios do **TIC-APRENDE** destinam-se ao uso escolar e pessoal de aprendizagem, não sendo permitida a revenda comercial sem autorização.

## 4. Contacto e eliminação de conta

Para questões de privacidade ou pedidos de remoção de conta, escreva para **projectosdigitais08@gmail.com**.`,
  },
  doar: {
    titulo: 'Apoiar o Projecto TIC-APRENDE',
    conteudo: `## Ajude a manter o ensino digital gratuito

O **TIC-APRENDE** é um projecto educativo pensado para facilitar o acesso ao conhecimento de TIC em todo o país, sem barreiras para estudantes e professores.

## Como o seu apoio ajuda

- Manutenção da infraestrutura e servidores seguros;
- Produção de novos exercícios, resumos e manuais digitais;
- Melhoria contínua da acessibilidade para telemóveis com pouca ligação à internet.

## Canais de apoio

- **Email de contacto:** projectosdigitais08@gmail.com
- **M-Pesa / e-Mola / Transferência:** entre em contacto pelo botão **Contactos** no topo para receber os dados oficiais de contribuição.

> Obrigado por acreditar na educação digital!`,
  },
};
