/**
 * =====================================================================
 * TIC-APRENDE — Google Apps Script (Planilha Google Sheets → Worker → D1)
 * =====================================================================
 * Como usar:
 * 1. Abra a planilha no Google Sheets.
 * 2. Vá a Extensões → Apps Script, cole este ficheiro em Code.gs e guarde.
 * 3. Recarregue a planilha: aparecerá o menu "TIC-APRENDE" no topo.
 * 4. Clique em TIC-APRENDE → Configurar URL e Chave Secreta (uma única vez).
 * 5. Use "Validar aba actual" e depois envie por classe para o D1!
 */

const WORKER_URL_PADRAO = 'https://tic-aprende-api.projectosdigitais.workers.dev';

const CABECALHOS_ESPERADOS = [
  'classe',
  'disciplina',
  'trimestre',
  'numero_unidade_tematica',
  'tema',
  'subtema',
  'conteudos',
  'resumo',
  'objectivos',
  'perguntas',
  'opcoes',
  'respostas',
  'explicacao',
  'sugestoes',
];

const NOMES_ABAS = {
  7: '7ª Classe',
  8: '8ª Classe',
  9: '9ª Classe',
  10: '10ª Classe',
  11: '11ª Classe',
  12: '12ª Classe',
};

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  const submenuClasses = ui
    .createMenu('Enviar por Classe')
    .addItem('Enviar 7ª Classe para D1', 'enviarClasse7')
    .addItem('Enviar 8ª Classe para D1', 'enviarClasse8')
    .addItem('Enviar 9ª Classe para D1', 'enviarClasse9')
    .addSeparator()
    .addItem('Enviar 10ª Classe para D1', 'enviarClasse10')
    .addItem('Enviar 11ª Classe para D1', 'enviarClasse11')
    .addItem('Enviar 12ª Classe para D1', 'enviarClasse12');

  ui.createMenu('TIC-APRENDE')
    .addItem('Validar aba actual', 'validarAbaActual')
    .addItem('Enviar aba actual para D1', 'enviarAbaActual')
    .addSubMenu(submenuClasses)
    .addSeparator()
    .addItem('Testar ligação com Worker / D1', 'testarLigacaoWorker')
    .addItem('Configurar URL e Chave Secreta', 'configurarCredenciais')
    .addItem('Criar/Formatar as 6 abas (7ª–12ª)', 'criarEstruturaSeisAbas')
    .addToUi();
}

/* ---------- Funções de envio por classe ---------- */
function enviarClasse7() { enviarClasseParaD1(7); }
function enviarClasse8() { enviarClasseParaD1(8); }
function enviarClasse9() { enviarClasseParaD1(9); }
function enviarClasse10() { enviarClasseParaD1(10); }
function enviarClasse11() { enviarClasseParaD1(11); }
function enviarClasse12() { enviarClasseParaD1(12); }

function enviarAbaActual() {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const match = /^(\d{1,2})/.exec(aba.getName().trim());
  if (!match) {
    SpreadsheetApp.getUi().alert('A aba activa "' + aba.getName() + '" não corresponde a uma classe (7ª a 12ª Classe).');
    return;
  }
  const classe = Number(match[1]);
  if (classe < 7 || classe > 12) {
    SpreadsheetApp.getUi().alert('Classe inválida: ' + classe + '. Use abas de 7ª Classe a 12ª Classe.');
    return;
  }
  enviarClasseParaD1(classe, aba);
}

