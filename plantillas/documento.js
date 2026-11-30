/* =====================================================================
   Modelo del documento de una entrega, con las respuestas puestas.
   word.js y pdf.js dibujan este mismo modelo, así los dos archivos
   salen iguales a la plantilla de una página de hacer_plantillas.py.

   Medidas como en Word: anchos y altos en veinteavos de punto (twips),
   letra en puntos. Párrafos: { tipo:'p', runs, antes, despues, junto }.
   Tablas: { tipo:'tabla', centrada, columnas:[twips], filas:[{ alto,
   encabezado, celdas:[{ fondo, parrafos }] }] }.
   ===================================================================== */
(function () {
  'use strict';

  var COLOR = { frambuesa: 'BE3455', noche: '0B1F3A', gris: '5E6B7D', fondo: 'EEF2F7', enlace: '0563C1' };
  var LINEA = '____________________________';

  // Página carta con los márgenes de la plantilla (en twips)
  var PAGINA = { ancho: 12240, alto: 15840, arriba: 907, abajo: 850, izquierda: 1134, derecha: 1134 };
  var ANCHO_TEXTO = 9972;

  function cmATwips(cm) { return Math.round(cm * 360000 / 635); } // como Cm() de python-docx
  function altoTwips(cm) { return Math.floor(cm * 567); }         // como alto() de hacer_plantillas.py

  function run(texto, o) {
    o = o || {};
    return { texto: texto, tam: o.tam || 10, negrita: !!o.negrita, cursiva: !!o.cursiva,
      color: o.color || null, enlace: o.enlace || null };
  }

  function parrafo(runs, o) {
    o = o || {};
    return { tipo: 'p', runs: runs, antes: o.antes, despues: o.despues, junto: !!o.junto, marca: o.marca || null };
  }

  /* Texto limpio de una respuesta: tildes compuestas (é y no e + ´) y sin espacios ni líneas vacías al comienzo o al final. */
  function limpio(v) {
    return String(v == null ? '' : v).normalize('NFC').replace(/\r\n?/g, '\n').replace(/^\s+|\s+$/g, '');
  }

  /* Separa los enlaces (http…, www…) del resto del texto para que queden activos. */
  var RE_URL = /\b(?:https?:\/\/|www\.)[^\s<>"«»“”]+/gi;
  function conEnlaces(texto, estilo) {
    var out = [], desde = 0, m;
    RE_URL.lastIndex = 0;
    while ((m = RE_URL.exec(texto))) {
      var url = recortarUrl(m[0]);
      if (url.length < 5) continue;
      if (m.index > desde) out.push(run(texto.slice(desde, m.index), estilo));
      var destino = /^www\./i.test(url) ? 'https://' + url : url;
      out.push(run(url, Object.assign({}, estilo, { enlace: destino })));
      desde = m.index + url.length;
      RE_URL.lastIndex = desde;
    }
    if (desde < texto.length) out.push(run(texto.slice(desde), estilo));
    return out;
  }

  function recortarUrl(url) {
    for (;;) {
      var antes = url;
      url = url.replace(/[.,;:!?…'’"\]]+$/, '');
      if (/\)$/.test(url) && (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length) url = url.slice(0, -1);
      if (url === antes) return url;
    }
  }

  /* Una respuesta escrita se vuelve párrafos: cada salto de línea es un párrafo, como al escribir en Word. */
  function parrafosDeTexto(texto, estilo) {
    return texto.split('\n').map(function (linea) {
      return parrafo(linea ? conEnlaces(linea, estilo) : [], { marca: { tam: estilo.tam } });
    });
  }

  function construir(entrega, valores, cabecera) {
    valores = valores || {};
    var v = function (clave) { return limpio(valores[clave]); };
    var bloques = [];
    var RESPUESTA = { tam: 10 };

    bloques.push(parrafo([run(cabecera, { tam: 8.5, color: COLOR.frambuesa, negrita: true })]));
    bloques.push(parrafo([run('Entrega ' + entrega.n + ' · ' + entrega.titulo, { tam: 15, negrita: true, color: COLOR.noche })],
      { despues: 1 }));
    bloques.push(parrafo([run(entrega.bajada, { tam: 9, color: COLOR.gris })]));
    var nombre = v('nombre').replace(/\s+/g, ' '), cargo = v('cargo').replace(/\s+/g, ' ');
    bloques.push(parrafo([run('Nombre: ' + (nombre || LINEA) + '    Cargo: ' + (cargo || LINEA), { tam: 9.5 })],
      { despues: 6 }));

    entrega.partes.forEach(function (parte) {
      var titulo = [run(parte.titulo, { negrita: true, tam: 10.5, color: COLOR.noche })];
      if (parte.nota) titulo.push(run('  ' + parte.nota, { tam: 8.5, color: COLOR.gris }));
      bloques.push(parrafo(titulo, { antes: 7, despues: 2, junto: true }));

      if (parte.tipo === 'caja') {
        var texto = v(parte.id);
        var parrafos = texto ? parrafosDeTexto(texto, RESPUESTA)
          : [parrafo(parte.guia ? [run(parte.guia, { tam: 8.5, color: COLOR.gris })] : [])];
        bloques.push({ tipo: 'tabla', centrada: false, columnas: [ANCHO_TEXTO],
          filas: [{ alto: altoTwips(parte.alto), celdas: [{ parrafos: parrafos }] }] });
        return;
      }

      var filas = [{
        encabezado: true, alto: 0,
        celdas: parte.columnas.map(function (col) {
          return { fondo: COLOR.fondo, parrafos: [parrafo(col.encabezado ? [run(col.encabezado, { negrita: true, tam: 9 })] : [],
            { junto: true })] };
        })
      }];
      parte.filas.forEach(function (fila, i) {
        filas.push({
          alto: altoTwips(fila.alto || parte.alto),
          celdas: parte.columnas.map(function (col, j) {
            if (col.rotulo) return { parrafos: [parrafo([run(fila.rotulo, { negrita: true, tam: 9 })])] };
            var texto = v(parte.id + '.' + i + '.' + j);
            if (col.opciones) {
              return { parrafos: [parrafo(texto ? [run(texto, RESPUESTA)] : [run(col.vacio, { tam: 9 })])] };
            }
            var ps = texto ? parrafosDeTexto(texto, RESPUESTA) : [parrafo([])];
            if (col.prefijo) {
              var primero = ps[0];
              primero.runs = [run(fila.rotulo, { negrita: true, tam: 9 })]
                .concat(primero.runs.length ? [run(' ', RESPUESTA)].concat(primero.runs) : []);
            }
            return { parrafos: ps };
          })
        });
      });
      bloques.push({
        tipo: 'tabla', centrada: true,
        columnas: parte.columnas.map(function (c) { return cmATwips(c.ancho); }),
        filas: filas
      });
    });

    bloques.push(parrafo([run('Antes de subir: ' + entrega.aviso, { tam: 8.5, color: COLOR.frambuesa, cursiva: true })],
      { antes: 8 }));

    return {
      titulo: 'Entrega ' + entrega.n + ' · ' + entrega.titulo,
      asunto: cabecera,
      autor: nombre,
      pagina: PAGINA,
      anchoTexto: ANCHO_TEXTO,
      bloques: bloques
    };
  }

  /* Nombre del archivo: Entrega-1-Tres-usos-y-dos-limites-Juana-Perez.docx (sin tildes ni espacios). */
  function sinTildes(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/ñ/g, 'n').replace(/Ñ/g, 'N');
  }
  function nombreArchivo(entrega, nombre, extension) {
    var persona = sinTildes(limpio(nombre)).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (persona.length > 40) persona = persona.slice(0, 40).replace(/-+$/, '');
    return 'Entrega-' + entrega.n + '-' + entrega.archivo + (persona ? '-' + persona : '') + '.' + extension;
  }

  window.DocumentoEntrega = { construir: construir, nombreArchivo: nombreArchivo, COLOR: COLOR };
})();
