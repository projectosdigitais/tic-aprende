/**
 * =====================================================================
 * TIC-APRENDE — Google Apps Script Bidireccional (Planilha ↔ Worker ↔ D1)
 * =====================================================================
 * 1) Planilha → D1: envia cada aba (7ª..12ª Classe) ou sincroniza
 *    automaticamente quando houver edição confirmada.
 * 2) D1 → Planilha (Backup): endpoint Web App `doPost(e)` que recebe
 *    alterações feitas no Painel Administrativo do site e actualiza a
 *    respectiva aba na Google Sheet como cópia de segurança!
 */

const WORKER_URL_PADRAO = 'https://tic-aprende-conteudos.projectosdigitais.workers.dev';

const CABECALHOS_ESPERADOS = [
  'classe',
  'disciplina',
  'trimestre',
  'numero_unidade_tematica',
  'unidade_titulo',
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
    .createMenu('Enviar por Classe (Planilha → D1)')
    .addItem('Enviar 7ª Classe para D1 (classe_7)', 'enviarClasse7')
    .addItem('Enviar 8ª Classe para D1 (classe_8)', 'enviarClasse8')
    .addItem('Enviar 9ª Classe para D1 (classe_9)', 'enviarClasse9')
    .addSeparator()
    .addItem('Enviar 10ª Classe para D1 (classe_10)', 'enviarClasse10')
    .addItem('Enviar 11ª Classe para D1 (classe_11)', 'enviarClasse11')
    .addItem('Enviar 12ª Classe para D1 (classe_12)', 'enviarClasse12');

  ui.createMenu('TIC-APRENDE')
    .addItem('Validar aba actual', 'validarAbaActual')
    .addItem('Enviar aba actual para D1', 'enviarAbaActual')
    .addSubMenu(submenuClasses)
    .addSeparator()
    .addItem('Activar sincronização automática ao editar', 'activarSincronizacaoAutomatica')
    .addItem('Desactivar sincronização automática', 'desactivarSincronizacaoAutomatica')
    .addSeparator()
    .addItem('Testar ligação com Worker / D1', 'testarLigacaoWorker')
    .addItem('Configurar URL e Chave Secreta', 'configurarCredenciais')
    .addItem('Criar/Formatar as 6 abas (7ª–12ª)', 'criarEstruturaSeisAbas')
    .addToUi();
}

function enviarClasse7() { enviarClasseParaD1(7); }
function enviarClasse8() { enviarClasseParaD1(8); }
function enviarClasse9() { enviarClasseParaD1(9); }
function enviarClasse10() { enviarClasseParaD1(10); }
function enviarClasse11() { enviarClasseParaD1(11); }
function enviarClasse12() { enviarClasseParaD1(12); }

/**
 * WEB APP BIDIRECCIONAL (publique em: Implementar → Nova implementação → App da Web → Acesso: Qualquer pessoa)
 * Depois grave a URL do Web App na variável secreta SHEETS_WEBHOOK_URL do Worker `tic-aprende-conteudos`.
 */
