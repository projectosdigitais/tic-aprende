import type { ConteudoSubtema, Perfil } from './tipos';

function limparMarkdownParaPdf(texto: string): string {
  return String(texto || '')
    .replace(/\r\n?/g, '\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/^>\s?/gm, '  ')
    .replace(/^\s*[-•*]\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function carregarLogoBase64(): Promise<string | null> {
  try {
    const resp = await fetch('/logo-ticaprende.png');
    if (!resp.ok) return null;
    const blob = await resp.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('logo'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Gera e descarrega um apontamento didáctico profissional em PDF (para Estudantes e Professores).
 * Cabeçalho superior direito: ícone TIC-APRENDE + nome TIC-APRENDE + descrição "Manual Digital de TIC".
 */
export async function gerarPdfApontamentoProfessor(
  conteudos: ConteudoSubtema[],
  perfil: Perfil
): Promise<void> {
  if (conteudos.length === 0) return;

  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const logoData = await carregarLogoBase64();

  const margemEsq = 15;
  const margemDir = 15;
  const larguraPagina = doc.internal.pageSize.getWidth();
  const alturaPagina = doc.internal.pageSize.getHeight();
  const larguraUtil = larguraPagina - margemEsq - margemDir;
  const limiteInferior = alturaPagina - 18;

  const classe = conteudos[0].classe;
  const unidadeNums = Array.from(new Set(conteudos.map((c) => c.numero_unidade_tematica))).sort((a, b) => a - b);
  const trimestres = Array.from(new Set(conteudos.map((c) => c.trimestre).filter(Boolean)));
  const temas = Array.from(new Set(conteudos.map((c) => c.tema)));
  const dataHoje = new Intl.DateTimeFormat('pt-MZ', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  // ---------- CABEÇALHO SUPERIOR (Página 1) ----------
  // Fundo suave azul claro no topo
  doc.setFillColor(240, 249, 255);
  doc.rect(0, 0, larguraPagina, 36, 'F');
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 35.2, larguraPagina, 1.2, 'F');

  // Lado superior esquerdo: Título organizado do apontamento
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`APONTAMENTO DE TIC — ${classe}ª CLASSE`, margemEsq, 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(51, 65, 85);
  const linhaMeta1 = [
    trimestres.length ? trimestres.join(' / ') : null,
    unidadeNums.length ? `Unidade ${unidadeNums.join(', ')}` : null,
  ]
    .filter(Boolean)
    .join('  •  ');
  if (linhaMeta1) doc.text(linhaMeta1, margemEsq, 18.5);
  const rotuloAutor = perfil.nivel === 'professor' ? 'Professor(a)' : 'Estudante';
  doc.text(`${rotuloAutor}: ${perfil.nome}`, margemEsq, 24);
  doc.text(`Escola: ${perfil.escola}  •  ${dataHoje}`, margemEsq, 29.5);

  // CAMPO SUPERIOR DIREITO: Ícone TIC-APRENDE + Nome TIC-APRENDE + Descrição
  const blocoDirX = larguraPagina - margemDir;
  if (logoData) {
    doc.addImage(logoData, 'PNG', blocoDirX - 15, 5.5, 15, 15);
  }
  doc.setTextColor(2, 132, 199);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TIC-APRENDE', blocoDirX - 18, 12.5, { align: 'right' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text('Manual Digital de TIC', blocoDirX - 18, 17.2, { align: 'right' });
  doc.text('Programa Oficial INDE/MEC', blocoDirX - 18, 21.4, { align: 'right' });

  let y = 44;

  // Tema(s) abrangidos
  doc.setFillColor(224, 242, 254);
  doc.roundedRect(margemEsq, y - 4, larguraUtil, 11, 2, 2, 'F');
  doc.setTextColor(3, 105, 161);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const tituloTemas = doc.splitTextToSize(`Tema(s): ${temas.join(' | ')}`, larguraUtil - 8);
  doc.text(tituloTemas[0], margemEsq + 4, y + 2.8);
  y += 14;

  const garantirEspaco = (necessario: number) => {
    if (y + necessario > limiteInferior) {
      doc.addPage();
      y = 18;
    }
  };

  const escreverParagrafos = (texto: string, tamanho = 10, cor: [number, number, number] = [30, 41, 59]) => {
    const limpo = limparMarkdownParaPdf(texto);
    if (!limpo) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(tamanho);
    doc.setTextColor(cor[0], cor[1], cor[2]);

    const blocos = limpo.split('\n');
    for (const linhaBruta of blocos) {
      const linha = linhaBruta.trim();
      if (!linha) {
        y += 2.6;
        continue;
      }
      const linhasEnvolvidas = doc.splitTextToSize(linha, larguraUtil);
      for (const l of linhasEnvolvidas) {
        garantirEspaco(5.5);
        doc.text(l, margemEsq, y);
        y += 5.1;
      }
      y += 1.2;
    }
  };

  const escreverCaixa = (
    titulo: string,
    conteudo: string,
    fundo: [number, number, number],
    borda: [number, number, number],
    corTitulo: [number, number, number]
  ) => {
    const limpo = limparMarkdownParaPdf(conteudo);
    if (!limpo) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.4);
    const linhas = doc.splitTextToSize(limpo, larguraUtil - 10);
    const alturaCaixa = Math.min(220, 10 + linhas.length * 4.7);

    // Se a caixa inteira cabe na próxima página, salta antes de desenhar
    if (alturaCaixa < 110 && y + alturaCaixa > limiteInferior) {
      doc.addPage();
      y = 18;
    }

    if (y + alturaCaixa <= limiteInferior) {
      doc.setFillColor(fundo[0], fundo[1], fundo[2]);
      doc.setDrawColor(borda[0], borda[1], borda[2]);
      doc.roundedRect(margemEsq, y, larguraUtil, alturaCaixa, 2.2, 2.2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(corTitulo[0], corTitulo[1], corTitulo[2]);
      doc.text(titulo, margemEsq + 5, y + 6.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.3);
      doc.setTextColor(30, 41, 59);
      let cy = y + 11.8;
      for (const l of linhas) {
        doc.text(l, margemEsq + 5, cy);
        cy += 4.7;
      }
      y += alturaCaixa + 5;
    } else {
      // Fallback paginado para textos muito longos
      garantirEspaco(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.8);
      doc.setTextColor(corTitulo[0], corTitulo[1], corTitulo[2]);
      doc.text(titulo, margemEsq, y);
      y += 5.5;
      escreverParagrafos(limpo, 9.4, [30, 41, 59]);
      y += 2;
    }
  };

  // ---------- CORPO DE CADA SUBTEMA ----------
  conteudos.forEach((item, idx) => {
    garantirEspaco(24);

    // Barra de título do subtema
    doc.setFillColor(2, 132, 199);
    doc.rect(margemEsq, y - 4, 2.2, 11, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    const subTitulo = doc.splitTextToSize(`${idx + 1}. ${item.subtema}`, larguraUtil - 6);
    doc.text(subTitulo, margemEsq + 5, y + 1);
    y += subTitulo.length * 5.6 + 1;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${item.tema}  •  ${item.trimestre}  •  Unidade ${item.numero_unidade_tematica}: ${item.unidade_titulo}`,
      margemEsq + 5,
      y
    );
    y += 7;

    // 1) Objectivos
    if (item.objectivos) {
      escreverCaixa('Objectivos de Aprendizagem', item.objectivos, [240, 249, 255], [186, 230, 253], [3, 105, 161]);
    }

    // 2) Conteúdos desenvolvidos
    garantirEspaco(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.2);
    doc.setTextColor(2, 132, 199);
    doc.text('Conteúdos Didácticos', margemEsq, y);
    y += 5.5;
    escreverParagrafos(item.conteudos, 9.8, [15, 23, 42]);
    y += 2;

    // 3) Resumo
    if (item.resumo) {
      escreverCaixa('Resumo Essencial', item.resumo, [248, 250, 252], [203, 213, 225], [15, 23, 42]);
    }

    // 4) Sugestões metodológicas
    if (item.sugestoes) {
      escreverCaixa('Sugestões Metodológicas e Práticas', item.sugestoes, [255, 251, 235], [253, 230, 138], [180, 83, 9]);
    }

    y += 4;
  });

  // ---------- RODAPÉ EM TODAS AS PÁGINAS ----------
  const totalPaginas = doc.getNumberOfPages();
  for (let p = 1; p <= totalPaginas; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margemEsq, alturaPagina - 13, larguraPagina - margemDir, alturaPagina - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('TIC-APRENDE · Manual Digital de TIC (ticaprende.web.app)', margemEsq, alturaPagina - 8.5);
    doc.text(`Página ${p} de ${totalPaginas}`, larguraPagina - margemDir, alturaPagina - 8.5, { align: 'right' });
  }

  const slugTema = (conteudos[0].tema || 'apontamento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 36);

  doc.save(`TIC-APRENDE-${classe}a-Classe-${slugTema || 'apontamento'}.pdf`);
}