/* ---------- Configuração segura em Script Properties ---------- */
function configurarCredenciais() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();

  const urlActual = props.getProperty('WORKER_URL') || WORKER_URL_PADRAO;
  const rUrl = ui.prompt(
    'URL do Cloudflare Worker',
    'Confirme ou altere a URL do Worker (actual: ' + urlActual + '):',
    ui.ButtonSet.OK_CANCEL
  );
  if (rUrl.getSelectedButton() !== ui.Button.OK) return;
  const novaUrl = (rUrl.getResponseText().trim() || urlActual).replace(/\/+$/, '');

  const rChave = ui.prompt(
    'Chave Secreta de Sincronização (SYNC_SECRET)',
    'Cole a chave secreta SYNC_SECRET configurada no Cloudflare Worker (guardada de forma privada nas Script Properties):',
    ui.ButtonSet.OK_CANCEL
  );
  if (rChave.getSelectedButton() !== ui.Button.OK) return;
  const novaChave = rChave.getResponseText().trim();
  if (novaChave.length < 24) {
    ui.alert('Chave demasiado curta. A chave SYNC_SECRET deve ter pelo menos 24 caracteres.');
    return;
  }

  props.setProperties({ WORKER_URL: novaUrl, SYNC_SECRET: novaChave });
  ui.alert('Configuração guardada com sucesso!\nUse "TIC-APRENDE → Testar ligação com Worker / D1" para confirmar.');
}

function obterConfig_() {
  const props = PropertiesService.getScriptProperties();
  const url = (props.getProperty('WORKER_URL') || WORKER_URL_PADRAO).replace(/\/+$/, '');
  const chave = props.getProperty('SYNC_SECRET') || '';
  if (!chave) {
    throw new Error('Chave secreta não configurada. Vá ao menu TIC-APRENDE → Configurar URL e Chave Secreta.');
  }
  return { url: url, chave: chave };
}

/* ---------- Testar ligação com o Worker ---------- */
function testarLigacaoWorker() {
  const ui = SpreadsheetApp.getUi();
  try {
    const cfg = obterConfig_();
    const resp = UrlFetchApp.fetch(cfg.url + '/v1/admin/estado', {
      method: 'get',
      headers: { 'X-Sync-Key': cfg.chave, Accept: 'application/json' },
      muteHttpExceptions: true,
    });
    const code = resp.getResponseCode();
    const dados = JSON.parse(resp.getContentText() || '{}');
    if (code !== 200) {
      ui.alert('Erro na ligação (HTTP ' + code + '):\n' + (dados.erro || resp.getContentText()));
      return;
    }
    const resumo = (dados.classes || [])
      .map(function (c) {
        return c.nome + ': ' + c.unidades + ' unid. | ' + c.licoes + ' lições | ' + c.exercicios + ' exerc. (' + c.perguntas + ' perg.)';
      })
      .join('\n');
    ui.alert('Ligação com o Worker e D1 OK!\n\nEstado actual no D1:\n' + resumo);
  } catch (e) {
    ui.alert('Falha ao ligar ao Worker:\n' + e.message);
  }
}

/* ---------- Validação da aba ---------- */
function validarAbaActual() {
  const ui = SpreadsheetApp.getUi();
  const aba = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const resultado = lerEValidarAba_(aba);

  if (resultado.erros.length > 0) {
    ui.alert(
      'Foram encontrados ' + resultado.erros.length + ' problema(s) em "' + aba.getName() + '":\n\n' +
        resultado.erros.slice(0, 15).join('\n') +
        (resultado.erros.length > 15 ? '\n... (+' + (resultado.erros.length - 15) + ' outros)' : '')
    );
    return;
  }

  const totalPerguntas = resultado.linhas.reduce(function (acc, l) {
    return acc + l.perguntas.length;
  }, 0);
  ui.alert(
    'Aba "' + aba.getName() + '" validada com sucesso!\n\n' +
      '• ' + resultado.linhas.length + ' subtemas prontos\n' +
      '• ' + totalPerguntas + ' perguntas verificadas (opções, respostas e explicações alinhadas)\n\n' +
      'Já pode enviar para o D1 pelo menu TIC-APRENDE.'
  );
}