function doPost(e) {
  try {
    const corpo = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const props = PropertiesService.getScriptProperties();
    const chaveEsperada = props.getProperty('SYNC_SECRET') || '';
    if (!chaveEsperada || corpo.chave !== chaveEsperada) {
      return respostaJson_({ ok: false, erro: 'Chave de sincronização inválida.' });
    }

    const classe = Number(corpo.classe);
    if (!NOMES_ABAS[classe]) {
      return respostaJson_({ ok: false, erro: 'Classe inválida (7 a 12).' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const nomeAba = NOMES_ABAS[classe];

    // 1) D1 → Planilha (Backup automático de alterações do Painel Admin)
    if (corpo.acao === 'backup_d1_para_planilha') {
      const linhas = Array.isArray(corpo.linhas) ? corpo.linhas : [];
      var aba = ss.getSheetByName(nomeAba);
      if (!aba) aba = ss.insertSheet(nomeAba);

      aba.clearContents();
      const matriz = [CABECALHOS_ESPERADOS];
      linhas.forEach(function (l) {
        matriz.push([
          classe + 'ª Classe',
          l.disciplina || 'TIC',
          l.trimestre || '',
          Number(l.numero_unidade_tematica || 1),
          l.unidade_titulo || '',
          l.tema || '',
          l.subtema || '',
          l.conteudos || '',
          l.resumo || '',
          l.objectivos || '',
          l.perguntas || '',
          l.opcoes || '',
          l.respostas || '',
          l.explicacao || '',
          l.sugestoes || '',
        ]);
      });

      aba.getRange(1, 1, matriz.length, CABECALHOS_ESPERADOS.length).setValues(matriz);
      aba.getRange(1, 1, 1, CABECALHOS_ESPERADOS.length).setFontWeight('bold').setBackground('#0284C7').setFontColor('#FFFFFF');
      aba.setFrozenRows(1);
      return respostaJson_({ ok: true, acao: 'backup_d1_para_planilha', classe: classe, totalLinhas: linhas.length });
    }

    // 2) Planilha → D1 (pedido feito pelo botão "Importar da Planilha" no Painel Admin)
    if (corpo.acao === 'ler_planilha_para_d1') {
      const abaLeitura = ss.getSheetByName(nomeAba);
      if (!abaLeitura) return respostaJson_({ ok: false, erro: 'Aba "' + nomeAba + '" não encontrada.' });
      const res = lerEValidarAba_(abaLeitura, classe);
      if (res.erros.length > 0) {
        return respostaJson_({ ok: false, erro: res.erros.slice(0, 5).join(' | ') });
      }
      return respostaJson_({ ok: true, classe: classe, totalPerguntas: res.totalPerguntas, linhas: res.linhas });
    }

    return respostaJson_({ ok: false, erro: 'Acção desconhecida.' });
  } catch (err) {
    return respostaJson_({ ok: false, erro: err.message });
  }
}

function respostaJson_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Sincronização automática (trigger instalável) quando alguém edita uma aba 7ª–12ª na planilha */
function activarSincronizacaoAutomatica() {
  desactivarSincronizacaoAutomatica(true);
  ScriptApp.newTrigger('aoEditarSincronizarD1_')
    .forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet())
    .onEdit()
    .create();
  SpreadsheetApp.getUi().alert(
    'Sincronização automática activada!\nSempre que editar uma aba válida (7ª–12ª Classe), os dados serão enviados automaticamente para o D1.'
  );
}

function desactivarSincronizacaoAutomatica(silencioso) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'aoEditarSincronizarD1_') ScriptApp.deleteTrigger(t);
  });
  if (!silencioso) SpreadsheetApp.getUi().alert('Sincronização automática desactivada.');
}

function aoEditarSincronizarD1_(e) {
  try {
    const aba = e && e.source ? e.source.getActiveSheet() : SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const match = /^(\d{1,2})/.exec(aba.getName().trim());
    if (!match) return;
    const classe = Number(match[1]);
    if (classe < 7 || classe > 12) return;

    const resultado = lerEValidarAba_(aba, classe);
    if (resultado.erros.length > 0 || resultado.linhas.length === 0) return;

    const cfg = obterConfig_();
    UrlFetchApp.fetch(cfg.url + '/v1/admin/sincronizar-classe', {
      method: 'post',
      contentType: 'application/json',
      headers: { 'X-Sync-Key': cfg.chave, Accept: 'application/json' },
      payload: JSON.stringify({ classe: classe, linhas: resultado.linhas }),
      muteHttpExceptions: true,
    });
  } catch (err) {
    Logger.log('Auto-sync erro: ' + err.message);
  }
}

function enviarAbaActual() {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const match = /^(\d{1,2})/.exec(aba.getName().trim());
  if (!match) {
    SpreadsheetApp.getUi().alert('A aba activa "' + aba.getName() + '" não corresponde a uma classe (7ª a 12ª Classe).');
    return;
  }
  const classe = Number(match[1]);
  if (classe < 7 || classe > 12) {
    SpreadsheetApp.getUi().alert('Classe inválida: ' + classe + '.');
    return;
  }
  enviarClasseParaD1(classe, aba);
}

function configurarCredenciais() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  const urlActual = props.getProperty('WORKER_URL') || WORKER_URL_PADRAO;

  const rUrl = ui.prompt(
    'URL do Worker de Conteúdos',
    'Confirme a URL (padrão: ' + WORKER_URL_PADRAO + '):',
    ui.ButtonSet.OK_CANCEL
  );
  if (rUrl.getSelectedButton() !== ui.Button.OK) return;
  const novaUrl = (rUrl.getResponseText().trim() || urlActual).replace(/\/+$/, '');

  const rChave = ui.prompt(
    'Chave Secreta de Sincronização (SYNC_SECRET)',
    'Cole a chave SYNC_SECRET (guardada de forma privada nas Script Properties):',
    ui.ButtonSet.OK_CANCEL
  );
  if (rChave.getSelectedButton() !== ui.Button.OK) return;
  const novaChave = rChave.getResponseText().trim();
  if (novaChave.length < 24) {
    ui.alert('Chave demasiado curta (mínimo 24 caracteres).');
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
        return c.nome + ': ' + c.unidades + ' unid. | ' + c.temas + ' temas | ' + c.subtemas + ' subtemas | ' + (c.perguntas || 0) + ' perguntas';
      })
      .join('\n');
    ui.alert('Ligação com o Worker de Conteúdos e D1 OK!\n\nEstado actual no D1:\n' + resumo);
  } catch (e) {
    ui.alert('Falha ao ligar ao Worker:\n' + e.message);
  }
}

