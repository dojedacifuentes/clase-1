/* =====================================================================
   Formulario en línea de una entrega (entrega-N.html).
   Arma los campos desde entregas.js, guarda lo escrito en este navegador
   (localStorage) y descarga el Word o el PDF hechos aquí mismo:
   nada se envía a ningún servidor.
   ===================================================================== */
(function () {
  'use strict';

  var P = window.PLANTILLAS, D = window.DocumentoEntrega, W = window.WordEntrega, F = window.PdfEntrega;
  var n = Number(document.body.getAttribute('data-entrega'));
  var entrega = P.entregas.filter(function (e) { return e.n === n; })[0];
  var main = document.getElementById('contenido');
  if (!entrega || !main) return;

  var CLAVE = 'plantillas-taller1-entrega-' + n;
  var CLAVE_PERSONA = 'plantillas-taller1-persona';
  var ICONO_BAJAR = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';

  /* ---------- Ayudas ---------- */
  function h(tag, props, hijos) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'icono') el.insertAdjacentHTML('afterbegin', v);
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    (hijos || []).forEach(function (c) {
      if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }
  function idDe(clave) { return 'f-' + clave.replace(/\./g, '-'); }
  function filasDe(cm) { return Math.min(10, Math.max(2, Math.round(cm * 1.6))); }
  function leerJSON(clave) {
    try { var s = localStorage.getItem(clave); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }

  /* ---------- Encabezado ---------- */
  main.appendChild(h('header', { class: 'encabezado' }, [
    h('p', { class: 'kicker', text: 'Entrega ' + n + ' · Tema ' + n + ' · ' + entrega.tema }),
    h('h1', { text: entrega.titulo }),
    h('p', { class: 'bajada', text: entrega.bajada }),
    h('p', { class: 'privacidad', text: 'Lo que escribes queda solo en este navegador: se guarda mientras escribes y no se envía a ninguna parte.' }),
    h('p', { class: 'en-blanco' }, [
      h('a', { href: 'entrega-' + n + '.docx', download: true, text: 'Plantilla en blanco (Word)' }),
      ' para completarla en Word o Google Docs.'
    ])
  ]));

  /* ---------- Formulario ---------- */
  var form = h('form', { class: 'formulario', id: 'formulario', novalidate: true, autocomplete: 'off',
    onsubmit: function (e) { e.preventDefault(); } });

  function campoTexto(clave, etiqueta, autocompletar) {
    return h('div', { class: 'campo' }, [
      h('label', { for: idDe(clave), text: etiqueta }),
      h('input', { type: 'text', id: idDe(clave), 'data-clave': clave, autocomplete: autocompletar, maxlength: 120 })
    ]);
  }
  form.appendChild(h('fieldset', { class: 'persona' }, [
    h('legend', { class: 'vh', text: 'Tus datos' }),
    campoTexto('nombre', 'Nombre', 'name'),
    campoTexto('cargo', 'Cargo', 'organization-title')
  ]));

  function areaTexto(clave, filas, extra) {
    var props = { id: idDe(clave), 'data-clave': clave, rows: filas, spellcheck: 'true' };
    Object.keys(extra || {}).forEach(function (k) { props[k] = extra[k]; });
    return h('textarea', props);
  }

  entrega.partes.forEach(function (parte) {
    var bloque = h('div', { class: 'parte parte-' + parte.tipo });
    var idNota = parte.nota ? 'nota-' + parte.id : null;
    if (parte.tipo === 'caja') {
      bloque.appendChild(h('h2', { class: 'parte-titulo' }, [h('label', { for: idDe(parte.id), text: parte.titulo })]));
      if (parte.nota) bloque.appendChild(h('p', { class: 'nota', id: idNota, text: parte.nota }));
      bloque.appendChild(areaTexto(parte.id, filasDe(parte.alto), {
        'aria-describedby': idNota,
        placeholder: parte.guia ? parte.guia.split(/ {2,}/).join('\n') : null
      }));
      form.appendChild(bloque);
      return;
    }

    var idTitulo = 'titulo-' + parte.id;
    bloque.appendChild(h('h2', { class: 'parte-titulo', id: idTitulo, text: parte.titulo }));
    if (parte.nota) bloque.appendChild(h('p', { class: 'nota', id: idNota, text: parte.nota }));
    var conRotulo = parte.columnas.some(function (c) { return c.rotulo; });
    var totalCm = parte.columnas.reduce(function (s, c) { return s + c.ancho; }, 0);
    var tabla = h('table', { class: 'tabla', 'aria-labelledby': idTitulo, 'aria-describedby': idNota });
    tabla.appendChild(h('thead', {}, [h('tr', {}, parte.columnas.map(function (c) {
      var ancho = 'width:' + (c.ancho / totalCm * 100).toFixed(1) + '%';
      return c.rotulo ? h('td', { class: 'esquina', style: ancho }) : h('th', { scope: 'col', style: ancho, text: c.encabezado });
    }))]));
    var cuerpo = h('tbody');
    parte.filas.forEach(function (fila, i) {
      var nombreFila = fila.rotulo && conRotulo ? fila.rotulo : (fila.nombre || '');
      var tr = h('tr');
      // Título de la tarjeta en el celular (en pantalla ancha no se ve: las columnas ya lo dicen)
      if (!conRotulo && (fila.nombre || fila.titulo)) {
        tr.appendChild(h('th', { scope: 'row', class: 'fila-nombre', text: fila.nombre || fila.titulo }));
      }
      parte.columnas.forEach(function (col, j) {
        if (col.rotulo) { tr.appendChild(h('th', { scope: 'row', class: 'rotulo-fila', text: fila.rotulo })); return; }
        var clave = parte.id + '.' + i + '.' + j;
        var etiqueta = h('label', { class: 'rotulo-celda', for: idDe(clave) });
        if (col.prefijo) {
          etiqueta.appendChild(document.createTextNode(col.encabezado));
          etiqueta.appendChild(h('span', { class: 'vh', text: ' ' + (i + 1) }));
        } else if (nombreFila) {
          etiqueta.appendChild(h('span', { class: 'vh', text: nombreFila + ' · ' }));
          etiqueta.appendChild(document.createTextNode(col.encabezado));
        } else {
          etiqueta.appendChild(document.createTextNode(col.encabezado));
          etiqueta.appendChild(h('span', { class: 'vh', text: ', fila ' + (i + 1) }));
        }
        var control;
        if (col.opciones) {
          control = h('select', { id: idDe(clave), 'data-clave': clave }, [h('option', { value: '', text: 'Elige…' })]
            .concat(col.opciones.map(function (o) { return h('option', { value: o, text: o }); })));
        } else {
          control = areaTexto(clave, filasDe(fila.alto || parte.alto), col.enlace ? {
            spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', placeholder: 'https://…'
          } : null);
        }
        tr.appendChild(h('td', {}, [etiqueta, control]));
      });
      cuerpo.appendChild(tr);
    });
    tabla.appendChild(cuerpo);
    bloque.appendChild(h('div', { class: 'tabla-marco' }, [tabla]));
    form.appendChild(bloque);
  });
  main.appendChild(form);

  /* ---------- Descargar, guardar y borrar ---------- */
  var botonWord = h('button', { type: 'button', class: 'btn', id: 'bajar-word', icono: ICONO_BAJAR }, [h('span', { text: 'Descargar Word' })]);
  var botonPdf = h('button', { type: 'button', class: 'btn', id: 'bajar-pdf', icono: ICONO_BAJAR }, [h('span', { text: 'Descargar PDF' })]);
  var estadoPaginas = h('p', { class: 'paginas', id: 'paginas' });
  var anuncio = h('p', { class: 'anuncio', id: 'anuncio', role: 'status', 'aria-live': 'polite' });
  var estadoGuardado = h('span', { id: 'guardado' });
  var botonBorrar = h('button', { type: 'button', class: 'btn-borrar', id: 'borrar', 'aria-expanded': 'false',
    'aria-controls': 'confirmar', text: 'Borrar todo' });
  var borrarSi = h('button', { type: 'button', class: 'btn peligro', id: 'borrar-si', text: 'Sí, borrar todo' });
  var borrarNo = h('button', { type: 'button', class: 'btn sec', id: 'borrar-no', text: 'Cancelar' });
  var confirmar = h('div', { class: 'confirmar', id: 'confirmar', role: 'group', 'aria-labelledby': 'confirmar-texto', hidden: true }, [
    h('p', { id: 'confirmar-texto', text: '¿Borrar todas tus respuestas de la entrega ' + n + '? No se puede deshacer.' }),
    h('div', { class: 'botones' }, [borrarSi, borrarNo])
  ]);

  main.appendChild(h('section', { class: 'cierre', 'aria-labelledby': 'titulo-descargar' }, [
    h('h2', { class: 'cierre-titulo', id: 'titulo-descargar', text: 'Descarga tu entrega' }),
    h('p', { class: 'aviso', text: P.avisoWeb }),
    h('div', { class: 'botones' }, [botonWord, botonPdf]),
    estadoPaginas,
    anuncio,
    h('div', { class: 'guardado' }, [estadoGuardado, botonBorrar]),
    confirmar
  ]));

  /* ---------- Dónde se sube ---------- */
  function paso(partes) { return h('li', {}, [h('span', {}, partes)]); }
  function negrita(t) { return h('b', { text: t }); }
  var nombreAula = 'Entrega y revisión docente: ' + entrega.titulo;
  main.appendChild(h('section', { class: 'donde', 'aria-labelledby': 'titulo-donde' }, [
    h('h2', { id: 'titulo-donde', text: 'Dónde se sube' }),
    h('ol', { class: 'pasos' }, [
      paso(['Entra al aula: ', h('a', { href: 'https://' + P.aula, target: '_blank', rel: 'noopener', text: P.aula }), '.']),
      paso(['Abre ', negrita('Módulo 1'), '.']),
      paso(['Entra en ', negrita('Tema ' + n + ' · ' + entrega.tema), '.']),
      paso(['Abre ', negrita('«' + nombreAula + '»'), '.']),
      paso(['Pulsa ', negrita('«Agregar entrega»'), '.']),
      paso(['Sube tu PDF o Word (una página).']),
      paso(['Pulsa ', negrita('«Guardar cambios»'), '.'])
    ]),
    h('figure', { class: 'captura' }, [
      h('a', { class: 'captura-marco', href: '../img/aula-entrega.jpg', target: '_blank', rel: 'noopener' }, [
        h('img', { src: '../img/aula-entrega.jpg', width: 1536, height: 639,
          alt: 'Página «Entrega y revisión docente» del aula, vista de estudiante: instrucciones de entrega y, debajo, ' +
            'el botón «Agregar entrega», marcado con un recuadro.' }),
        h('span', { class: 'marca-boton', 'aria-hidden': 'true' })
      ]),
      h('figcaption', { text: n === 1
        ? 'Así se ve en el aula. El botón «Agregar entrega» está bajo las instrucciones. Toca la imagen para verla en grande.'
        : 'En la imagen, la entrega del tema 1: la tuya tiene su propio título y el mismo botón «Agregar entrega». ' +
          'Toca la imagen para verla en grande.' })
    ])
  ]));

  /* ---------- Entre entregas ---------- */
  var anterior = P.entregas.filter(function (e) { return e.n === n - 1; })[0];
  var siguiente = P.entregas.filter(function (e) { return e.n === n + 1; })[0];
  main.appendChild(h('nav', { class: 'otras', 'aria-label': 'Otras entregas' }, [
    anterior ? h('a', { href: 'entrega-' + anterior.n + '.html', rel: 'prev' }, [h('span', { text: '← Entrega ' + anterior.n }), h('b', { text: anterior.titulo })]) : h('span'),
    siguiente ? h('a', { href: 'entrega-' + siguiente.n + '.html', rel: 'next', class: 'sig' }, [h('span', { text: 'Entrega ' + siguiente.n + ' →' }), h('b', { text: siguiente.titulo })]) : h('span')
  ]));

  /* ---------- Comportamiento ---------- */
  var campos = Array.prototype.slice.call(form.querySelectorAll('[data-clave]'));
  var areas = campos.filter(function (el) { return el.tagName === 'TEXTAREA'; });

  function leerCampos() {
    var c = {};
    campos.forEach(function (el) { c[el.getAttribute('data-clave')] = el.value; });
    return c;
  }
  function aplicar(valores) {
    campos.forEach(function (el) {
      var v = valores[el.getAttribute('data-clave')];
      if (typeof v !== 'string') return;
      el.value = v;
      if (el.tagName === 'SELECT' && el.value !== v) el.value = '';
    });
  }

  /* Los recuadros crecen con el texto, como en Word */
  function ajustar(t) {
    t.style.height = 'auto';
    t.style.height = (t.scrollHeight + t.offsetHeight - t.clientHeight) + 'px';
  }
  function ajustarTodo() { areas.forEach(ajustar); }
  areas.forEach(function (t) { t.classList.add('crece'); });

  function hora(ms) {
    var d = new Date(ms);
    return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function dia(ms) { return new Date(ms).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' }); }

  function guardar() {
    clearTimeout(temporizador);
    var c = leerCampos();
    var vacio = Object.keys(c).every(function (k) { return !c[k].trim(); });
    try {
      if (vacio) localStorage.removeItem(CLAVE);
      else localStorage.setItem(CLAVE, JSON.stringify({ version: 1, guardado: Date.now(), campos: c }));
      if (c.nombre.trim() || c.cargo.trim()) {
        localStorage.setItem(CLAVE_PERSONA, JSON.stringify({ nombre: c.nombre, cargo: c.cargo }));
      }
      estadoGuardado.textContent = vacio ? 'Se guarda en este navegador mientras escribes.' : 'Guardado en este navegador a las ' + hora(Date.now()) + '.';
      estadoGuardado.className = '';
    } catch (e) {
      estadoGuardado.textContent = 'Este navegador no deja guardar: descarga tu archivo antes de cerrar la página.';
      estadoGuardado.className = 'alerta';
    }
  }

  function actualizarPaginas() {
    clearTimeout(temporizadorPaginas);
    try {
      var total = F.paginas(D.construir(entrega, leerCampos(), P.cabecera));
      estadoPaginas.textContent = total <= 1 ? 'Con lo que llevas, el archivo ocupa una página.'
        : 'Con lo que llevas, el archivo ocupa ' + total + ' páginas. El aula pide una: acorta tus respuestas.';
      estadoPaginas.classList.toggle('alerta', total > 1);
    } catch (e) {
      estadoPaginas.textContent = '';
    }
  }

  var temporizador = 0, temporizadorPaginas = 0;
  form.addEventListener('input', function (e) {
    if (e.target.tagName === 'TEXTAREA') ajustar(e.target);
    clearTimeout(temporizador);
    temporizador = setTimeout(guardar, 400);
    clearTimeout(temporizadorPaginas);
    temporizadorPaginas = setTimeout(actualizarPaginas, 500);
  });
  form.addEventListener('change', function () { guardar(); actualizarPaginas(); });
  window.addEventListener('pagehide', guardar);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') guardar(); });
  var temporizadorAncho = 0;
  window.addEventListener('resize', function () { clearTimeout(temporizadorAncho); temporizadorAncho = setTimeout(ajustarTodo, 150); });

  function anunciar(texto, esError) {
    anuncio.textContent = '';
    anuncio.className = 'anuncio' + (esError ? ' alerta' : '');
    setTimeout(function () { anuncio.textContent = texto; }, 60);
  }

  function descargar(bytes, nombre, tipo) {
    var url = URL.createObjectURL(new Blob([bytes], { type: tipo }));
    var a = h('a', { href: url, download: nombre, hidden: true });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  function bajar(extension) {
    guardar();
    try {
      var c = leerCampos();
      var modelo = D.construir(entrega, c, P.cabecera);
      var nombre = D.nombreArchivo(entrega, c.nombre, extension);
      if (extension === 'docx') descargar(W.crear(modelo), nombre, W.TIPO);
      else descargar(F.crear(modelo), nombre, F.TIPO);
      anunciar('Listo: se descargó ' + nombre + '. Búscalo en la carpeta de descargas.');
    } catch (e) {
      if (window.console) console.error(e);
      anunciar('No se pudo crear el archivo. Prueba con otro navegador o usa la plantilla en blanco (Word).', true);
    }
  }
  botonWord.addEventListener('click', function () { bajar('docx'); });
  botonPdf.addEventListener('click', function () { bajar('pdf'); });

  function abrirConfirmacion(abrir) {
    confirmar.hidden = !abrir;
    botonBorrar.setAttribute('aria-expanded', String(abrir));
    if (abrir) borrarNo.focus();
  }
  botonBorrar.addEventListener('click', function () { abrirConfirmacion(confirmar.hidden); });
  borrarNo.addEventListener('click', function () { abrirConfirmacion(false); botonBorrar.focus(); });
  confirmar.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { abrirConfirmacion(false); botonBorrar.focus(); }
  });
  borrarSi.addEventListener('click', function () {
    clearTimeout(temporizador);
    campos.forEach(function (el) { el.value = ''; });
    try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE_PERSONA); } catch (e) { /* sin almacenamiento */ }
    abrirConfirmacion(false);
    ajustarTodo();
    actualizarPaginas();
    estadoGuardado.textContent = 'Se guarda en este navegador mientras escribes.';
    estadoGuardado.className = '';
    anunciar('Se borraron tus respuestas de la entrega ' + n + '.');
    document.getElementById(idDe('nombre')).focus();
  });

  /* ---------- Al abrir: recuperar lo guardado ---------- */
  var guardado = leerJSON(CLAVE);
  if (guardado && guardado.campos) {
    aplicar(guardado.campos);
    estadoGuardado.textContent = 'Recuperado: lo guardaste en este navegador el ' + dia(guardado.guardado) + ' a las ' + hora(guardado.guardado) + '.';
  } else {
    var persona = leerJSON(CLAVE_PERSONA);
    if (persona) aplicar({ nombre: persona.nombre || '', cargo: persona.cargo || '' });
    estadoGuardado.textContent = 'Se guarda en este navegador mientras escribes.';
  }
  ajustarTodo();
  actualizarPaginas();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarTodo);
})();
