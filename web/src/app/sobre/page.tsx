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
  faQuoteLeft,
  faBullseye,
  faEye,
  faCompass,
  faUsers,
  faHeart,
  faStar,
  faRocket,
  faHandshake,
  faLocationDot,
  faPhone,
  faEnvelope,
  faCheck,
  faLayerGroup,
} from '@fortawesome/free-solid-svg-icons';
import Logo from '@/components/Logo';
import FotoFundador from '@/components/FotoFundador';
import { BotaoTema } from '@/components/TemaContext';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  title: 'Sobre o TIC-APRENDE',
  description:
    'Conheça o TIC-APRENDE — Aprender hoje, transformar o amanhã! Plataforma educativa digital de TIC (7.ª à 12.ª Classe) criada pelo Professor Manuel Joaquim Manuel, Docente de TIC na Escola Secundária de Mafambisse, Distrito de Dondo, Província de Sofala, Moçambique.',
  alternates: { canonical: '/sobre/' },
};

const OBJECTIVOS_ESPECIFICOS = [
  { destaque: 'Conteúdos da 7.ª à 12.ª Classe:', texto: 'Disponibilizar conteúdos educativos de TIC organizados por classe, trimestre, unidade, tema e subtema.' },
  { destaque: 'Acesso digital simplificado:', texto: 'Facilitar o acesso aos materiais de estudo através de telemóveis, tablets e computadores.' },
  { destaque: 'Revisão e consolidação:', texto: 'Apoiar os estudantes na revisão, síntese por resumos e consolidação prática dos conhecimentos.' },
  { destaque: 'Apoio à docência:', texto: 'Auxiliar os professores na preparação, planificação e organização das suas aulas.' },
  { destaque: 'Autonomia de estudo:', texto: 'Incentivar o estudo autónomo e a aprendizagem contínua dentro e fora da sala de aula.' },
  { destaque: 'Cidadania digital:', texto: 'Promover a utilização responsável, ética e educativa das tecnologias digitais.' },
  { destaque: 'Inclusão digital:', texto: 'Contribuir para a inclusão digital no sector da educação em Moçambique.' },
  { destaque: 'Expansão contínua:', texto: 'Ampliar progressivamente os conteúdos, exercícios e manuais disponíveis na plataforma.' },
];

const FUNCIONALIDADES = [
  { num: '1', titulo: 'Conteúdos por classe', texto: 'Organização progressiva dos materiais oficiais da 7.ª à 12.ª classe.' },
  { num: '2', titulo: 'Matérias por temas', texto: 'Apresentação estruturada e sequencial por unidade temática, tema e subtema.' },
  { num: '3', titulo: 'Manuais e apontamentos PDF', texto: 'Consulta digital e download de apontamentos em PDF para alunos e professores.' },
  { num: '4', titulo: 'Exercícios de aprendizagem', texto: 'Actividades práticas e questões curriculares para consolidar cada subtema.' },
  { num: '5', titulo: 'Testes de avaliação (0–20)', texto: 'Questões de múltipla escolha e V/F com correcção na hora, explicação e nota de 0 a 20 valores.' },
  { num: '6', titulo: 'Dicionário e conceitos de TIC', texto: 'Explicação clara de conceitos, termos técnicos e exemplos ligados ao quotidiano.' },
  { num: '7', titulo: 'Biblioteca digital', texto: 'Espaço dedicado a programas oficiais, manuais e guias complementares em PDF.' },
  { num: '8', titulo: 'Actualizações permanentes', texto: 'Introdução regular de novos conteúdos, perguntas e aperfeiçoamento pedagógico.' },
];