function validarAbaActual() {
  const ui = SpreadsheetApp.getUi();
  const aba = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const resultado = lerEValidarAba_(aba);
  if (resultado.erros.length > 0) {
    ui.alert(
      'Foram encontrados ' + resultado.erros.length + ' problema(s) em "' + aba.getName() + '":\n\n' +
        resultado.erros.slice(0, 15).join('\n')
    );
    return;
  }
  ui.alert(
    'Aba "' + aba.getName() + '" validada com sucesso!\n\n' +
      '• ' + resultado.linhas.length + ' subtemas prontos\n' +
      '• ' + resultado.totalPerguntas + ' perguntas verificadas\n\n' +
      'Já pode enviar para a tabela no D1 pelo menu TIC-APRENDE.'
  );
}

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
    ui.alert('Corrija os erros antes de enviar a ' + classe + 'ª Classe:\n\n' + resultado.erros.slice(0, 12).join('\n'));
    return;
  }
  if (resultado.linhas.length === 0) {
    ui.alert('A aba "' + aba.getName() + '" não tem linhas preenchidas.');
    return;
  }

  const confirmacao = ui.alert(
    'Confirmar envio para classe_' + classe + ' no D1',
    'Vai publicar no TIC-APRENDE:\n\n' +
      '• Tabela D1: classe_' + classe + '\n' +
      '• Subtemas: ' + resultado.linhas.length + '\n' +
      '• Perguntas: ' + resultado.totalPerguntas + '\n\n' +
      'Apenas a tabela classe_' + classe + ' será actualizada. Continuar?',
    ui.ButtonSet.YES_NO
  );
  if (confirmacao !== ui.Button.YES) return;

  try {
    const cfg = obterConfig_();
    const resp = UrlFetchApp.fetch(cfg.url + '/v1/admin/sincronizar-classe', {
      method: 'post',
      contentType: 'application/json',
      headers: { 'X-Sync-Key': cfg.chave, Accept: 'application/json' },
      payload: JSON.stringify({ classe: classe, linhas: resultado.linhas }),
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
      classe + 'ª Classe publicada com sucesso em ' + dados.tabela + '!\n\n' +
        '• Unidades temáticas: ' + dados.unidades + '\n' +
        '• Temas: ' + dados.temas + '\n' +
        '• Subtemas: ' + dados.subtemas + '\n' +
        '• Perguntas: ' + (dados.perguntas || resultado.totalPerguntas) + '\n\n' +
        'Os dados já estão ao vivo em https://ticaprende.web.app!'
    );
  } catch (e) {
    ui.alert('Erro ao comunicar com o Worker:\n' + e.message);
  }
}