/* ---------- Envio para o Cloudflare Worker → D1 ---------- */
function enviarClasseParaD1(classe, abaOpcional) {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const nomeAba = NOMES_ABAS[classe];
  const aba = abaOpcional || ss.getSheetByName(nomeAba);

  if (!aba) {
    ui.alert('Aba "' + nomeAba + '" não encontrada nesta planilha.');
    return;
  }

  const resultado = lerEValidarAba_(aba, classe);
  if (resultado.erros.length > 0) {
    ui.alert(
      'Corrija os erros antes de enviar a ' + classe + 'ª Classe:\n\n' +
        resultado.erros.slice(0, 12).join('\n')
    );
    return;
  }

  if (resultado.linhas.length === 0) {
    ui.alert('A aba "' + aba.getName() + '" ainda não tem linhas de conteúdo preenchidas.');
    return;
  }

  const totalPerguntas = resultado.linhas.reduce(function (acc, l) {
    return acc + l.perguntas.length;
  }, 0);

  const confirmacao = ui.alert(
    'Confirmar envio para o D1 (' + classe + 'ª Classe)',
    'Vai publicar no TIC-APRENDE:\n\n' +
      '• Classe: ' + classe + 'ª Classe\n' +
      '• Subtemas / Lições: ' + resultado.linhas.length + '\n' +
      '• Perguntas de exercício: ' + totalPerguntas + '\n\n' +
      'Os conteúdos anteriores da ' + classe + 'ª Classe no D1 serão substituídos (as outras classes não serão afectadas).\nDeseja continuar?',
    ui.ButtonSet.YES_NO
  );
  if (confirmacao !== ui.Button.YES) return;

  try {
    const cfg = obterConfig_();
    const payload = { classe: classe, linhas: resultado.linhas };
    const resp = UrlFetchApp.fetch(cfg.url + '/v1/admin/sincronizar-classe', {
      method: 'post',
      contentType: 'application/json',
      headers: { 'X-Sync-Key': cfg.chave, Accept: 'application/json' },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    });
    const code = resp.getResponseCode();
    const dados = JSON.parse(resp.getContentText() || '{}');

    if (code !== 200) {
      const detalhes = dados.detalhes ? '\n\nDetalhes:\n' + dados.detalhes.join('\n') : '';
      ui.alert('Erro ao enviar (HTTP ' + code + '):\n' + (dados.erro || resp.getContentText()) + detalhes);
      return;
    }

    ui.alert(
      classe + 'ª Classe publicada com sucesso no D1!\n\n' +
        '• Unidades temáticas: ' + dados.unidades + '\n' +
        '• Lições (subtemas): ' + dados.licoes + '\n' +
        '• Exercícios (por tema): ' + dados.exercicios + '\n' +
        '• Perguntas gravadas: ' + dados.perguntas + '\n\n' +
        'Os conteúdos já estão visíveis em https://ticaprende.web.app!'
    );
  } catch (e) {
    ui.alert('Erro ao comunicar com o Worker:\n' + e.message);
  }
}