const VALORES = [
  { titulo: 'Educação', texto: 'O conhecimento como instrumento de desenvolvimento individual e colectivo.' },
  { titulo: 'Inclusão', texto: 'Oportunidades de aprendizagem para todos, sem discriminação.' },
  { titulo: 'Gratuidade', texto: 'Acesso gratuito aos conteúdos educativos disponibilizados.' },
  { titulo: 'Inovação', texto: 'Utilização inteligente da tecnologia para melhorar a aprendizagem.' },
  { titulo: 'Qualidade', texto: 'Compromisso com conteúdos organizados, claros e pedagogicamente relevantes.' },
  { titulo: 'Partilha', texto: 'Valorização da troca de conhecimentos e experiências entre alunos e docentes.' },
  { titulo: 'Responsabilidade', texto: 'Utilização consciente, segura e educativa das tecnologias digitais.' },
];

const PERSPECTIVAS = [
  'Completar e actualizar continuamente os conteúdos de todas as classes abrangidas (7.ª à 12.ª).',
  'Introduzir vídeos e aulas explicativas para reforçar os temas práticos.',
  'Expandir questionários interactivos, exercícios de revisão e testes automáticos.',
  'Fortalecer ferramentas de apoio à planificação para professores e preparação de avaliações.',
  'Aprofundar o acompanhamento detalhado do progresso individual de aprendizagem.',
  'Optimizar o acesso em dispositivos móveis e facilitar a consulta mesmo com ligação limitada à Internet (PWA e PDF).',
  'Estabelecer parcerias educativas para fortalecer e expandir o impacto do projecto em todo o país.',
];