function normalizarChave_(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function parseMapaNumerado_(texto) {
  const mapa = {};
  var numeroActual = null;
  String(texto || '').split(/\r?\n/).forEach(function (bruta) {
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

function validarPerguntasCelulas_(perguntasTxt, opcoesTxt, respostasTxt, explicacaoTxt) {
  const erros = [];
  if (!perguntasTxt) return { count: 0, erros: ['perguntas vazio'] };
  const mapP = parseMapaNumerado_(perguntasTxt);
  const mapO = parseMapaNumerado_(opcoesTxt);
  const mapR = parseMapaNumerado_(respostasTxt);
  const mapE = parseMapaNumerado_(explicacaoTxt);
  const nums = Object.keys(mapP).map(Number).sort(function (a, b) { return a - b; });
  if (nums.length < 3) return { count: nums.length, erros: ['mínimo de 3 perguntas numeradas (1. ..., 2. ..., 3. ...)'] };

  nums.forEach(function (n) {
    if (!mapO[n]) { erros.push('P' + n + ': sem opções'); return; }
    if (!mapR[n]) { erros.push('P' + n + ': sem resposta'); return; }
    if (!mapE[n]) { erros.push('P' + n + ': sem explicação'); return; }
    const partes = mapO[n].split(/\s*\|\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
    const ehVF = partes.length === 2 && /verdadeiro/i.test(partes[0]) && /falso/i.test(partes[1]);
    if (ehVF) {
      if (!/^(v|f)/i.test(mapR[n].trim())) erros.push('P' + n + ' (V/F): resposta inválida');
    } else {
      if (partes.length !== 4) erros.push('P' + n + ': múltipla escolha deve ter 4 opções separadas por " | "');
      if (!/[A-Da-d]/.test(mapR[n])) erros.push('P' + n + ': resposta deve ser A, B, C ou D');
    }
  });
  return { count: nums.length, erros: erros };
}

function lerEValidarAba_(aba, classeEsperada) {
  const valores = aba.getDataRange().getValues();
  const erros = [];
  const linhas = [];
  var totalPerguntas = 0;

  if (valores.length < 2) return { linhas: [], totalPerguntas: 0, erros: ['A aba não tem dados abaixo do cabeçalho.'] };

  const cabecalho = valores[0].map(normalizarChave_);
  const idx = {};
  CABECALHOS_ESPERADOS.forEach(function (col) {
    const pos = cabecalho.indexOf(col);
    if (pos === -1) erros.push('Cabeçalho obrigatório em falta: "' + col + '"');
    else idx[col] = pos;
  });
  if (erros.length > 0) return { linhas: [], totalPerguntas: 0, erros: erros };

  aba.getRange(2, 1, valores.length - 1, CABECALHOS_ESPERADOS.length).setBackground(null);

  for (var r = 1; r < valores.length; r++) {
    const row = valores[r];
    const numLinha = r + 1;
    if (row.every(function (v) { return String(v || '').trim() === ''; })) continue;

    const get = function (col) { return String(row[idx[col]] || '').trim(); };
    const errosLinha = [];

    const classeValor = parseInt(get('classe').replace(/\D/g, ''), 10);
    const disciplina = get('disciplina') || 'TIC';
    const trimestre = get('trimestre');
    const numUnidade = parseInt(get('numero_unidade_tematica').replace(/\D/g, ''), 10);
    const unidadeTitulo = idx.unidade_titulo !== undefined ? get('unidade_titulo') : '';
    const tema = get('tema');
    const subtema = get('subtema');
    const conteudos = get('conteudos');
    const resumo = get('resumo');
    const objectivos = get('objectivos');
    const perguntas = get('perguntas');
    const opcoes = get('opcoes');
    const respostas = get('respostas');
    const explicacao = get('explicacao');
    const sugestoes = get('sugestoes');

    if (!classeValor || classeValor < 7 || classeValor > 12) errosLinha.push('classe inválida');
    if (classeEsperada && classeValor !== classeEsperada) errosLinha.push('classe difere da aba');
    if (!trimestre) errosLinha.push('trimestre vazio');
    if (!numUnidade || numUnidade < 1) errosLinha.push('numero_unidade_tematica inválido');
    if (!tema) errosLinha.push('tema vazio');
    if (!subtema) errosLinha.push('subtema vazio');
    if (conteudos.length < 20) errosLinha.push('conteudos muito curto');
    if (resumo.length < 10) errosLinha.push('resumo vazio');
    if (!objectivos) {
      errosLinha.push('objectivos vazio');
    } else {
      objectivos.split(/\r?\n/).map(function (s) { return s.replace(/^[-•*]\s*/, '').trim(); }).filter(Boolean).forEach(function (obj) {
        const p1 = (obj.split(/\s+/)[0] || '').toLowerCase().replace(/[^a-zà-ú-]/g, '');
        if (!/(ar|er|ir|or)(-se)?$/.test(p1)) errosLinha.push('objectivo não inicia por infinitivo: "' + p1 + '"');
      });
    }

    const vPerg = validarPerguntasCelulas_(perguntas, opcoes, respostas, explicacao);
    if (vPerg.erros.length > 0) errosLinha.push.apply(errosLinha, vPerg.erros);

    if (errosLinha.length > 0) {
      aba.getRange(numLinha, 1, 1, CABECALHOS_ESPERADOS.length).setBackground('#FADBD8');
      erros.push('Linha ' + numLinha + ' (' + (subtema || tema || 'sem título') + '): ' + errosLinha.join('; '));
    } else {
      totalPerguntas += vPerg.count;
      linhas.push({
        disciplina: disciplina,
        trimestre: trimestre,
        numero_unidade_tematica: numUnidade,
        unidade_titulo: unidadeTitulo,
        tema: tema,
        subtema: subtema,
        conteudos: conteudos,
        resumo: resumo,
        objectivos: objectivos,
        perguntas: perguntas,
        opcoes: opcoes,
        respostas: respostas,
        explicacao: explicacao,
        sugestoes: sugestoes,
      });
    }
  }
  return { linhas: linhas, totalPerguntas: totalPerguntas, erros: erros };
}

function criarEstruturaSeisAbas() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  [7, 8, 9, 10, 11, 12].forEach(function (c) {
    const nome = NOMES_ABAS[c];
    var aba = ss.getSheetByName(nome);
    if (!aba) aba = ss.insertSheet(nome);
    if (aba.getLastRow() === 0) aba.appendRow(CABECALHOS_ESPERADOS);
    aba.getRange(1, 1, 1, CABECALHOS_ESPERADOS.length).setFontWeight('bold').setBackground('#0284C7').setFontColor('#FFFFFF');
    aba.setFrozenRows(1);
  });
  SpreadsheetApp.getUi().alert('Estrutura das 6 abas (7ª a 12ª Classe) pronta!');
}
