-- =====================================================================
-- TIC-APRENDE — Dados iniciais (exemplos). Pode editar/apagar no painel
-- do Cloudflare D1 (Workers & Pages → D1 → tic-aprende-db → Console).
-- =====================================================================

INSERT INTO configuracoes (chave, valor) VALUES
  ('nome_app', 'TIC-APRENDE'),
  ('subtitulo', 'Manual Digital de TIC'),
  ('slogan', 'Aprende a praticar e criar com TIC'),
  ('inicio_titulo', 'O manual de TIC que cabe no teu bolso.'),
  ('inicio_texto', 'Lições organizadas da 7ª à 12ª Classe, exercícios com correcção imediata e uma biblioteca digital, para estudantes que querem aprender e professores que querem ensinar melhor.');

INSERT INTO contactos (tipo, valor, rotulo, ordem) VALUES
  ('whatsapp', '+258840000000', 'Fale connosco no WhatsApp', 1),
  ('email', 'contacto@tic-aprende.co.mz', 'Envie-nos um email', 2),
  ('sms', '+258840000000', 'Envie uma SMS', 3);

INSERT INTO paginas (slug, titulo, conteudo) VALUES
  ('sobre', 'Sobre o TIC-APRENDE', '# O que é o TIC-APRENDE

O TIC-APRENDE é um manual digital de Tecnologias de Informação e Comunicação para estudantes e professores da 7ª à 12ª Classe.

## A nossa missão

Tornar o ensino de TIC acessível, prático e actualizado, em qualquer telemóvel.

> Este texto é provisório. Edite-o na tabela **paginas** do D1.'),
  ('termos', 'Termos de Uso', '# Termos de Uso

Ao criar uma conta no TIC-APRENDE, o utilizador aceita estes termos.

## 1. Conta

- Os dados fornecidos devem ser verdadeiros.
- A conta é pessoal e intransmissível.

## 2. Privacidade

- Recolhemos apenas nome, celular, nível, classe, escola e email.
- Os dados não são vendidos nem partilhados com terceiros.

## 3. Conteúdos

Os conteúdos destinam-se a uso educativo e não podem ser revendidos.

> Texto provisório. Edite-o na tabela **paginas** do D1.'),
  ('doar', 'Apoie o projecto', '# Ajude o TIC-APRENDE a crescer

O projecto é gratuito para estudantes e professores. A sua doação ajuda a manter os servidores e a produzir novos conteúdos.

## Como doar

- **M-Pesa:** (a definir)
- **e-Mola:** (a definir)
- **Transferência bancária:** (a definir)

> Texto provisório. Edite-o na tabela **paginas** do D1.');

INSERT INTO classes (id, nome, descricao, ordem) VALUES
  (7,  '7ª Classe',  'Primeiros passos: o computador, o sistema operativo e os ficheiros.', 7),
  (8,  '8ª Classe',  'Processamento de texto, Internet e segurança digital.', 8),
  (9,  '9ª Classe',  'Folha de cálculo e apresentações electrónicas.', 9),
  (10, '10ª Classe', 'Redes de computadores e introdução aos algoritmos.', 10),
  (11, '11ª Classe', 'Programação e bases de dados.', 11),
  (12, '12ª Classe', 'Desenvolvimento web, ética e cidadania digital.', 12);

INSERT INTO unidades (id, classe_id, titulo, descricao, ordem) VALUES
  (1,  7,  'Introdução às TIC', 'O que são as TIC e como funciona um computador.', 1),
  (2,  7,  'Sistema Operativo', 'Trabalhar com o ambiente de trabalho, ficheiros e pastas.', 2),
  (3,  8,  'Processamento de Texto', 'Criar, formatar e enriquecer documentos.', 1),
  (4,  8,  'Internet e Segurança', 'Navegar com responsabilidade e proteger os teus dados.', 2),
  (5,  9,  'Folha de Cálculo', 'Organizar dados e fazer cálculos automáticos.', 1),
  (6,  9,  'Apresentações Electrónicas', 'Comunicar ideias com diapositivos.', 2),
  (7,  10, 'Redes de Computadores', 'Como os computadores comunicam entre si.', 1),
  (8,  10, 'Algoritmos', 'Pensar passo a passo para resolver problemas.', 2),
  (9,  11, 'Programação', 'Variáveis, tipos de dados e decisões.', 1),
  (10, 11, 'Bases de Dados', 'Guardar e consultar informação de forma organizada.', 2),
  (11, 12, 'Desenvolvimento Web', 'Criar páginas com HTML e CSS.', 1),
  (12, 12, 'Ética e Cidadania Digital', 'Direitos, deveres e comportamento online.', 2);

INSERT INTO licoes (id, unidade_id, slug, titulo, resumo, duracao_min, ordem, conteudo) VALUES
(1, 1, 'o-que-sao-as-tic', 'O que são as TIC', 'Definição, exemplos e importância das Tecnologias de Informação e Comunicação.', 10, 1,
'# O que são as TIC

**TIC** significa **Tecnologias de Informação e Comunicação**. São todas as ferramentas que usamos para criar, guardar, processar e partilhar informação.

## Exemplos do dia-a-dia

- O telemóvel com que envias mensagens
- O computador da escola
- A rádio e a televisão
- A Internet

## Porque são importantes?

As TIC facilitam o estudo, o trabalho e a comunicação entre pessoas em qualquer lugar.

> **Pensa:** quantas TIC usaste hoje antes de chegar à escola?'),
(2, 1, 'componentes-do-computador', 'Componentes do computador', 'Hardware e software: as partes físicas e os programas.', 15, 2,
'# Componentes do computador

Um computador tem duas partes que trabalham juntas: o **hardware** e o **software**.

## Hardware (parte física)

- **Unidade central (CPU):** o cérebro do computador
- **Memória RAM:** guarda o que está a ser usado agora
- **Disco:** guarda ficheiros de forma permanente
- **Periféricos:** teclado, rato, monitor, impressora

## Software (programas)

- **Sistema operativo:** Windows, Linux, Android
- **Aplicações:** processador de texto, navegador, jogos

> Regra simples: se podes tocar, é hardware. Se não podes, é software.'),
(3, 2, 'ambiente-de-trabalho', 'O ambiente de trabalho', 'Ligar, desligar e conhecer o ambiente de trabalho.', 10, 1,
'# O ambiente de trabalho

O **sistema operativo** é o programa principal do computador. Ele controla o hardware e permite usar as outras aplicações.

## Elementos do ambiente de trabalho

- **Ícones:** atalhos para programas e ficheiros
- **Barra de tarefas:** mostra os programas abertos
- **Menu Iniciar:** dá acesso a todas as aplicações

## Desligar correctamente

Usa sempre a opção **Encerrar** do menu. Desligar na tomada pode danificar ficheiros.'),
(4, 2, 'ficheiros-e-pastas', 'Ficheiros e pastas', 'Criar, renomear, mover e organizar a informação.', 15, 2,
'# Ficheiros e pastas

Um **ficheiro** é um conjunto de informação guardada com um nome (ex.: `trabalho.docx`). Uma **pasta** serve para organizar ficheiros.

## Operações básicas

1. Criar uma nova pasta
2. Renomear um ficheiro
3. Copiar e colar
4. Mover para outra pasta
5. Eliminar e recuperar da Reciclagem

> **Dica:** dá nomes claros aos ficheiros, como `TIC-7-trabalho-1`.'),
(5, 3, 'criar-e-formatar-documentos', 'Criar e formatar documentos', 'Escrever, guardar e formatar texto.', 15, 1,
'# Criar e formatar documentos

Um **processador de texto** (ex.: Word, LibreOffice Writer) serve para escrever cartas, trabalhos e relatórios.

## Formatação de caracteres

- **Negrito**, *itálico* e sublinhado
- Tipo e tamanho de letra
- Cor do texto

## Formatação de parágrafos

- Alinhamento: esquerda, centro, direita, justificado
- Espaçamento entre linhas
- Marcadores e numeração

> Guarda o trabalho com frequência usando **Ctrl + S**.'),
(6, 3, 'tabelas-e-imagens', 'Tabelas e imagens no texto', 'Inserir tabelas e imagens num documento.', 15, 2,
'# Tabelas e imagens no texto

## Tabelas

As tabelas organizam informação em **linhas** e **colunas**. São úteis para horários, listas de notas e comparações.

## Imagens

- Inserir uma imagem a partir de um ficheiro
- Ajustar o tamanho mantendo a proporção
- Escolher a posição em relação ao texto

> Usa sempre imagens que tens direito a usar e indica a fonte.'),
(7, 4, 'navegar-na-internet', 'Navegar na Internet', 'Navegadores, endereços e motores de pesquisa.', 10, 1,
'# Navegar na Internet

A **Internet** é uma rede mundial que liga milhões de computadores.

## Conceitos importantes

- **Navegador:** programa para abrir páginas (Chrome, Firefox, Edge)
- **Endereço (URL):** ex.: `https://www.exemplo.co.mz`
- **Motor de pesquisa:** ajuda a encontrar informação

## Pesquisar melhor

- Usa palavras-chave curtas
- Compara várias fontes
- Verifica a data da informação'),
(8, 4, 'seguranca-e-privacidade-online', 'Segurança e privacidade online', 'Palavras-passe, burlas e protecção dos teus dados.', 15, 2,
'# Segurança e privacidade online

## Palavras-passe fortes

- Pelo menos 8 caracteres
- Mistura letras, números e símbolos
- Nunca partilhes a tua palavra-passe

## Cuidado com burlas

Desconfia de mensagens que prometem prémios ou pedem códigos recebidos por SMS.

> **Nunca** envies o teu código de verificação a ninguém, nem a quem diz ser da operadora.'),
(9, 5, 'introducao-folha-de-calculo', 'Introdução à folha de cálculo', 'Células, linhas, colunas e tipos de dados.', 15, 1,
'# Introdução à folha de cálculo

Uma **folha de cálculo** (ex.: Excel, LibreOffice Calc) organiza dados numa grelha.

## Elementos

- **Coluna:** identificada por letras (A, B, C…)
- **Linha:** identificada por números (1, 2, 3…)
- **Célula:** cruzamento de linha e coluna (ex.: `B3`)

## Tipos de dados

- Texto
- Números
- Datas
- Fórmulas'),
(10, 5, 'formulas-e-funcoes', 'Fórmulas e funções', 'Calcular automaticamente com SOMA, MÉDIA, MÁXIMO e MÍNIMO.', 20, 2,
'# Fórmulas e funções

Todas as fórmulas começam com o sinal **=**.

## Fórmulas simples

- `=A1+B1` soma duas células
- `=A1*2` multiplica por 2

## Funções úteis

- `=SOMA(A1:A10)`
- `=MÉDIA(A1:A10)`
- `=MÁXIMO(A1:A10)` e `=MÍNIMO(A1:A10)`

> **Desafio:** cria uma tabela com as tuas notas e calcula a média automaticamente.'),
(11, 6, 'criar-apresentacoes', 'Criar apresentações', 'Diapositivos claros, simples e eficazes.', 15, 1,
'# Criar apresentações

Programas como PowerPoint ou LibreOffice Impress servem para apresentar ideias com **diapositivos**.

## Boas práticas

- Pouco texto por diapositivo
- Letra grande e legível
- Imagens que ajudam a explicar
- Cores com bom contraste

## Estrutura sugerida

1. Título
2. Introdução
3. Desenvolvimento
4. Conclusão'),
(12, 7, 'conceitos-de-redes', 'Conceitos de redes', 'O que é uma rede, tipos e equipamentos.', 15, 1,
'# Conceitos de redes

Uma **rede de computadores** é um conjunto de dispositivos ligados para partilhar recursos e informação.

## Tipos de rede

- **LAN:** rede local (escola, casa)
- **MAN:** rede de uma cidade
- **WAN:** rede de grande alcance (a Internet)

## Equipamentos

- Router
- Switch
- Placa de rede
- Ponto de acesso Wi-Fi'),
(13, 7, 'endereco-ip-e-internet', 'Endereço IP e Internet', 'Como cada dispositivo é identificado na rede.', 15, 2,
'# Endereço IP e Internet

Cada dispositivo numa rede tem um **endereço IP**, como uma morada.

## Exemplo

`192.168.1.10` é um endereço IPv4 de uma rede local.

## DNS

O **DNS** traduz nomes fáceis (ex.: `www.exemplo.co.mz`) em endereços IP.

> Sem DNS, terias de decorar números para visitar cada site.'),
(14, 8, 'o-que-e-um-algoritmo', 'O que é um algoritmo', 'Sequência finita de passos para resolver um problema.', 15, 1,
'# O que é um algoritmo

Um **algoritmo** é uma sequência **finita** e **ordenada** de passos para resolver um problema.

## Exemplo: preparar chá

1. Ferver a água
2. Colocar a saqueta na chávena
3. Deitar a água quente
4. Esperar 3 minutos
5. Retirar a saqueta

## Características

- Cada passo é claro
- Tem início e fim
- Produz um resultado'),
(15, 8, 'fluxogramas', 'Fluxogramas', 'Representar algoritmos com símbolos gráficos.', 15, 2,
'# Fluxogramas

Um **fluxograma** representa um algoritmo com símbolos.

## Símbolos principais

- **Oval:** início e fim
- **Rectângulo:** processamento
- **Losango:** decisão (sim ou não)
- **Paralelogramo:** entrada e saída de dados

> **Exercício:** desenha o fluxograma para verificar se um número é par.'),
(16, 9, 'variaveis-e-tipos-de-dados', 'Variáveis e tipos de dados', 'Guardar valores em memória.', 20, 1,
'# Variáveis e tipos de dados

Uma **variável** é um espaço na memória com um nome, onde guardamos um valor.

## Tipos de dados comuns

- **Inteiro:** `15`
- **Real:** `3.14`
- **Texto (string):** `"Olá"`
- **Lógico:** `verdadeiro` ou `falso`

## Exemplo em Python

`idade = 16`

`nome = "Ana"`'),
(17, 9, 'estruturas-de-decisao', 'Estruturas de decisão', 'Se, senão: o programa escolhe um caminho.', 20, 2,
'# Estruturas de decisão

As estruturas de decisão permitem ao programa escolher o que fazer.

## Exemplo em pseudocódigo

1. Ler a nota
2. **Se** nota maior ou igual a 10, escrever "Aprovado"
3. **Senão**, escrever "Reprovado"

## Em Python

`if nota >= 10: print("Aprovado")`'),
(18, 10, 'introducao-bases-de-dados', 'Introdução às bases de dados', 'Tabelas, registos, campos e chave primária.', 20, 1,
'# Introdução às bases de dados

Uma **base de dados** guarda informação de forma organizada para ser consultada rapidamente.

## Conceitos

- **Tabela:** conjunto de dados sobre um assunto (ex.: Alunos)
- **Registo:** uma linha (um aluno)
- **Campo:** uma coluna (nome, classe)
- **Chave primária:** identifica cada registo de forma única

## Consulta SQL simples

`SELECT nome FROM alunos WHERE classe = 11`'),
(19, 11, 'html-estrutura-de-uma-pagina', 'HTML: estrutura de uma página', 'Etiquetas básicas de uma página web.', 20, 1,
'# HTML: estrutura de uma página

**HTML** é a linguagem que estrutura as páginas web.

## Etiquetas essenciais

- `<html>` raiz da página
- `<head>` informação sobre a página
- `<body>` conteúdo visível
- `<h1>` título e `<p>` parágrafo
- `<a>` ligação e `<img>` imagem

> Experimenta criar a tua primeira página com um título e um parágrafo sobre ti.'),
(20, 11, 'css-estilo-e-layout', 'CSS: estilo e layout', 'Cores, letras e organização da página.', 20, 2,
'# CSS: estilo e layout

**CSS** define a aparência de uma página: cores, tamanhos e posições.

## Exemplo

`h1 { color: darkgreen }`

## Propriedades úteis

- `color` e `background`
- `font-size` e `font-family`
- `margin` e `padding`
- `display: flex` para alinhar elementos'),
(21, 12, 'etica-e-direitos-digitais', 'Ética e direitos digitais', 'Direitos de autor, cyberbullying e pegada digital.', 15, 1,
'# Ética e direitos digitais

## Pegada digital

Tudo o que publicas online deixa rasto. Pensa antes de publicar.

## Direitos de autor

Textos, músicas e imagens têm dono. Cita sempre a fonte.

## Cyberbullying

- Não partilhes conteúdos que humilham outras pessoas
- Guarda provas e denuncia
- Fala com um professor ou encarregado

> Sê na Internet a mesma pessoa respeitosa que és na vida real.');

INSERT INTO exercicios (id, classe_id, unidade_id, titulo, descricao, dificuldade, ordem) VALUES
  (1, 7,  1,  'Conhecer o computador', 'Hardware, software e conceitos de TIC.', 'facil', 1),
  (2, 8,  4,  'Segurança na Internet', 'Palavras-passe, burlas e navegação.', 'facil', 1),
  (3, 9,  5,  'Folha de cálculo', 'Células, fórmulas e funções.', 'medio', 1),
  (4, 10, 7,  'Redes e algoritmos', 'Tipos de rede, IP e algoritmos.', 'medio', 1),
  (5, 11, 9,  'Programação e dados', 'Variáveis, decisões e bases de dados.', 'medio', 1),
  (6, 12, 11, 'Web e cidadania digital', 'HTML, CSS e ética digital.', 'dificil', 1);

INSERT INTO perguntas (id, exercicio_id, enunciado, explicacao, ordem) VALUES
  (1,  1, 'Qual destes é um exemplo de hardware?', 'O teclado é uma parte física do computador.', 1),
  (2,  1, 'O que significa a sigla TIC?', 'TIC = Tecnologias de Informação e Comunicação.', 2),
  (3,  1, 'Qual é a função da memória RAM?', 'A RAM guarda temporariamente o que está a ser usado.', 3),
  (4,  2, 'Qual é a palavra-passe mais segura?', 'Mistura de letras, números e símbolos, com 8 ou mais caracteres.', 1),
  (5,  2, 'Recebeste uma SMS a pedir o teu código de verificação. O que fazes?', 'Nunca partilhes códigos de verificação.', 2),
  (6,  2, 'Para que serve um motor de pesquisa?', 'Ajuda a encontrar informação na Internet.', 3),
  (7,  3, 'Como começa uma fórmula na folha de cálculo?', 'Todas as fórmulas começam com o sinal de igual.', 1),
  (8,  3, 'Qual função calcula a média de A1 até A5?', 'MÉDIA calcula a média aritmética do intervalo.', 2),
  (9,  3, 'O que é a célula C4?', 'Cruzamento da coluna C com a linha 4.', 3),
  (10, 4, 'A rede de uma escola é normalmente uma…', 'Uma rede local (LAN) cobre uma área pequena.', 1),
  (11, 4, 'O que faz o DNS?', 'Traduz nomes de domínio em endereços IP.', 2),
  (12, 4, 'Num fluxograma, o losango representa…', 'O losango é usado para decisões.', 3),
  (13, 5, 'Qual é o tipo de dado do valor 3.14?', 'Números com parte decimal são do tipo real.', 1),
  (14, 5, 'Numa tabela de base de dados, uma linha chama-se…', 'Cada linha é um registo.', 2),
  (15, 5, 'Para que serve a chave primária?', 'Identifica cada registo de forma única.', 3),
  (16, 6, 'Qual etiqueta HTML cria uma ligação?', 'A etiqueta a cria hiperligações.', 1),
  (17, 6, 'Que linguagem define as cores e o layout de uma página?', 'CSS define a apresentação visual.', 2),
  (18, 6, 'O que é a pegada digital?', 'É o rasto que deixamos com a nossa actividade online.', 3);

INSERT INTO opcoes (pergunta_id, texto, correta, ordem) VALUES
  (1, 'Teclado', 1, 1), (1, 'Navegador', 0, 2), (1, 'Sistema operativo', 0, 3), (1, 'Processador de texto', 0, 4),
  (2, 'Técnicas de Internet e Computadores', 0, 1), (2, 'Tecnologias de Informação e Comunicação', 1, 2), (2, 'Telefones, Impressoras e Câmaras', 0, 3), (2, 'Textos, Imagens e Cores', 0, 4),
  (3, 'Guardar ficheiros para sempre', 0, 1), (3, 'Imprimir documentos', 0, 2), (3, 'Guardar temporariamente o que está em uso', 1, 3), (3, 'Ligar à Internet', 0, 4),
  (4, '123456', 0, 1), (4, 'meunome', 0, 2), (4, 'Tic#2026maputo', 1, 3), (4, 'password', 0, 4),
  (5, 'Envio o código', 0, 1), (5, 'Não envio e apago a mensagem', 1, 2), (5, 'Envio só metade', 0, 3), (5, 'Partilho com um amigo', 0, 4),
  (6, 'Encontrar informação na Internet', 1, 1), (6, 'Escrever documentos', 0, 2), (6, 'Proteger contra vírus', 0, 3), (6, 'Fazer cálculos', 0, 4),
  (7, 'Com o sinal +', 0, 1), (7, 'Com o sinal =', 1, 2), (7, 'Com a letra F', 0, 3), (7, 'Com um número', 0, 4),
  (8, '=SOMA(A1:A5)', 0, 1), (8, '=MÁXIMO(A1:A5)', 0, 2), (8, '=MÉDIA(A1:A5)', 1, 3), (8, '=CONTAR(A1:A5)', 0, 4),
  (9, 'Linha C, coluna 4', 0, 1), (9, 'Coluna C, linha 4', 1, 2), (9, 'Uma fórmula', 0, 3), (9, 'Um gráfico', 0, 4),
  (10, 'WAN', 0, 1), (10, 'MAN', 0, 2), (10, 'LAN', 1, 3), (10, 'Satélite', 0, 4),
  (11, 'Protege contra vírus', 0, 1), (11, 'Traduz nomes de sites em endereços IP', 1, 2), (11, 'Aumenta a velocidade', 0, 3), (11, 'Guarda palavras-passe', 0, 4),
  (12, 'Início ou fim', 0, 1), (12, 'Uma decisão', 1, 2), (12, 'Entrada de dados', 0, 3), (12, 'Um cálculo', 0, 4),
  (13, 'Inteiro', 0, 1), (13, 'Texto', 0, 2), (13, 'Real', 1, 3), (13, 'Lógico', 0, 4),
  (14, 'Campo', 0, 1), (14, 'Registo', 1, 2), (14, 'Tabela', 0, 3), (14, 'Consulta', 0, 4),
  (15, 'Ordenar a tabela', 0, 1), (15, 'Identificar cada registo de forma única', 1, 2), (15, 'Apagar dados repetidos', 0, 3), (15, 'Proteger com palavra-passe', 0, 4),
  (16, '<p>', 0, 1), (16, '<img>', 0, 2), (16, '<a>', 1, 3), (16, '<h1>', 0, 4),
  (17, 'HTML', 0, 1), (17, 'CSS', 1, 2), (17, 'SQL', 0, 3), (17, 'Python', 0, 4),
  (18, 'O rasto que deixamos online', 1, 1), (18, 'Um tipo de vírus', 0, 2), (18, 'Uma impressão digital no ecrã', 0, 3), (18, 'Um programa de desenho', 0, 4);

INSERT INTO livros (classe_id, titulo, autor, descricao, ordem) VALUES
  (7,  'TIC — 7ª Classe', 'TIC-APRENDE', 'Manual de apoio da 7ª Classe. Adicione o link do PDF em ficheiro_url.', 1),
  (8,  'TIC — 8ª Classe', 'TIC-APRENDE', 'Manual de apoio da 8ª Classe.', 1),
  (9,  'TIC — 9ª Classe', 'TIC-APRENDE', 'Manual de apoio da 9ª Classe.', 1),
  (10, 'TIC — 10ª Classe', 'TIC-APRENDE', 'Manual de apoio da 10ª Classe.', 1),
  (11, 'TIC — 11ª Classe', 'TIC-APRENDE', 'Manual de apoio da 11ª Classe.', 1),
  (12, 'TIC — 12ª Classe', 'TIC-APRENDE', 'Manual de apoio da 12ª Classe.', 1),
  (NULL, 'Guia de Segurança Digital', 'TIC-APRENDE', 'Guia geral para estudantes e professores.', 2);