/* ---------- Leitura, normalização e validação rigorosa ---------- */
function normalizarChave_(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function lerEValidarAba_(aba, classeEsperada) {
  const valores = aba.getDataRange().getValues();
  const erros = [];
  const linhas = [];

  if (valores.length < 2) {
    return { linhas: [], erros: ['A aba não tem dados abaixo do cabeçalho.'] };
  }

  // Mapear colunas pelo nome do cabeçalho
  const cabecalho = valores[0].map(normalizarChave_);
  const idx = {};
  CABECALHOS_ESPERADOS.forEach(function (col) {
    const pos = cabecalho.indexOf(col);
    if (pos === -1) erros.push('Cabeçalho obrigatório em falta: "' + col + '"');
    else idx[col] = pos;
  });
  if (erros.length > 0) return { linhas: [], erros: erros };

  // Limpar cores de erro anteriores
  if (valores.length > 1) {
    aba.getRange(2, 1, valores.length - 1, CABECALHOS_ESPERADOS.length).setBackground(null);
  }

  for (var r = 1; r < valores.length; r++) {
    const row = valores[r];
    const numLinha = r + 1;
    const vazia = row.every(function (v) {
      return String(v || '').trim() === '';
    });
    if (vazia) continue;

    const get = function (col) {
      return String(row[idx[col]] || '').trim();
    };

    const errosLinha = [];
    const classeValor = parseInt(get('classe').replace(/\D/g, ''), 10);
    const disciplina = get('disciplina') || 'TIC';
    const trimestre = get('trimestre');
    const numUnidade = parseInt(get('numero_unidade_tematica').replace(/\D/g, ''), 10);
    const tema = get('tema');
    const subtema = get('subtema');
    const conteudos = get('conteudos');
    const resumo = get('resumo');
    const objectivos = get('objectivos');
    const perguntasTxt = get('perguntas');
    const opcoesTxt = get('opcoes');
    const respostasTxt = get('respostas');
    const explicacaoTxt = get('explicacao');
    const sugestoes = get('sugestoes');

    if (!classeValor || classeValor < 7 || classeValor > 12) errosLinha.push('classe inválida');
    if (classeEsperada && classeValor !== classeEsperada) errosLinha.push('classe (' + classeValor + ') difere da aba (' + classeEsperada + 'ª)');
    if (!trimestre) errosLinha.push('trimestre vazio');
    if (!numUnidade || numUnidade < 1) errosLinha.push('numero_unidade_tematica inválido');
    if (!tema) errosLinha.push('tema vazio');
    if (!subtema) errosLinha.push('subtema vazio');
    if (conteudos.length < 20) errosLinha.push('conteudos demasiado curto');
    if (resumo.length < 10) errosLinha.push('resumo vazio/curto');
    if (!objectivos) {
      errosLinha.push('objectivos vazio');
    } else {
      // Verificar que os objectivos começam por verbo no infinitivo (-ar, -er, -ir, -or)
      const linhasObj = objectivos.split(/\r?\n/).map(function (s) { return s.replace(/^[-•*]\s*/, '').trim(); }).filter(Boolean);
      linhasObj.forEach(function (obj) {
        const primeiraPalavra = (obj.split(/\s+/)[0] || '').toLowerCase().replace(/[^a-zà-ú-]/g, '');
        if (!/(ar|er|ir|or)(-se)?$/.test(primeiraPalavra)) {
          errosLinha.push('objectivo não inicia por verbo no infinitivo: "' + primeiraPalavra + '"');
        }
      });
    }

    const parsedPerguntas = parsePerguntas_(perguntasTxt, opcoesTxt, respostasTxt, explicacaoTxt);
    if (parsedPerguntas.erros.length > 0) {
      errosLinha.push.apply(errosLinha, parsedPerguntas.erros);
    }

    if (errosLinha.length > 0) {
      aba.getRange(numLinha, 1, 1, CABECALHOS_ESPERADOS.length).setBackground('#FADBD8');
      erros.push('Linha ' + numLinha + ' (' + (subtema || tema || 'sem título') + '): ' + errosLinha.join('; '));
    } else {
      linhas.push({
        disciplina: disciplina,
        trimestre: trimestre,
        numero_unidade_tematica: numUnidade,
        tema: tema,
        subtema: subtema,
        conteudos: conteudos,
        resumo: resumo,
        objectivos: objectivos,
        sugestoes: sugestoes,
        perguntas: parsedPerguntas.itens,
      });
    }
  }

  return { linhas: linhas, erros: erros };
}

/**
 * Converte blocos numerados ("1. ...", "2. ...", "3. ...") das 4 colunas
 * em objectos estruturados de perguntas, opções, resposta certa e explicação.
 */
function parseMapaNumerado_(texto) {
  const mapa = {};
  const linhas = String(texto || '').split(/\r?\n/);
  var numeroActual = null;

  linhas.forEach(function (bruta) {
    const l = bruta.trim();
    if (!l) return;
    const m = /^(\d+)\s*[.)\-:]\s*(.+)$/.exec(l);
    if (m) {
      numeroActual = Number(m[1]);
      mapa[numeroActual] = m[2].trim();
    } else if (numeroActual !== null) {
      mapa[numeroActual] += ' ' + l;
    }
  });
  return mapa;
}

