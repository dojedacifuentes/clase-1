/* =====================================================================
   Word (.docx) hecho en el navegador, sin bibliotecas externas.
   Un .docx es un .zip con archivos XML: aquí se arma el XML a partir
   del modelo de documento.js y se empaqueta sin comprimir (STORE),
   con su CRC-32, que Word, Google Docs y LibreOffice abren sin problema.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- ZIP sin compresión ---------- */
  var TABLA_CRC = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = TABLA_CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function fechaDos(d) {
    return {
      hora: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
      dia: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
    };
  }

  /* archivos: [{ nombre, datos: Uint8Array }] → Uint8Array del .zip */
  function zip(archivos, fecha) {
    var utf8 = new TextEncoder();
    var f = fechaDos(fecha || new Date());
    var locales = [], central = [], desplazamiento = 0;
    archivos.forEach(function (a) {
      var nombre = utf8.encode(a.nombre), datos = a.datos, crc = crc32(datos);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true);   // firma del encabezado local
      h.setUint16(4, 20, true);           // versión necesaria
      h.setUint16(6, 0, true);            // indicadores
      h.setUint16(8, 0, true);            // método 0 = guardado sin comprimir
      h.setUint16(10, f.hora, true);
      h.setUint16(12, f.dia, true);
      h.setUint32(14, crc, true);
      h.setUint32(18, datos.length, true);
      h.setUint32(22, datos.length, true);
      h.setUint16(26, nombre.length, true);
      h.setUint16(28, 0, true);
      locales.push(new Uint8Array(h.buffer), nombre, datos);

      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true);   // firma del directorio central
      c.setUint16(4, 20, true);           // hecho por
      c.setUint16(6, 20, true);           // versión necesaria
      c.setUint16(8, 0, true);
      c.setUint16(10, 0, true);
      c.setUint16(12, f.hora, true);
      c.setUint16(14, f.dia, true);
      c.setUint32(16, crc, true);
      c.setUint32(20, datos.length, true);
      c.setUint32(24, datos.length, true);
      c.setUint16(28, nombre.length, true);
      c.setUint16(30, 0, true);           // campo extra
      c.setUint16(32, 0, true);           // comentario
      c.setUint16(34, 0, true);           // disco
      c.setUint16(36, 0, true);           // atributos internos
      c.setUint32(38, 0, true);           // atributos externos
      c.setUint32(42, desplazamiento, true);
      central.push(new Uint8Array(c.buffer), nombre);
      desplazamiento += 30 + nombre.length + datos.length;
    });
    var tamCentral = central.reduce(function (s, b) { return s + b.length; }, 0);
    var fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true);
    fin.setUint16(4, 0, true);
    fin.setUint16(6, 0, true);
    fin.setUint16(8, archivos.length, true);
    fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, tamCentral, true);
    fin.setUint32(16, desplazamiento, true);
    fin.setUint16(20, 0, true);
    return unir(locales.concat(central, [new Uint8Array(fin.buffer)]));
  }

  function unir(partes) {
    var total = partes.reduce(function (s, b) { return s + b.length; }, 0);
    var out = new Uint8Array(total), p = 0;
    partes.forEach(function (b) { out.set(b, p); p += b.length; });
    return out;
  }

  /* ---------- XML de Word ---------- */
  var NS_W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  var NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  var DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  function esc(s) {
    return String(s)
      // fuera los caracteres que XML no admite (controles y sustitutos sueltos)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
      .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function rPr(r, marca) {
    var x = '';
    if (r.enlace && !marca) x += '<w:rStyle w:val="Hyperlink"/>';
    if (r.negrita) x += '<w:b/>';
    if (r.cursiva) x += '<w:i/>';
    if (r.color && !r.enlace) x += '<w:color w:val="' + r.color + '"/>';
    if (r.tam && r.tam !== 10) x += '<w:sz w:val="' + Math.round(r.tam * 2) + '"/>';
    return x ? '<w:rPr>' + x + '</w:rPr>' : '';
  }

  function textoRun(texto) {
    return texto.split('\t').map(function (t) {
      return t ? '<w:t xml:space="preserve">' + esc(t) + '</w:t>' : '';
    }).join('<w:tab/>');
  }

  function parrafoXml(p, ctx) {
    var pPr = '';
    if (p.junto) pPr += '<w:keepNext/>';
    if (p.antes != null || p.despues != null) {
      pPr += '<w:spacing' + (p.antes != null ? ' w:before="' + Math.round(p.antes * 20) + '"' : '') +
        (p.despues != null ? ' w:after="' + Math.round(p.despues * 20) + '"' : '') + '/>';
    }
    if (p.marca && (p.marca.negrita || (p.marca.tam && p.marca.tam !== 10))) {
      pPr += rPr({ negrita: p.marca.negrita, tam: p.marca.tam }, true);
    }
    var cuerpo = p.runs.map(function (r) {
      var x = '<w:r>' + rPr(r) + textoRun(r.texto) + '</w:r>';
      if (!r.enlace) return x;
      var id = 'rId' + (ctx.enlaces.length + 10);
      ctx.enlaces.push({ id: id, url: r.enlace });
      return '<w:hyperlink r:id="' + id + '" w:history="1">' + x + '</w:hyperlink>';
    }).join('');
    return '<w:p>' + (pPr ? '<w:pPr>' + pPr + '</w:pPr>' : '') + cuerpo + '</w:p>';
  }

  /* Diseño fijo: Word respeta los anchos de la plantilla aunque haya enlaces largos (los corta dentro de la celda)
     en vez de ensanchar una columna y aplastar las otras. */
  function tablaXml(t, ctx) {
    var total = t.columnas.reduce(function (s, w) { return s + w; }, 0);
    var x = '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="' + total + '" w:type="dxa"/>' +
      (t.centrada ? '<w:jc w:val="center"/>' : '') + '<w:tblLayout w:type="fixed"/><w:tblLook w:val="04A0"/></w:tblPr><w:tblGrid>' +
      t.columnas.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>';
    t.filas.forEach(function (f) {
      var trPr = (f.encabezado ? '<w:tblHeader/>' : '') +
        (f.alto ? '<w:trHeight w:val="' + f.alto + '" w:hRule="atLeast"/>' : '');
      x += '<w:tr>' + (trPr ? '<w:trPr>' + trPr + '</w:trPr>' : '');
      f.celdas.forEach(function (c, j) {
        x += '<w:tc><w:tcPr><w:tcW w:w="' + t.columnas[j] + '" w:type="dxa"/>' +
          (c.fondo ? '<w:shd w:val="clear" w:color="auto" w:fill="' + c.fondo + '"/>' : '') + '</w:tcPr>' +
          (c.parrafos.length ? c.parrafos.map(function (p) { return parrafoXml(p, ctx); }).join('') : '<w:p/>') +
          '</w:tc>';
      });
      x += '</w:tr>';
    });
    return x + '</w:tbl>';
  }

  function documentoXml(modelo, ctx) {
    var pg = modelo.pagina;
    return DECL + '<w:document xmlns:w="' + NS_W + '" xmlns:r="' + NS_R + '"><w:body>' +
      modelo.bloques.map(function (b) { return b.tipo === 'tabla' ? tablaXml(b, ctx) : parrafoXml(b, ctx); }).join('') +
      '<w:sectPr><w:pgSz w:w="' + pg.ancho + '" w:h="' + pg.alto + '"/>' +
      '<w:pgMar w:top="' + pg.arriba + '" w:right="' + pg.derecha + '" w:bottom="' + pg.abajo + '" w:left="' + pg.izquierda +
      '" w:header="720" w:footer="720" w:gutter="0"/><w:cols w:space="720"/><w:docGrid w:linePitch="360"/></w:sectPr>' +
      '</w:body></w:document>';
  }

  /* Estilos de la plantilla original: Normal en Arial 10 con 2 pt después e interlineado 1,15;
     «Table Grid» con bordes simples de 0,5 pt y márgenes de celda de 0,19 cm. */
  var ESTILOS = DECL + '<w:styles xmlns:w="' + NS_W + '" xmlns:r="' + NS_R + '">' +
    '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:eastAsia="Arial" w:hAnsi="Arial" w:cs="Arial"/>' +
    '<w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="es-CL" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:spacing w:after="200" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/>' +
    '<w:pPr><w:spacing w:after="40"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:eastAsia="Arial" w:hAnsi="Arial" w:cs="Arial"/>' +
    '<w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>' +
    '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/>' +
    '<w:uiPriority w:val="1"/><w:semiHidden/><w:unhideWhenUsed/></w:style>' +
    '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/>' +
    '<w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/>' +
    '<w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
    '<w:style w:type="numbering" w:default="1" w:styleId="NoList"><w:name w:val="No List"/><w:uiPriority w:val="99"/>' +
    '<w:semiHidden/><w:unhideWhenUsed/></w:style>' +
    '<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/>' +
    '<w:uiPriority w:val="59"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>' +
    '<w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblBorders>' +
    ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (b) {
      return '<w:' + b + ' w:val="single" w:sz="4" w:space="0" w:color="auto"/>';
    }).join('') +
    '</w:tblBorders><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/>' +
    '<w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
    '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:basedOn w:val="DefaultParagraphFont"/>' +
    '<w:uiPriority w:val="99"/><w:unhideWhenUsed/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>' +
    '</w:styles>';

  var AJUSTES = DECL + '<w:settings xmlns:w="' + NS_W + '" xmlns:r="' + NS_R + '">' +
    '<w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/>' +
    '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>' +
    '</w:settings>';

  var TIPOS = DECL + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
    '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
    '</Types>';

  var RELS_PAQUETE = DECL + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="' + REL + 'officeDocument" Target="word/document.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
    '<Relationship Id="rId3" Type="' + REL + 'extended-properties" Target="docProps/app.xml"/>' +
    '</Relationships>';

  function relsDocumento(enlaces) {
    return DECL + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="' + REL + 'styles" Target="styles.xml"/>' +
      '<Relationship Id="rId2" Type="' + REL + 'settings" Target="settings.xml"/>' +
      enlaces.map(function (e) {
        return '<Relationship Id="' + e.id + '" Type="' + REL + 'hyperlink" Target="' + esc(e.url) + '" TargetMode="External"/>';
      }).join('') +
      '</Relationships>';
  }

  function propiedades(modelo, fecha) {
    var iso = fecha.toISOString().replace(/\.\d+Z$/, 'Z');
    return DECL + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
      'xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + esc(modelo.titulo) + '</dc:title><dc:subject>' + esc(modelo.asunto) + '</dc:subject>' +
      '<dc:creator>' + esc(modelo.autor || '') + '</dc:creator><cp:lastModifiedBy>' + esc(modelo.autor || '') + '</cp:lastModifiedBy>' +
      '<dc:language>es-CL</dc:language>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + iso + '</dcterms:created>' +
      '<dcterms:modified xsi:type="dcterms:W3CDTF">' + iso + '</dcterms:modified></cp:coreProperties>';
  }

  var APP = DECL + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">' +
    '<Application>Plantillas del Taller 1 · Empoderatech</Application></Properties>';

  /* modelo (documento.js) → Uint8Array del .docx */
  function crear(modelo) {
    var fecha = new Date();
    var ctx = { enlaces: [] };
    var documento = documentoXml(modelo, ctx);
    var utf8 = new TextEncoder();
    return zip([
      { nombre: '[Content_Types].xml', datos: utf8.encode(TIPOS) },
      { nombre: '_rels/.rels', datos: utf8.encode(RELS_PAQUETE) },
      { nombre: 'docProps/core.xml', datos: utf8.encode(propiedades(modelo, fecha)) },
      { nombre: 'docProps/app.xml', datos: utf8.encode(APP) },
      { nombre: 'word/document.xml', datos: utf8.encode(documento) },
      { nombre: 'word/_rels/document.xml.rels', datos: utf8.encode(relsDocumento(ctx.enlaces)) },
      { nombre: 'word/styles.xml', datos: utf8.encode(ESTILOS) },
      { nombre: 'word/settings.xml', datos: utf8.encode(AJUSTES) }
    ], fecha);
  }

  window.WordEntrega = { crear: crear, zip: zip, crc32: crc32,
    TIPO: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
})();