export default function PaginaSobre() {
  return (
    <div className="pub-pagina">
      <div className="header-curvo-wrap header-curvo-wrap--pub">
        <header className="pub-topo container">
          <Logo href="/" claro />
          <div className="pub-topo__accoes">
            <BotaoTema variante="topo" />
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
            <FontAwesomeIcon icon={faGraduationCap} /> {SITE.nome} · {SITE.subtitulo}
          </span>
          <h1>{SITE.slogan}</h1>
          <p>{SITE.subSlogan}</p>
        </div>
        <svg className="header-curvo-svg" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,0 C360,36 1080,36 1440,0 L1440,36 L0,36 Z" fill="var(--bg)" />
        </svg>
      </div>

      <main className="container pub-corpo">
        {/* Cartão de Apresentação do Fundador com Foto (admin.png) */}
        <section className="pub-card fundador-banner">
          <FotoFundador tamanho="lg" />
          <div className="fundador-banner__info">
            <span className="badge badge--azul">Fundador e Idealizador</span>
            <h2>{SITE.autor}</h2>
            <p className="fundador-banner__cargo">
              <FontAwesomeIcon icon={faLocationDot} /> Docente da disciplina de Tecnologias de Informação e Comunicação
              (TIC) na <strong>Escola Secundária de Mafambisse</strong>, Posto Administrativo de Mafambisse,{' '}
              <strong>Distrito de Dondo, Província de Sofala, Moçambique</strong>.
            </p>
            <div className="fundador-banner__contactos">
              <span>
                <FontAwesomeIcon icon={faPhone} /> {SITE.telefoneFormatado}
              </span>
              <span>
                <FontAwesomeIcon icon={faEnvelope} /> {SITE.emailContacto}
              </span>
            </div>
          </div>
        </section>

        {/* 1. Como nasceu o TIC-APRENDE? */}
        <section className="pub-card sobre-bloco">
          <div className="termos-sec__topo">
            <span className="termos-sec__num">1</span>
            <h2>Como nasceu o TIC-APRENDE?</h2>
          </div>
          <p>
            O <strong>TIC-APRENDE</strong> é um projecto educativo digital idealizado e desenvolvido pelo professor{' '}
            <strong>Manuel Joaquim Manuel</strong>, docente da disciplina de Tecnologias de Informação e Comunicação
            (TIC) na <strong>Escola Secundária de Mafambisse</strong>, situada no posto administrativo de Mafambisse, no
            distrito de Dondo, província de Sofala, em Moçambique.
          </p>
          <p>
            A iniciativa surgiu a partir da experiência profissional do seu fundador e da observação directa das
            necessidades reais do processo de ensino e aprendizagem, particularmente no que diz respeito à{' '}
            <strong>disponibilidade de materiais didácticos acessíveis e organizados</strong> para a disciplina de TIC.
          </p>
          <p>
            Ao acompanhar diferentes instituições de ensino — das escolas básicas às secundárias — identificou-se uma
            dificuldade crítica: muitos alunos não dispõem de manuais organizados para aprofundar os conteúdos fora da
            sala de aula, e os professores necessitam de recursos pedagógicos claros para apoiar a preparação e
            leccionação das aulas.
          </p>
          <p>
            Nasceu assim o <strong>TIC-APRENDE</strong> com o princípio fundamental de{' '}
            <strong>promover o acesso gratuito ao conhecimento</strong> da <strong>7.ª à 12.ª classe</strong>,
            aproximando a tecnologia da educação, incentivando a autonomia dos estudantes e contribuindo para um ensino
            mais digital, inclusivo e acessível em Moçambique.
          </p>
        </section>

        {/* 2. Sobre o projecto */}
        <section className="pub-card sobre-bloco">
          <div className="termos-sec__topo">
            <span className="termos-sec__num">2</span>
            <h2>Sobre o projecto</h2>
          </div>
          <p>
            O <strong>TIC-APRENDE</strong> é uma plataforma educativa digital dedicada à disponibilização de conteúdos
            de Tecnologias de Informação e Comunicação da <strong>7.ª à 12.ª classe</strong>, reunindo materiais
            organizados por classes, unidades temáticas, temas e subtemas.
          </p>
          <p>
            Orientada para <strong>estudantes</strong> e <strong>professores</strong>, foi concebida para funcionar de
            forma leve, simples e responsiva em <strong>telemóveis, tablets e computadores</strong>, podendo inclusive
            ser instalada como aplicativo (PWA/Android).
          </p>
        </section>

        {/* 3. Missão & 4. Visão */}
        <section className="sobre-dupla">
          <article className="pub-card sobre-bloco">
            <div className="termos-sec__topo">
              <span className="termos-sec__num">3</span>
              <h2>
                <FontAwesomeIcon icon={faCompass} /> Missão
              </h2>
            </div>
            <p>
              <strong>Facilitar o acesso gratuito ao conhecimento</strong> na área das Tecnologias de Informação e
              Comunicação, através da disponibilização de conteúdos educativos organizados da{' '}
              <strong>7.ª à 12.ª classe</strong>, contribuindo para a melhoria do processo de ensino e aprendizagem e
              para o desenvolvimento das competências digitais dos estudantes.
            </p>
          </article>

          <article className="pub-card sobre-bloco">
            <div className="termos-sec__topo">
              <span className="termos-sec__num">4</span>
              <h2>
                <FontAwesomeIcon icon={faEye} /> Visão
              </h2>
            </div>
            <p>
              Tornar o <strong>TIC-APRENDE uma plataforma educativa digital de referência em Moçambique</strong>,
              reconhecida pelo seu contributo para o ensino das Tecnologias de Informação e Comunicação e pela promoção
              de uma educação mais acessível, inclusiva e alinhada com os desafios da transformação digital.
            </p>
          </article>
        </section>

        {/* 5. Objectivo Geral & 6. Objectivos Específicos */}
        <section className="pub-card sobre-bloco">
          <div className="termos-sec__topo">
            <span className="termos-sec__num">5</span>
            <h2>
              <FontAwesomeIcon icon={faBullseye} /> Objectivo Geral
            </h2>
          </div>
          <p>
            Desenvolver e disponibilizar uma <strong>plataforma educativa digital gratuita</strong> que facilite o
            acesso aos conteúdos curriculares de Tecnologias de Informação e Comunicação, apoiando alunos e professores
            no processo de ensino e aprendizagem da <strong>7.ª à 12.ª classe</strong>.
          </p>

          <div className="sobre-divisor" />

          <div className="termos-sec__topo">
            <span className="termos-sec__num">6</span>
            <h2>Objectivos Específicos</h2>
          </div>
          <ul className="sobre-lista-check">
            {OBJECTIVOS_ESPECIFICOS.map((obj) => (
              <li key={obj.destaque}>
                <FontAwesomeIcon icon={faCheck} />
                <span>
                  <strong>{obj.destaque}</strong> {obj.texto}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* 7. Público-alvo */}
        <section className="pub-seccao">
          <div className="termos-sec__topo" style={{ marginBottom: '0.85rem' }}>
            <span className="termos-sec__num">7</span>
            <h2 className="pub-titulo-sec" style={{ margin: 0 }}>
              <FontAwesomeIcon icon={faUsers} /> Público-alvo
            </h2>
          </div>
          <div className="pub-grelha">
            <article className="pub-card">
              <span className="pub-card__icone">
                <FontAwesomeIcon icon={faGraduationCap} />
              </span>
              <h3>1. Alunos (7.ª à 12.ª Classe)</h3>
              <p>
                Estudantes que pretendem estudar, baixar apontamentos em PDF, resolver exercícios com nota 0–20 e
                aprofundar os seus conhecimentos na disciplina de TIC.
              </p>
            </article>
            <article className="pub-card">
              <span className="pub-card__icone">
                <FontAwesomeIcon icon={faChalkboardUser} />
              </span>
              <h3>2. Professores</h3>
              <p>
                Docentes que procuram materiais curriculares organizados, objectivos claros, sugestões metodológicas e
                apontamentos em PDF para apoiar a preparação e leccionação das aulas.
              </p>
            </article>
            <article className="pub-card">
              <span className="pub-card__icone">
                <FontAwesomeIcon icon={faBookOpen} />
              </span>
              <h3>3. Comunidade Educativa</h3>
              <p>
                Escolas, encarregados de educação e todos os cidadãos interessados na aprendizagem e no desenvolvimento
                de competências digitais.
              </p>
            </article>
          </div>
        </section>

        {/* 8. Principais funcionalidades */}
        <section className="pub-seccao">
          <div className="termos-sec__topo" style={{ marginBottom: '0.85rem' }}>
            <span className="termos-sec__num">8</span>
            <h2 className="pub-titulo-sec" style={{ margin: 0 }}>
              <FontAwesomeIcon icon={faLayerGroup} /> Principais Funcionalidades da Plataforma
            </h2>
          </div>
          <div className="sobre-func-grid">
            {FUNCIONALIDADES.map((f) => (
              <article key={f.num} className="pub-card sobre-func-card">
                <span className="badge badge--azul">{f.num}</span>
                <h3>{f.titulo}</h3>
                <p>{f.texto}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 9. Valores do projecto */}
        <section className="pub-card sobre-bloco">
          <div className="termos-sec__topo">
            <span className="termos-sec__num">9</span>
            <h2>
              <FontAwesomeIcon icon={faHeart} /> Valores do Projecto
            </h2>
          </div>
          <div className="sobre-valores-grid">
            {VALORES.map((v) => (
              <div key={v.titulo} className="sobre-valor-item">
                <strong>{v.titulo}</strong>
                <span>{v.texto}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 10. Diferencial & 12. Compromisso com a educação */}
        <section className="sobre-dupla">
          <article className="pub-card sobre-bloco">
            <div className="termos-sec__topo">
              <span className="termos-sec__num">10</span>
              <h2>
                <FontAwesomeIcon icon={faStar} /> Diferencial do TIC-APRENDE
              </h2>
            </div>
            <p>
              O principal diferencial do <strong>TIC-APRENDE</strong> é o seu <strong>foco especializado em TIC</strong>,
              reunindo num único ambiente conteúdos sequenciais da 7.ª à 12.ª classe em vez de materiais dispersos.
            </p>
            <p>
              Concebido a partir da vivência real de um professor em sala de aula, valoriza uma aprendizagem prática e
              ligada ao quotidiano dos estudantes e colegas docentes.
            </p>
          </article>

          <article className="pub-card sobre-bloco">
            <div className="termos-sec__topo">
              <span className="termos-sec__num">12</span>
              <h2>
                <FontAwesomeIcon icon={faHandshake} /> Compromisso com a Educação
              </h2>
            </div>
            <p>
              O <strong>TIC-APRENDE</strong> assume o compromisso de promover uma educação mais acessível, moderna e
              inclusiva, oferecendo uma alternativa digital gratuita que complementa os manuais das escolas.
            </p>
            <p>
              A <strong>qualidade pedagógica</strong>, o respeito pelos programas curriculares oficiais e a{' '}
              <strong>actualização permanente</strong> são prioridades contínuas.
            </p>
          </article>
        </section>

        {/* 11. Perspectivas futuras */}
        <section className="pub-card sobre-bloco">
          <div className="termos-sec__topo">
            <span className="termos-sec__num">11</span>
            <h2>
              <FontAwesomeIcon icon={faRocket} /> Perspectivas Futuras
            </h2>
          </div>
          <p>
            O <strong>TIC-APRENDE</strong> é um projecto em crescimento contínuo. Entre as próximas metas destacam-se:
          </p>
          <ul className="sobre-lista-check">
            {PERSPECTIVAS.map((item) => (
              <li key={item}>
                <FontAwesomeIcon icon={faCheck} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 13. Mensagem do Fundador */}
        <section className="pub-card pub-historia sobre-mensagem">
          <div className="termos-sec__topo">
            <span className="termos-sec__num">13</span>
            <h2>Mensagem do Fundador</h2>
          </div>
          <div className="pub-historia__icone">
            <FontAwesomeIcon icon={faQuoteLeft} />
          </div>
          <p>
            O <strong>TIC-APRENDE</strong> nasceu de uma iniciativa pessoal, mas com uma finalidade colectiva:{' '}
            <strong>contribuir para o crescimento da educação através da tecnologia</strong>.
          </p>
          <p>
            Como professor de Tecnologias de Informação e Comunicação, acredito que o acesso ao conhecimento não deve
            ficar limitado às paredes de uma sala de aula nem depender exclusivamente da disponibilidade de manuais
            físicos. Podemos utilizar as ferramentas digitais para criar novas oportunidades de aprendizagem, apoiar os
            professores e incentivar os estudantes a desenvolverem competências decisivas para o presente e o futuro.
          </p>
          <p>
            Este projecto representa o meu contributo para a comunidade educativa, com a esperança de beneficiar muitos
            alunos e professores, não apenas na <strong>província de Sofala</strong>, mas em{' '}
            <strong>todo Moçambique</strong>. O meu compromisso é continuar a trabalhar para que cada estudante encontre
            aqui uma oportunidade para aprender e cada professor encontre um recurso para ensinar.
          </p>

          <div className="fundador-assinatura">
            <FotoFundador tamanho="sm" />
            <div>
              <strong>Manuel Joaquim Manuel</strong>
              <small>Fundador e idealizador do TIC-APRENDE · Professor de TIC</small>
              <small>Escola Secundária de Mafambisse – Distrito de Dondo, Sofala, Moçambique</small>
              <small>
                Telefone/WhatsApp: {SITE.telefoneFormatado} · Email: {SITE.emailContacto}
              </small>
            </div>
          </div>

          <p className="sobre-fecho">
            <strong>TIC-APRENDE — {SITE.slogan}</strong>
            <span>{SITE.subSlogan}</span>
          </p>
        </section>

        {/* Chamada para acção */}
        <section className="pub-cta">
          <div>
            <h2>Pronto para começar a aprender TIC?</h2>
            <p>
              Crie a sua conta gratuita em menos de um minuto e aceda a conteúdos, apontamentos em PDF e exercícios da
              7.ª à 12.ª Classe.
            </p>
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
          <p>
            © {new Date().getFullYear()} {SITE.nome} · {SITE.slogan} · Todos os direitos reservados.
          </p>
          <p className="landing__autoria">
            Criado por <strong>{SITE.autor}</strong> — {SITE.autorCargo}
          </p>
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