function parsePerguntas_(perguntasTxt, opcoesTxt, respostasTxt, explicacaoTxt) {
  const erros = [];
  const itens = [];
  if (!perguntasTxt) return { itens: [], erros: ['perguntas vazio'] };

  const mapP = parseMapaNumerado_(perguntasTxt);
  const mapO = parseMapaNumerado_(opcoesTxt);
  const mapR = parseMapaNumerado_(respostasTxt);
  const mapE = parseMapaNumerado_(explicacaoTxt);

  const numeros = Object.keys(mapP)
    .map(Number)
    .sort(function (a, b) { return a - b; });

  if (numeros.length === 0) {
    return { itens: [], erros: ['perguntas devem ser numeradas (1. ..., 2. ..., 3. ...)'] };
  }

  numeros.forEach(function (n) {
    const enunciado = mapP[n];
    const opcBruto = mapO[n];
    const respBruta = mapR[n];
    const explicacao = mapE[n] || '';

    if (!opcBruto) { erros.push('P' + n + ': sem opções correspondentes'); return; }
    if (!respBruta) { erros.push('P' + n + ': sem resposta correspondente'); return; }
    if (!explicacao) { erros.push('P' + n + ': sem explicação correspondente'); return; }

    const partes = opcBruto.split(/\s*\|\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
    const ehVF = partes.length === 2 && /verdadeiro/i.test(partes[0]) && /falso/i.test(partes[1]);

    if (ehVF) {
      const respNorm = respBruta.trim().toLowerCase();
      const certaV = respNorm.indexOf('v') === 0;
      const certaF = respNorm.indexOf('f') === 0;
      if (!certaV && !certaF) {
        erros.push('P' + n + ' (V/F): resposta deve ser "Verdadeiro" ou "Falso" (recebido: "' + respBruta + '")');
        return;
      }
      itens.push({
        enunciado: enunciado,
        tipo: 'vf',
        explicacao: explicacao,
        opcoes: [
          { texto: 'Verdadeiro', correta: certaV },
          { texto: 'Falso', correta: certaF },
        ],
      });
      return;
    }

    if (partes.length !== 4) {
      erros.push('P' + n + ': múltipla escolha deve ter 4 opções separadas por " | " (encontradas ' + partes.length + ')');
      return;
    }

    const letraResp = (respBruta.match(/[A-Da-d]/) || [''])[0].toUpperCase();
    const indiceCerto = 'ABCD'.indexOf(letraResp);
    if (indiceCerto === -1) {
      erros.push('P' + n + ': resposta deve indicar A, B, C ou D (recebido: "' + respBruta + '")');
      return;
    }

    const opcoes = partes.map(function (p, i) {
      const textoLimpo = p.replace(/^[A-Da-d]\s*[).:-]\s*/, '').trim();
      return { texto: textoLimpo, correta: i === indiceCerto };
    });

    itens.push({
      enunciado: enunciado,
      tipo: 'multipla',
      explicacao: explicacao,
      opcoes: opcoes,
    });
  });

  return { itens: itens, erros: erros };
}

/* ---------- Utilitário para criar/formatar as 6 abas (7ª a 12ª) ---------- */
function criarEstruturaSeisAbas() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  [7, 8, 9, 10, 11, 12].forEach(function (c) {
    const nome = NOMES_ABAS[c];
    var aba = ss.getSheetByName(nome);
    if (!aba) aba = ss.insertSheet(nome);
    if (aba.getLastRow() === 0) {
      aba.appendRow(CABECALHOS_ESPERADOS);
    }
    const header = aba.getRange(1, 1, 1, CABECALHOS_ESPERADOS.length);
    header.setFontWeight('bold').setBackground('#1F4D3A').setFontColor('#F4EFE3');
    aba.setFrozenRows(1);
  });
  SpreadsheetApp.getUi().alert('Estrutura das 6 abas (7ª a 12ª Classe) pronta!');
}
