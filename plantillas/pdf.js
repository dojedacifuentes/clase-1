/* =====================================================================
   PDF hecho en el navegador, sin bibliotecas externas.
   Dibuja el modelo de documento.js con las letras estándar del PDF
   (Helvetica, que mide igual que Arial) y la codificación WinAnsi,
   que trae tildes, ñ, ü, ¿, ¡, «», “”, –, — y •. Corta las líneas
   dentro de recuadros y celdas, y agrega páginas si el texto no cabe.
   ===================================================================== */
(function () {
  'use strict';

  /* Anchos de Helvetica y Helvetica-Bold (1/1000 del tamaño) para los códigos 32 a 255 de WinAnsi,
     tomados de los archivos de métricas de Adobe. La oblicua mide igual que la recta. */
  var ANCHO_R = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
  var ANCHO_B = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];

  var FUENTES = { R: 'Helvetica', B: 'Helvetica-Bold', I: 'Helvetica-Oblique', BI: 'Helvetica-BoldOblique' };
  var CLAVE_FUENTE = { R: 'F1', B: 'F2', I: 'F3', BI: 'F4' };

  /* Medidas de Word con Arial, calibradas con PDF exportados desde Word a partir de las plantillas originales.
     Fuera de las tablas el interlineado es múltiple de 1,15; dentro, sencillo (lo fija el estilo «Table Grid»). */
  var LINEA_TEXTO = { alto: 1.32, base: 0.919 };   // alto de la línea y de su línea base / tamaño de la letra
  var LINEA_CELDA = { alto: 1.15, base: 0.907 };
  var MARGEN_CELDA = 5.4;  // 108 twips a cada lado del texto de una celda
  var BORDE = 0.5;         // cada borde horizontal de una tabla ocupa 0,5 pt de alto
  var DESPUES = 2;         // espacio después de cada párrafo (estilo Normal)
  var EPS = 0.001;

  /* ---------- Texto → WinAnsi ---------- */
  var DE_80 = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87,
    0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
    0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A,
    0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
  /* Lo que WinAnsi no trae se cambia por algo parecido (el Word sí conserva el carácter original) */
  var PARECIDOS = { 0x2010: '-', 0x2011: '-', 0x2012: '–', 0x2015: '—', 0x2212: '-', 0x2043: '-', 0x2032: '\'',
    0x2033: '"', 0x201B: '‘', 0x201F: '“', 0x2192: '->', 0x2190: '<-', 0x2194: '<->', 0x21D2: '=>', 0x21D4: '<=>',
    0x2264: '<=', 0x2265: '>=', 0x2260: '!=', 0x2248: '~', 0x2219: '·', 0x22C5: '·', 0x2023: '•', 0x25CF: '•',
    0x25E6: '•', 0x25AA: '•', 0x25A0: '•', 0x25B8: '>', 0x25B6: '>', 0x25BA: '>', 0x2116: 'N.º', 0x2044: '/',
    0x2215: '/', 0x2236: ':', 0x02BC: '’', 0x02B9: '\'', 0x00AD: '', 0x200B: '', 0x200C: '', 0x200D: '', 0x2060: '',
    0xFEFF: '', 0x2028: ' ', 0x2029: ' ', 0x202F: ' ', 0x205F: ' ', 0x3000: ' ' };

  function byteDe(cp) {
    if (cp >= 0x20 && cp <= 0x7E) return String.fromCharCode(cp);
    if (cp === 0xA0) return ' ';
    if (cp >= 0xA1 && cp <= 0xFF && cp !== 0xAD) return String.fromCharCode(cp);
    if (DE_80[cp]) return String.fromCharCode(DE_80[cp]);
    if (cp >= 0x2000 && cp <= 0x200A) return ' ';
    return null;
  }

  function esPictograma(cp) {
    return cp >= 0x1F000 || (cp >= 0x2600 && cp <= 0x27BF) || (cp >= 0x2B00 && cp <= 0x2BFF) ||
      (cp >= 0xFE00 && cp <= 0xFE0F) || cp === 0x20E3 || (cp >= 0xE000 && cp <= 0xF8FF);
  }

  function aWinAnsi(texto) {
    var s = String(texto).normalize('NFC').replace(/\t/g, '    '), out = '';
    for (var ch of s) {
      var cp = ch.codePointAt(0), b = byteDe(cp);
      if (b !== null) { out += b; continue; }
      if (cp < 0x20 || (cp >= 0x7F && cp < 0xA0)) continue;
      if (Object.prototype.hasOwnProperty.call(PARECIDOS, cp)) {
        for (var c2 of PARECIDOS[cp]) out += byteDe(c2.codePointAt(0)) || '';
        continue;
      }
      var sinMarcas = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (sinMarcas !== ch && sinMarcas.length) {
        var t = '';
        for (var c3 of sinMarcas) t += byteDe(c3.codePointAt(0)) || '?';
        out += t;
        continue;
      }
      if (esPictograma(cp)) continue;
      out += '?';
    }
    return out;
  }

  function fuenteDe(r) { return r.negrita ? (r.cursiva ? 'BI' : 'B') : (r.cursiva ? 'I' : 'R'); }

  function medir(bin, fuente, tam) {
    var t = fuente === 'B' || fuente === 'BI' ? ANCHO_B : ANCHO_R, w = 0;
    for (var i = 0; i < bin.length; i++) {
      var c = bin.charCodeAt(i);
      if (c >= 32) w += t[c - 32];
    }
    return w * tam / 1000;
  }

  /* ---------- Cortar un párrafo en líneas ---------- */
  var GUIONES = /[-\x96\x97]$/;

  /* Unidades: tramos de espacios o palabras (una palabra puede cruzar varios runs; se puede cortar tras un guion) */
  function unidades(runs) {
    var us = [];
    runs.forEach(function (r) {
      var s = aWinAnsi(r.texto), f = fuenteDe(r), re = / +|[^ ]+/g, m;
      while ((m = re.exec(s))) {
        var tok = m[0];
        if (tok.charAt(0) === ' ') {
          us.push({ espacio: true, piezas: [{ s: tok, f: f, run: r }], ancho: medir(tok, f, r.tam) });
          continue;
        }
        tok.match(/[^-\x96\x97]*[-\x96\x97]+|[^-\x96\x97]+/g).forEach(function (parte, k) {
          var u = us[us.length - 1], w = medir(parte, f, r.tam);
          if (k === 0 && u && !u.espacio && !GUIONES.test(textoDe(u))) {
            u.piezas.push({ s: parte, f: f, run: r });
            u.ancho += w;
          } else {
            us.push({ espacio: false, piezas: [{ s: parte, f: f, run: r }], ancho: w });
          }
        });
      }
    });
    return us;
  }

  function textoDe(u) { return u.piezas.map(function (p) { return p.s; }).join(''); }

  /* Una palabra más larga que la línea (un enlace largo, por ejemplo) se corta por letras */
  function partirPorLetras(u, primero, resto) {
    var trozos = [], actual = { espacio: false, piezas: [], ancho: 0 }, max = primero;
    u.piezas.forEach(function (p) {
      for (var i = 0; i < p.s.length; i++) {
        var c = p.s.charAt(i), w = medir(c, p.f, p.run.tam);
        if (actual.ancho + w > max + EPS && actual.piezas.length) {
          trozos.push(actual);
          actual = { espacio: false, piezas: [], ancho: 0 };
          max = resto;
        }
        var ult = actual.piezas[actual.piezas.length - 1];
        if (ult && ult.run === p.run) ult.s += c;
        else actual.piezas.push({ s: c, f: p.f, run: p.run });
        actual.ancho += w;
      }
    });
    if (actual.piezas.length) trozos.push(actual);
    return trozos;
  }

  function armarLinea(us, p, medidas) {
    var piezas = [], x = 0, tam = 0;
    us.forEach(function (u) {
      u.piezas.forEach(function (pz) {
        var w = medir(pz.s, pz.f, pz.run.tam), ult = piezas[piezas.length - 1];
        if (ult && ult.run === pz.run) { ult.s += pz.s; ult.ancho += w; }
        else piezas.push({ s: pz.s, f: pz.f, run: pz.run, x: x, ancho: w });
        x += w;
        tam = Math.max(tam, pz.run.tam);
      });
    });
    if (!tam) tam = (p.marca && p.marca.tam) || (p.runs[0] && p.runs[0].tam) || 10;
    return { piezas: piezas, ancho: x, tam: tam, alto: tam * medidas.alto, base: tam * medidas.base };
  }

  function lineasDe(p, anchoMax, medidas) {
    var us = unidades(p.runs), res = [], cur = [], w = 0;
    var conPalabras = function () { return cur.some(function (u) { return !u.espacio; }); };
    function cerrar() {
      while (cur.length && cur[cur.length - 1].espacio) w -= cur.pop().ancho;
      res.push(armarLinea(cur, p, medidas));
      cur = []; w = 0;
    }
    us.forEach(function (u) {
      if (u.espacio) {
        if (cur.length || !res.length) { cur.push(u); w += u.ancho; }
        return;
      }
      if (w + u.ancho <= anchoMax + EPS) { cur.push(u); w += u.ancho; return; }
      if (conPalabras()) cerrar();
      if (w + u.ancho <= anchoMax + EPS) { cur.push(u); w += u.ancho; return; }
      partirPorLetras(u, Math.max(anchoMax - w, 1), anchoMax).forEach(function (t, k) {
        if (k > 0) cerrar();
        cur.push(t); w += t.ancho;
      });
    });
    if (cur.length || !res.length) cerrar();
    return res;
  }

  /* ---------- Salida en el lenguaje del PDF ---------- */
  function num(v) { return String(Math.round(v * 100) / 100); }
  function rgb(hex) {
    return [0, 2, 4].map(function (i) { return num(parseInt(hex.substr(i, 2), 16) / 255); }).join(' ');
  }
  function cadena(bin) {
    var out = '';
    for (var i = 0; i < bin.length; i++) {
      var c = bin.charCodeAt(i);
      if (c === 0x28 || c === 0x29 || c === 0x5C) out += '\\' + bin.charAt(i);
      else if (c < 32 || c > 126) out += '\\' + ('00' + c.toString(8)).slice(-3);
      else out += bin.charAt(i);
    }
    return out;
  }
  function textoUnicode(s) {
    var hex = 'FEFF';
    for (var i = 0; i < s.length; i++) hex += ('000' + s.charCodeAt(i).toString(16).toUpperCase()).slice(-4);
    return '<' + hex + '>';
  }
  function uri(u) {
    var s = '';
    for (var ch of String(u)) {
      var cp = ch.codePointAt(0);
      s += cp > 32 && cp < 127 ? ch : encodeURIComponent(ch);
    }
    return '(' + s.replace(/[\\()]/g, '\\$&') + ')';
  }
  function fechaPdf(d) {
    var p = function (n) { return ('0' + n).slice(-2); };
    var off = -d.getTimezoneOffset(), signo = off >= 0 ? '+' : '-';
    off = Math.abs(off);
    return 'D:' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes()) +
      p(d.getSeconds()) + signo + p(Math.floor(off / 60)) + '\'' + p(off % 60) + '\'';
  }

  /* ---------- Diagramación: modelo → páginas con su contenido ---------- */
  function diagramar(modelo) {
    var pg = modelo.pagina;
    var ALTO = pg.alto / 20, IZQ = pg.izquierda / 20, ARRIBA = pg.arriba / 20, LIMITE = ALTO - pg.abajo / 20;
    var ANCHO_TEXTO = modelo.anchoTexto / 20;
    var paginas = [], pagina, y, alInicio;

    function nuevaPagina() {
      pagina = { ops: [], enlaces: [] };
      paginas.push(pagina);
      y = ARRIBA;
      alInicio = true;
    }

    function dibujarLinea(linea, x, arribaLinea) {
      var base = ALTO - (arribaLinea + linea.base);
      linea.piezas.forEach(function (pz) {
        var visible = pz.s.replace(/ +$/, '');
        if (!visible) return;
        var r = pz.run, color = r.enlace ? '0563C1' : (r.color || '000000');
        pagina.ops.push('BT /' + CLAVE_FUENTE[pz.f] + ' ' + num(r.tam) + ' Tf ' + rgb(color) + ' rg 1 0 0 1 ' +
          num(x + pz.x) + ' ' + num(base) + ' Tm (' + cadena(pz.s) + ') Tj ET');
        if (r.enlace) {
          var w = medir(visible, pz.f, r.tam), ys = base - r.tam * 0.12;
          pagina.ops.push(rgb(color) + ' RG 0.6 w ' + num(x + pz.x) + ' ' + num(ys) + ' m ' + num(x + pz.x + w) + ' ' + num(ys) + ' l S');
          pagina.enlaces.push({ rect: [x + pz.x, base - r.tam * 0.25, x + pz.x + w, base + r.tam * 0.85], url: r.enlace });
        }
      });
    }

    /* Una tabla ocupa: borde de arriba, y por cada fila su contenido más el borde de abajo.
       El alto de una fila es el mayor entre su alto mínimo y lo que ocupa su celda más llena. */
    function prepararTabla(t) {
      var anchos = t.columnas.map(function (tw) { return tw / 20; });
      var total = anchos.reduce(function (a, b) { return a + b; }, 0);
      var filas = t.filas.map(function (f) {
        var celdas = f.celdas.map(function (c, j) {
          var items = [];
          c.parrafos.forEach(function (p) {
            lineasDe(p, anchos[j] - 2 * MARGEN_CELDA, LINEA_CELDA).forEach(function (l) { items.push({ alto: l.alto, linea: l }); });
            items.push({ alto: p.despues != null ? p.despues : DESPUES });
          });
          return { fondo: c.fondo, items: items };
        });
        var contenido = Math.max.apply(null, celdas.map(function (c) { return suma(c.items); }));
        return { encabezado: !!f.encabezado, minimo: (f.alto || 0) / 20, celdas: celdas,
          alto: Math.max((f.alto || 0) / 20, contenido) };
      });
      return {
        anchos: anchos, total: total, filas: filas,
        x: t.centrada ? IZQ + (ANCHO_TEXTO - total) / 2 : IZQ - MARGEN_CELDA,
        encabezado: filas[0] && filas[0].encabezado ? filas[0] : null
      };
    }

    function suma(items) { return items.reduce(function (s, it) { return s + it.alto; }, 0); }

    /* Dibuja una fila (o el tramo de una fila partida) cuyo contenido va de «arriba» a «arriba + alto».
       Los bordes quedan centrados en el espacio de 0,5 pt que hay sobre y bajo el contenido. */
    function dibujarFila(tp, fila, arriba, alto, itemsPorCelda) {
      var sup = ALTO - (arriba - BORDE / 2), inf = ALTO - (arriba + alto + BORDE / 2), x = tp.x;
      fila.celdas.forEach(function (c, j) {
        if (c.fondo) pagina.ops.push(rgb(c.fondo) + ' rg ' + num(x) + ' ' + num(inf) + ' ' + num(tp.anchos[j]) + ' ' + num(sup - inf) + ' re f');
        x += tp.anchos[j];
      });
      x = tp.x;
      itemsPorCelda.forEach(function (items, j) {
        var yy = arriba;
        items.forEach(function (it) { if (it.linea) dibujarLinea(it.linea, x + MARGEN_CELDA, yy); yy += it.alto; });
        x += tp.anchos[j];
      });
      var trazo = '0 0 0 RG 0.5 w 2 J ' + num(tp.x) + ' ' + num(sup) + ' m ' + num(tp.x + tp.total) + ' ' + num(sup) + ' l ' +
        num(tp.x) + ' ' + num(inf) + ' m ' + num(tp.x + tp.total) + ' ' + num(inf) + ' l';
      x = tp.x;
      for (var j = 0; j <= tp.anchos.length; j++) {
        trazo += ' ' + num(x) + ' ' + num(sup) + ' m ' + num(x) + ' ' + num(inf) + ' l';
        if (j < tp.anchos.length) x += tp.anchos[j];
      }
      pagina.ops.push(trazo + ' S 0 J');
    }

    function filaEntera(tp, fila) {
      dibujarFila(tp, fila, y, fila.alto, fila.celdas.map(function (c) { return c.items; }));
      y += fila.alto + BORDE;
      alInicio = false;
    }

    var yTrasSalto = -1;  // dónde quedó y justo después de un salto de página dentro de una tabla

    function saltoEnTabla(tp, fila) {
      nuevaPagina();
      y += BORDE;
      if (tp.encabezado && fila !== tp.encabezado) filaEntera(tp, tp.encabezado);  // repite el encabezado
      yTrasSalto = y;
    }

    function colocarTabla(tp) {
      var util = LIMITE - ARRIBA - BORDE;
      y += BORDE;
      tp.filas.forEach(function (fila) {
        if (y + fila.alto + BORDE <= LIMITE + EPS) return filaEntera(tp, fila);
        var conEncabezado = tp.encabezado && fila !== tp.encabezado ? tp.encabezado.alto + BORDE : 0;
        if (!alInicio && fila.alto + BORDE + conEncabezado <= util + EPS) {
          saltoEnTabla(tp, fila);
          return filaEntera(tp, fila);
        }
        // La fila no cabe ni en una página entera: se parte por líneas, como hace Word
        var restos = fila.celdas.map(function (c) { return c.items.slice(); });
        var minimo = fila.minimo;
        for (var vueltas = 0; vueltas < 500; vueltas++) {
          var disponible = LIMITE - y - BORDE;
          var enInicio = alInicio || y === yTrasSalto;
          var tomados = restos.map(function (its) {
            var h = 0, k = 0;
            while (k < its.length && h + its[k].alto <= disponible + EPS) { h += its[k].alto; k++; }
            return k;
          });
          var quedan = restos.some(function (its, j) { return tomados[j] < its.length; });
          if (!quedan) {
            var alto = Math.max(minimo, Math.max.apply(null, restos.map(suma)));
            if (y + alto + BORDE > LIMITE + EPS && !enInicio) { saltoEnTabla(tp, fila); continue; }
            dibujarFila(tp, fila, y, alto, restos);
            y += alto + BORDE;
            alInicio = false;
            return;
          }
          if (tomados.every(function (k) { return k === 0; })) {
            if (!enInicio) { saltoEnTabla(tp, fila); continue; }
            tomados = tomados.map(function (k, j) { return restos[j].length ? 1 : 0; });
          }
          dibujarFila(tp, fila, y, disponible, restos.map(function (its, j) { return its.slice(0, tomados[j]); }));
          minimo = Math.max(0, minimo - disponible);
          restos = restos.map(function (its, j) { return its.slice(tomados[j]); });
          saltoEnTabla(tp, fila);
        }
      });
    }

    /* Lo que debe caber junto a un título: la primera fila de la tabla que sigue (con su encabezado).
       Si esa fila no cabe ni en una página entera, igual se partirá: basta con unas líneas. */
    function altoPrimerTramo(b) {
      if (!b) return 0;
      if (b.tipo === 'tabla') {
        var tp = prepararTabla(b);
        var tramo = BORDE + tp.filas[0].alto + BORDE + (tp.encabezado && tp.filas[1] ? tp.filas[1].alto + BORDE : 0);
        return tramo > LIMITE - ARRIBA ? 60 : tramo;
      }
      var ls = lineasDe(b, ANCHO_TEXTO, LINEA_TEXTO);
      return ls.length ? ls[0].alto : 0;
    }

    nuevaPagina();
    var despuesPrevio = 0;
    modelo.bloques.forEach(function (b, i) {
      if (b.tipo === 'tabla') {
        if (!alInicio) {
          if (y + despuesPrevio > LIMITE) nuevaPagina();
          else y += despuesPrevio;
        }
        colocarTabla(prepararTabla(b));
        despuesPrevio = 0;
        return;
      }
      var ls = lineasDe(b, ANCHO_TEXTO, LINEA_TEXTO);
      var espacio = alInicio ? 0 : Math.max(despuesPrevio, b.antes || 0);
      var despues = b.despues != null ? b.despues : DESPUES;
      if (b.junto && !alInicio) {
        var necesita = espacio + suma(ls) + despues + altoPrimerTramo(modelo.bloques[i + 1]);
        if (y + necesita > LIMITE + EPS) { nuevaPagina(); espacio = 0; }
      }
      y += espacio;
      ls.forEach(function (l) {
        if (y + l.alto > LIMITE + EPS && !alInicio) nuevaPagina();
        dibujarLinea(l, IZQ, y);
        y += l.alto;
        alInicio = false;
      });
      despuesPrevio = despues;
    });
    return paginas;
  }

  /* ---------- Archivo PDF ---------- */
  function escribir(paginas, modelo) {
    var objetos = [null, null];  // 1: catálogo, 2: árbol de páginas
    function nuevo(cuerpo) { objetos.push(cuerpo); return objetos.length; }
    var fuentes = {};
    Object.keys(FUENTES).forEach(function (k) {
      fuentes[k] = nuevo('<< /Type /Font /Subtype /Type1 /BaseFont /' + FUENTES[k] + ' /Encoding /WinAnsiEncoding >>');
    });
    var recursos = '<< /Font << ' + Object.keys(FUENTES).map(function (k) {
      return '/' + CLAVE_FUENTE[k] + ' ' + fuentes[k] + ' 0 R';
    }).join(' ') + ' >> /ProcSet [/PDF /Text] >>';
    var pg = modelo.pagina, caja = '[0 0 ' + num(pg.ancho / 20) + ' ' + num(pg.alto / 20) + ']';
    var hijos = paginas.map(function (p) {
      var contenido = p.ops.join('\n');
      var c = nuevo('<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + '\nendstream');
      var anotaciones = p.enlaces.map(function (e) {
        return nuevo('<< /Type /Annot /Subtype /Link /Rect [' + e.rect.map(num).join(' ') + '] /Border [0 0 0] ' +
          '/A << /Type /Action /S /URI /URI ' + uri(e.url) + ' >> >>');
      });
      return nuevo('<< /Type /Page /Parent 2 0 R /MediaBox ' + caja + ' /Resources ' + recursos + ' /Contents ' + c + ' 0 R' +
        (anotaciones.length ? ' /Annots [' + anotaciones.map(function (a) { return a + ' 0 R'; }).join(' ') + ']' : '') + ' >>');
    });
    objetos[0] = '<< /Type /Catalog /Pages 2 0 R /Lang (es-CL) /ViewerPreferences << /DisplayDocTitle true >> >>';
    objetos[1] = '<< /Type /Pages /Kids [' + hijos.map(function (h) { return h + ' 0 R'; }).join(' ') + '] /Count ' + hijos.length + ' >>';
    var ahora = fechaPdf(new Date());
    var info = nuevo('<< /Title ' + textoUnicode(modelo.titulo) + ' /Subject ' + textoUnicode(modelo.asunto) +
      (modelo.autor ? ' /Author ' + textoUnicode(modelo.autor) : '') +
      ' /Creator (Plantillas del Taller 1 - Empoderatech) /Producer (Plantillas del Taller 1 - Empoderatech)' +
      ' /CreationDate (' + ahora + ') /ModDate (' + ahora + ') >>');

    var id = '';
    for (var i = 0; i < 16; i++) id += ('0' + Math.floor(Math.random() * 256).toString(16)).slice(-2);
    var s = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', posiciones = [];
    objetos.forEach(function (o, i) {
      posiciones.push(s.length);
      s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n';
    });
    var xref = s.length;
    s += 'xref\n0 ' + (objetos.length + 1) + '\n0000000000 65535 f \n';
    posiciones.forEach(function (p) { s += ('000000000' + p).slice(-10) + ' 00000 n \n'; });
    s += 'trailer\n<< /Size ' + (objetos.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R /ID [<' + id + '> <' + id + '>] >>\n' +
      'startxref\n' + xref + '\n%%EOF\n';
    var bytes = new Uint8Array(s.length);
    for (var k = 0; k < s.length; k++) bytes[k] = s.charCodeAt(k) & 0xFF;
    return bytes;
  }

  window.PdfEntrega = {
    crear: function (modelo) { return escribir(diagramar(modelo), modelo); },
    paginas: function (modelo) { return diagramar(modelo).length; },
    aWinAnsi: aWinAnsi,
    TIPO: 'application/pdf'
  };
})();
