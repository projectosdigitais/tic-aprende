import type { Metadata } from 'next';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faGraduationCap,
  faBookOpen,
  faSliders,
  faChartLine,
  faChalkboardUser,
  faArrowLeft,
  faArrowRight,
  faFilePdf,
  faMobileScreenButton,
  faQuoteLeft,
} from '@fortawesome/free-solid-svg-icons';
import Logo from '@/components/Logo';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  title: 'Sobre o TIC-APRENDE',
  description:
    'Conheça a história, a missão e as vantagens do TIC-APRENDE — Manual Digital de TIC da 7ª à 12ª Classe criado pelo Professor Manuel Joaquim Manuel.',
  alternates: { canonical: '/sobre/' },
};

const VANTAGENS = [
  {
    icone: faSliders,
    titulo: 'Filtros curriculares organizados',
    texto: 'Navegue em cascata por Classe (7ª à 12ª), Unidade Temática, Tema e Subtema, fiel ao Programa Oficial INDE/MEC.',
  },
  {
    icone: faBookOpen,
    titulo: 'Conteúdos detalhados e resumos',
    texto: 'Estude o desenvolvimento completo com objectivos no infinitivo ou alterne num clique para o resumo essencial.',
  },
  {
    icone: faChartLine,
    titulo: 'Avaliação de 0 a 20 e Meus Erros',
    texto: 'Resolva questões oficiais do programa com correcção na hora, notas de 0 a 20 valores e revisão dos erros cometidos.',
  },
  {
    icone: faFilePdf,
    titulo: 'Ferramentas exclusivas para Professores',
    texto: 'Os docentes podem gerar apontamentos organizados em PDF com o timbre TIC-APRENDE para preparar e partilhar aulas.',
  },
  {
    icone: faMobileScreenButton,
    titulo: 'Acessível no telemóvel e instalável',
    texto: 'Leve, responsivo e preparado como aplicativo PWA para estudar facilmente mesmo com pouca largura de banda.',
  },
  {
    icone: faChalkboardUser,
    titulo: 'Biblioteca Digital integrada',
    texto: 'Pré-visualize e baixe manuais e programas oficiais de ensino num único espaço organizado por classe.',
  },
];

export default function PaginaSobre() {
  return (
    <div className="pub-pagina">
      <div className="header-curvo-wrap header-curvo-wrap--pub">
        <header className="pub-topo container">
          <Logo href="/" claro />
          <div className="pub-topo__accoes">
            <Link href="/" className="btn btn--topo-suave btn--sm">
              <FontAwesomeIcon icon={faArrowLeft} /> Início
            </Link>
            <Link href="/criar-conta/" className="btn btn--branco btn--sm">
              Criar conta
            </Link>
          </div>
        </header>
        <div className="pub-hero container">
          <span className="pub-badge">
            <FontAwesomeIcon icon={faGraduationCap} /> {SITE.subtitulo}
          </span>
          <h1>Sobre o TIC-APRENDE</h1>
          <p>
            Uma plataforma criada para transformar o acesso ao ensino e à aprendizagem de Tecnologias de Informação e Comunicação em Moçambique.
          </p>
        </div>
        <svg className="header-curvo-svg" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,0 C360,36 1080,36 1440,0 L1440,36 L0,36 Z" fill="var(--bg)" />
        </svg>
      </div>

      <main className="container pub-corpo">
        {/* História e Criador */}
        <section className="pub-card pub-historia">
          <div className="pub-historia__icone">
            <FontAwesomeIcon icon={faQuoteLeft} />
          </div>
          <h2>Como nasceu o TIC-APRENDE</h2>
          <p>
            O <strong>TIC-APRENDE</strong> foi idealizado e criado pelo <strong>{SITE.autor}</strong> ao observar,
            no dia-a-dia das escolas secundárias, um <strong>real défice de manuais acessíveis e estruturados</strong>{' '}
            para a disciplina de Tecnologias de Informação e Comunicação (TIC).
          </p>
          <p>
            Muitos estudantes enfrentam dificuldades para estudar fora da sala de aula por falta de livros físicos
            actualizados, e muitos professores precisam de um apoio organizado e fiel ao programa curricular oficial
            para planificar as suas aulas. Foi com esse propósito que nasceu o TIC-APRENDE: democratizar o acesso ao
            manual digital da <strong>7ª à 12ª Classe</strong>, de forma clara, prática e gratuita.
          </p>
        </section>

        {/* Vantagens */}
        <section className="pub-seccao">
          <h2 className="pub-titulo-sec">Principais vantagens do aplicativo</h2>
          <div className="pub-grelha">
            {VANTAGENS.map((v) => (
              <article key={v.titulo} className="pub-card pub-card--vantagem">
                <span className="pub-card__icone">
                  <FontAwesomeIcon icon={v.icone} />
                </span>
                <h3>{v.titulo}</h3>
                <p>{v.texto}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Chamada para acção */}
        <section className="pub-cta">
          <div>
            <h2>Pronto para começar a aprender TIC?</h2>
            <p>Crie a sua conta gratuita em menos de um minuto e aceda a todas as classes do Ensino Secundário.</p>
          </div>
          <div className="pub-cta__btns">
            <Link href="/criar-conta/" className="btn btn--primario">
              Criar conta grátis <FontAwesomeIcon icon={faArrowRight} />
            </Link>
            <Link href="/termos/" className="btn btn--contorno">
              Ler Termos e Privacidade
            </Link>
          </div>
        </section>
      </main>

      <footer className="pub-rodape">
        <div className="container pub-rodape__inner">
          <p>© {new Date().getFullYear()} {SITE.nome} · Criado por {SITE.autor}</p>
          <nav className="pub-rodape__links">
            <Link href="/">Início</Link>
            <Link href="/sobre/">Sobre</Link>
            <Link href="/termos/">Termos e Privacidade</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
