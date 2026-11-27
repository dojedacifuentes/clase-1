/* =====================================================================
   MOTOR DE LA PRESENTACIÓN · navegación, reloj de la clase e interacciones
   Este archivo no se edita por clase. Lo que cambia va en index.html:
   las láminas y el bloque <script type="application/json" id="config-clase">.

   Teclas
     → ←  espacio  Av Pág  Re Pág   lámina (o paso) siguiente y anterior
     Inicio  Fin                    primera y última lámina
     O   todas las láminas          N   notas del relator
     F   pantalla completa          T   temporizador de la lámina
     P   pausar o reanudar el reloj de la clase      + −  ajustarlo 1 minuto
   En pantallas táctiles: deslizar a la izquierda o a la derecha.
   La dirección guarda la lámina (#12) para retomar o compartir.
   Con ?notas se abre la ventana del relator: dos ventanas de la misma
   clase se mueven juntas y comparten el reloj.
   ===================================================================== */
(function () {
  'use strict';

  const raiz = document.documentElement;
  const params = new URLSearchParams(location.search);
  const exportar = params.has('export');
  const vistaRelator = params.has('notas') && !exportar;
  if (exportar) raiz.classList.add('modo-export');
  if (vistaRelator) raiz.classList.add('vista-relator');

  const $ = (id) => document.getElementById(id);
  const crear = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const dos = (n) => String(n).padStart(2, '0');
  /* 754000 → «12:34»; con horas, «0:12:34» */
  function formato(ms, horas) {
    const s = Math.floor(Math.abs(ms) / 1000);
    if (!horas) return `${dos(Math.floor(s / 60))}:${dos(s % 60)}`;
    return `${Math.floor(s / 3600)}:${dos(Math.floor((s % 3600) / 60))}:${dos(s % 60)}`;
  }

  /* ---------- Configuración de la clase ---------- */
  const CONFIG = (() => {
    const base = { id: '', titulo: '', plan: [], pie: null };
    const nodo = $('config-clase');
    if (nodo) {
      try { Object.assign(base, JSON.parse(nodo.textContent)); }
      catch (e) { console.error('El bloque config-clase no es JSON válido.', e); }
    }
    if (!base.titulo) base.titulo = document.title;
    if (!base.id) base.id = location.pathname.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'clase';
    base.plan = (Array.isArray(base.plan) ? base.plan : []).filter((b) => b && b.bloque && Number(b.min) > 0);
    return base;
  })();
  const PLAN = CONFIG.plan;
  const BLOQUE = Object.fromEntries(PLAN.map((b) => [b.bloque, b]));
  const TOTAL_MIN = PLAN.reduce((a, b) => a + Number(b.min), 0);
  const TOTAL_MS = TOTAL_MIN * 60000;
  const CON_HORAS = TOTAL_MIN >= 100;

  /* ---------- Íconos del motor (Lucide, licencia ISC) ---------- */
  const ICONOS = {
    izq: '<path d="m15 18-6-6 6-6"/>',
    der: '<path d="m9 18 6-6-6-6"/>',
    rejilla: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    notas: '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>',
    max: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    min: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
    pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    reiniciar: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    ojo: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    reloj: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  };
  const ico = (k) => `<svg class="i" aria-hidden="true"><use href="#m-${k}"/></svg>`;
  document.body.insertAdjacentHTML('afterbegin',
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' +
    Object.entries(ICONOS).map(([k, v]) => `<symbol id="m-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('') +
    '</svg><div class="progreso" aria-hidden="true"><i id="barraProgreso"></i></div>');

  /* ---------- Interfaz: controles, reloj, índice, notas y ventana ---------- */
  document.body.insertAdjacentHTML('beforeend', `
<nav class="controles" id="controles" aria-label="Navegación de la presentación">
  <span class="parte" id="parteActual"></span>
  <button type="button" id="btnAnt" aria-label="Lámina anterior">${ico('izq')}</button>
  <span class="contador" aria-live="polite"><b id="nActual">1</b> / <span id="nTotal">1</span></span>
  <button type="button" id="btnSig" aria-label="Lámina siguiente">${ico('der')}</button>
  <button type="button" id="btnIndice" aria-label="Ver todas las láminas (tecla O)" title="Todas las láminas (O)">${ico('rejilla')}</button>
  <button type="button" id="btnNotas" aria-label="Notas del relator (tecla N)" title="Notas del relator (N)" aria-pressed="false">${ico('notas')}</button>
  <button type="button" id="btnPantalla" aria-label="Pantalla completa (tecla F)" title="Pantalla completa (F)">${ico('max')}</button>
</nav>
<aside class="reloj-clase" id="relojClase" aria-label="Reloj de la clase" hidden>
  <span class="rc-punto" aria-hidden="true"></span>
  <b class="rc-tiempo" id="rcTiempo">00:00</b>
  <span class="rc-de" id="rcDe"></span>
  <span class="rc-sep" aria-hidden="true"></span>
  <span class="rc-bloque" id="rcBloque"></span>
  <span class="rc-meta" id="rcMeta">parte al avanzar</span>
  <span class="rc-barra" id="rcLinea" aria-hidden="true"><i id="rcBarra"></i></span>
  <span class="rc-btns">
    <button type="button" id="rcMenos" aria-label="Restar un minuto al reloj (tecla menos)" title="Restar 1 minuto (−)">−1</button>
    <button type="button" id="rcMas" aria-label="Sumar un minuto al reloj (tecla más)" title="Sumar 1 minuto (+)">+1</button>
    <button type="button" id="rcPausa" aria-label="Iniciar, pausar o reanudar el reloj (tecla P)" title="Iniciar, pausar o reanudar (P)">${ico('play')}</button>
    <button type="button" id="rcReiniciar" aria-label="Reiniciar el reloj de la clase" title="Reiniciar el reloj">${ico('reiniciar')}</button>
  </span>
</aside>
<button type="button" class="cuenta-flotante" id="cuentaFlotante" hidden>${ico('reloj')}<span></span></button>
<div class="indice" id="indice" hidden role="dialog" aria-modal="true" aria-label="Todas las láminas">
  <div class="indice-cab"><h2>Todas las láminas</h2><button type="button" id="cerrarIndice" aria-label="Cerrar">${ico('x')}</button></div>
  <div class="indice-grid" id="indiceGrid"></div>
</div>
<aside class="panel-notas" id="panelNotas" hidden aria-live="polite"><p class="kicker">Notas del relator</p><div id="textoNotas"></div><p class="sigue" id="notasSigue"></p></aside>
<dialog class="popup" id="popup" aria-labelledby="popupTitulo">
  <button type="button" class="cerrar" id="popupCerrar" aria-label="Cerrar">${ico('x')}</button>
  <div id="popupCuerpo"></div>
</dialog>`);

  const slides = Array.from(document.querySelectorAll('.escenario > .slide'));
  const total = slides.length;
  const deck = $('deck') || document.querySelector('.deck');
  const barra = $('barraProgreso');
  const nActual = $('nActual');
  const parteActual = $('parteActual');
  const controles = $('controles');
  const indice = $('indice');
  const indiceGrid = $('indiceGrid');
  const panelNotas = $('panelNotas');
  const textoNotas = $('textoNotas');
  const notasSigue = $('notasSigue');
  const btnNotas = $('btnNotas');
  const btnSig = $('btnSig');
  const popup = $('popup');
  const popupCuerpo = $('popupCuerpo');
  const flotante = $('cuentaFlotante');
  const flujo = window.matchMedia('(max-width: 760px) and (orientation: portrait)');
  let actual = 0;
  let iniciada = false;

  $('nTotal').textContent = String(total);

  /* ---------- Lo que el motor completa en cada lámina ---------- */
  slides.forEach((s, n) => {
    s.setAttribute('role', 'group');
    s.setAttribute('aria-roledescription', 'lámina');
    s.setAttribute('aria-label', `${n + 1} de ${total}: ${s.dataset.titulo || ''}`);
    // color de la parte: lo dice el plan ("color": "p2"), salvo que la lámina traiga el suyo
    const b = BLOQUE[s.dataset.parte];
    if (b && b.color && !/(^|\s)p[1-4](\s|$)/.test(s.className)) s.classList.add(b.color);
  });

  // pie de lámina: se escribe una vez en la configuración; una lámina lo omite con data-pie="no"
  const SIN_PIE = '.portada, .foto-sola, .pregunta-sola, .gracias, .centrada';
  if (CONFIG.pie && (CONFIG.pie.texto || CONFIG.pie.logo)) {
    slides.forEach((s) => {
      if (s.dataset.pie === 'no' || s.querySelector(':scope > .pie')) return;
      if (s.matches(SIN_PIE) && s.dataset.pie !== 'si') return;
      const f = document.createElement('footer');
      f.className = 'pie no-pptx';
      if (CONFIG.pie.logo) {
        const im = document.createElement('img');
        im.src = CONFIG.pie.logo;
        im.alt = CONFIG.pie.alt || '';
        f.appendChild(im);
      }
      if (CONFIG.pie.texto) {
        const sp = document.createElement('span');
        sp.textContent = CONFIG.pie.texto;
        f.appendChild(sp);
      }
      s.insertBefore(f, s.querySelector(':scope > .notas'));
    });
  }

  // minutos escritos desde el plan: <span data-min="Parte 1 · …"></span> → «12 min»; data-min="total" → la clase entera;
  // data-min="Caso + Receso" → la suma de esos bloques (sirve para una estación de la ruta que junta varios)
  const minutosDe = (clave) => {
    if (clave === 'total') return TOTAL_MIN;
    const partes = clave.split(' + ').map((p) => p.trim());
    return partes.every((p) => BLOQUE[p]) ? partes.reduce((s, p) => s + Number(BLOQUE[p].min), 0) : null;
  };
  document.querySelectorAll('[data-min]').forEach((el) => {
    const min = minutosDe(el.dataset.min);
    if (min !== null) el.textContent = `${min} ${el.dataset.unidad || 'min'}`;
  });

  /* ---------- Escala del escenario de 1280 × 720 ---------- */
  function escalar() {
    const k = Math.min(deck.clientWidth / 1280, deck.clientHeight / 720);
    if (k > 0) raiz.style.setProperty('--k', k.toFixed(4));
  }

  function leerHash() {
    const n = parseInt(location.hash.replace('#', ''), 10);
    return Number.isFinite(n) ? n - 1 : 0;
  }

  /* ---------- Pasos: lo que aparece de a uno dentro de una lámina (class="paso") ---------- */
  const pasosDe = (s) => Array.from(s.querySelectorAll('.paso'));
  const vistosEn = (s) => s.querySelectorAll('.paso.visto').length;
  function ponerPasos(s, k) { pasosDe(s).forEach((p, i) => p.classList.toggle('visto', i < k)); }
  function pintarPasos() {
    const faltan = flujo.matches ? 0 : slides[actual].querySelectorAll('.paso:not(.visto)').length;
    if (faltan) btnSig.dataset.pasos = String(faltan); else delete btnSig.dataset.pasos;
  }

  /* ---------- Ventanas de la misma clase que se mueven juntas ---------- */
  let canal = null;
  try { if (!exportar && 'BroadcastChannel' in window) canal = new BroadcastChannel(`clase:${CONFIG.id}`); } catch (e) { canal = null; }
  function avisar() { if (canal) canal.postMessage({ n: actual, k: vistosEn(slides[actual]) }); }

  /* ---------- Ir a una lámina ---------- */
  function ir(n, { desdeHash = false, desplazar = true, pasos = 0, remoto = false } = {}) {
    n = Math.max(0, Math.min(total - 1, n));
    const cambio = iniciada && n !== actual;
    if (n !== actual || !iniciada) {
      reiniciarLamina(slides[n]);
      ponerPasos(slides[n], pasos === 'todos' ? Infinity : pasos);
    }
    if (iniciada && !exportar) tickReloj();
    iniciada = true;
    actual = n;
    if (!exportar) {
      if (cambio && !remoto && !reloj.iniciado && n > 0) arrancarReloj();
      marcarInicioBloque();
      pintarReloj();
    }
    const enFlujo = flujo.matches;
    slides.forEach((s, k) => {
      const activa = k === n;
      s.classList.toggle('activa', activa || enFlujo);
      s.classList.toggle('antes', k < n && !enFlujo);
      if (enFlujo) {
        s.removeAttribute('aria-hidden');
        s.inert = false;
      } else {
        s.setAttribute('aria-hidden', String(!activa));
        s.inert = !activa;
      }
    });
    nActual.textContent = String(n + 1);
    parteActual.textContent = slides[n].dataset.parte || '';
    if (!enFlujo) barra.style.width = `${((n + 1) / total) * 100}%`;
    document.title = `${slides[n].dataset.titulo || 'Lámina ' + (n + 1)} · ${CONFIG.titulo}`;
    if (!desdeHash && !exportar) history.replaceState(null, '', `#${n + 1}`);
    if (enFlujo && desplazar && desdeHash && n > 0) slides[n].scrollIntoView();
    cuentas.forEach((c) => { if (c.slide === slides[n] && c.terminada) c.avisada = true; });
    actualizarNotas();
    marcarIndice();
    pintarPasos();
    pintarFlotante();
    if (cambio && !remoto) avisar();
  }
  function avanzar() {
    if (!flujo.matches) {
      const p = slides[actual].querySelector('.paso:not(.visto)');
      if (p) { p.classList.add('visto'); pintarPasos(); avisar(); return; }
    }
    ir(actual + 1);
  }
  function retroceder() {
    if (!flujo.matches) {
      const v = slides[actual].querySelectorAll('.paso.visto');
      if (v.length) { v[v.length - 1].classList.remove('visto'); pintarPasos(); avisar(); return; }
    }
    if (actual > 0) ir(actual - 1, { pasos: 'todos' });
  }

  /* ---------- Teclado ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (popup.open) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const tecla = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!indice.hidden) {
      if (tecla === 'Escape' || tecla === 'o') { e.preventDefault(); cerrarIndice(); }
      return;
    }
    if (tecla === 'f') { pantallaCompleta(); return; }
    if (tecla === 'n') { alternarNotas(); return; }
    if (tecla === 't') { temporizadorDeLamina(); return; }
    if (!exportar && PLAN.length) {
      if (tecla === 'p') { alternarReloj(); return; }
      if (tecla === '+' || tecla === '-') { ajustarReloj(tecla === '+' ? 1 : -1); return; }
    }
    if (tecla === 'o') { abrirIndice(); return; }
    if (flujo.matches) return;
    const enControl = t && t.closest && t.closest('button, a');
    switch (tecla) {
      case 'ArrowRight': case 'PageDown': case 'ArrowDown': e.preventDefault(); avanzar(); break;
      case 'ArrowLeft': case 'PageUp': case 'ArrowUp': e.preventDefault(); retroceder(); break;
      case ' ': if (!enControl) { e.preventDefault(); if (e.shiftKey) retroceder(); else avanzar(); } break;
      case 'Home': e.preventDefault(); ir(0); break;
      case 'End': e.preventDefault(); ir(total - 1); break;
      default: break;
    }
  });

  /* ---------- Rueda del mouse (con pausa para no saltar láminas) ---------- */
  let bloqueoRueda = 0;
  deck.addEventListener('wheel', (e) => {
    if (flujo.matches || !indice.hidden || popup.open) return;
    if (Math.abs(e.deltaY) < 24 || Date.now() < bloqueoRueda) return;
    bloqueoRueda = Date.now() + 650;
    if (e.deltaY > 0) avanzar(); else retroceder();
  }, { passive: true });

  /* ---------- Deslizar en pantallas táctiles ---------- */
  let x0 = null;
  let y0 = null;
  deck.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { x0 = null; return; }
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', (e) => {
    if (x0 === null || flujo.matches) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { if (dx < 0) avanzar(); else retroceder(); }
  }, { passive: true });

  /* ---------- Controles que se esconden solos ---------- */
  let tOcultar;
  function mostrarControles() {
    controles.classList.remove('oculto');
    clearTimeout(tOcultar);
    tOcultar = setTimeout(() => {
      if (!controles.matches(':hover, :focus-within')) controles.classList.add('oculto');
    }, 2800);
  }
  document.addEventListener('mousemove', mostrarControles, { passive: true });
  document.addEventListener('touchstart', mostrarControles, { passive: true });
  document.addEventListener('keydown', mostrarControles);
  controles.addEventListener('mouseleave', mostrarControles);

  $('btnAnt').addEventListener('click', retroceder);
  btnSig.addEventListener('click', avanzar);
  $('btnIndice').addEventListener('click', abrirIndice);
  btnNotas.addEventListener('click', alternarNotas);
  $('btnPantalla').addEventListener('click', pantallaCompleta);

  /* ---------- Pantalla completa ---------- */
  function pantallaCompleta() {
    if (!document.fullscreenElement) {
      const p = raiz.requestFullscreen && raiz.requestFullscreen();
      if (p && p.catch) p.catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
  document.addEventListener('fullscreenchange', () => {
    $('btnPantalla').querySelector('use').setAttribute('href', document.fullscreenElement ? '#m-min' : '#m-max');
  });

  /* ---------- Notas del relator ---------- */
  function actualizarNotas() {
    if (panelNotas.hidden) return;
    const notas = slides[actual].querySelector('.notas');
    textoNotas.innerHTML = notas ? notas.innerHTML : '<p>Sin notas para esta lámina.</p>';
    const sig = slides[actual + 1];
    notasSigue.textContent = sig ? `Sigue: ${actual + 2} · ${sig.dataset.titulo || ''}` : 'Es la última lámina.';
  }
  function alternarNotas() {
    panelNotas.hidden = !panelNotas.hidden;
    btnNotas.setAttribute('aria-pressed', String(!panelNotas.hidden));
    actualizarNotas();
  }

  /* ---------- Todas las láminas ---------- */
  let indiceListo = false;
  function construirIndice() {
    const frag = document.createDocumentFragment();
    slides.forEach((s, n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mini';
      b.setAttribute('aria-label', `Ir a la lámina ${n + 1}: ${s.dataset.titulo || ''}`);
      const clon = document.createElement('div');
      clon.className = 'clon';
      clon.setAttribute('aria-hidden', 'true');
      const c = s.cloneNode(true);
      c.classList.add('activa');
      c.classList.remove('antes');
      c.removeAttribute('aria-hidden');
      c.inert = true;
      c.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      c.querySelectorAll('.notas').forEach((el) => el.remove());
      clon.appendChild(c);
      const rot = document.createElement('span');
      rot.className = 'rot';
      rot.textContent = `${n + 1} · ${s.dataset.titulo || ''}`;
      b.append(clon, rot);
      b.addEventListener('click', () => { cerrarIndice(); ir(n); });
      frag.appendChild(b);
    });
    indiceGrid.appendChild(frag);
    indiceListo = true;
  }
  function escalarMinis() {
    const m = indiceGrid.querySelector('.mini');
    if (m) indiceGrid.style.setProperty('--ks', (m.clientWidth / 1280).toFixed(4));
  }
  function marcarIndice() {
    if (!indiceListo) return;
    Array.from(indiceGrid.children).forEach((b, k) => b.classList.toggle('actual', k === actual));
  }
  function abrirIndice() {
    if (!indiceListo) construirIndice();
    indice.hidden = false;
    escalarMinis();
    marcarIndice();
    const a = indiceGrid.children[actual];
    if (a) { a.focus({ preventScroll: true }); a.scrollIntoView({ block: 'center' }); }
  }
  function cerrarIndice() {
    indice.hidden = true;
    $('btnIndice').focus({ preventScroll: true });
  }
  $('cerrarIndice').addEventListener('click', cerrarIndice);

  /* ---------- Contra el reloj ----------
     <article class="card contra-reloj" data-segundos="15"> … <div class="respuesta" hidden>…</div></article>
     Un clic en el reloj cuenta los segundos (para votar en el chat) y luego muestra la respuesta sola.
     Un clic durante la cuenta la muestra de inmediato. Con data-segundos="0" no hay cuenta: el botón
     dice «Ver respuesta» (o el texto de data-rotulo). Al volver a entrar a la lámina, todo se reinicia.
     Si adentro hay opciones (.opcion), un clic marca la que eligió el grupo y al revelar se destaca
     la que lleva data-correcta. */
  const relojes = new Map();
  const segundosDe = (c) => {
    const s = Number(c.dataset.segundos);
    return c.dataset.segundos !== undefined && Number.isFinite(s) && s >= 0 ? s : 15;
  };
  function rotuloTimer(c) {
    const s = segundosDe(c);
    return s > 0 ? `Iniciar ${s} s` : (c.dataset.rotulo || 'Ver respuesta');
  }
  document.querySelectorAll('.contra-reloj').forEach((c) => {
    const s = segundosDe(c);
    let pie = c.querySelector('.cr-pie');
    const resp = c.querySelector('.respuesta');
    if (!pie) {
      pie = document.createElement('div');
      pie.className = 'cr-pie';
      c.appendChild(pie);
      if (resp) pie.appendChild(resp);
    }
    if (resp) resp.hidden = true;
    if (!pie.querySelector('.timer')) {
      const b = crear(s > 0
        ? `<button class="timer" type="button"><span class="reloj" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="riel" cx="18" cy="18" r="15.5"/><circle class="aro" cx="18" cy="18" r="15.5"/></svg><b class="seg">${s}</b></span><span class="tl"></span></button>`
        : `<button class="timer sin-reloj" type="button">${ico('ojo')}<span class="tl"></span></button>`);
      pie.insertBefore(b, pie.firstChild);
    }
    const b = pie.querySelector('.timer');
    b.querySelector('.tl').textContent = rotuloTimer(c);
    b.setAttribute('aria-label', s > 0 ? `Iniciar ${s} segundos para votar; luego se muestra la respuesta` : rotuloTimer(c));
  });
  function detenerContra(c) { clearInterval(relojes.get(c)); relojes.delete(c); }
  function revelar(c) {
    detenerContra(c);
    c.classList.remove('corriendo');
    c.classList.add('revelada');
    const b = c.querySelector('.timer');
    const r = c.querySelector('.respuesta');
    if (b) b.hidden = true;
    if (r) r.hidden = false;
  }
  function iniciarContra(c) {
    if (c.classList.contains('corriendo')) { revelar(c); return; }
    if (c.classList.contains('revelada')) return;
    const totalSeg = segundosDe(c);
    if (totalSeg === 0) { revelar(c); return; }
    const b = c.querySelector('.timer');
    const seg = b.querySelector('.seg');
    const t0 = performance.now();
    c.classList.add('corriendo');
    b.querySelector('.tl').textContent = 'Votando… (clic: ver ya)';
    const tick = () => {
      const pasado = (performance.now() - t0) / 1000;
      if (seg) seg.textContent = String(Math.max(0, Math.ceil(totalSeg - pasado)));
      b.style.setProperty('--avance', Math.min(1, pasado / totalSeg).toFixed(3));
      if (pasado >= totalSeg) revelar(c);
    };
    tick();
    relojes.set(c, setInterval(tick, 100));
  }
  /* Al entrar a una lámina: sus contrarrelojes, votos y tarjetas vuelven al comienzo. */
  function reiniciarLamina(slide) {
    slide.querySelectorAll('.contra-reloj').forEach((c) => {
      detenerContra(c);
      c.classList.remove('corriendo', 'revelada');
      const r = c.querySelector('.respuesta');
      const b = c.querySelector('.timer');
      if (r) r.hidden = true;
      if (b) {
        b.hidden = false;
        b.style.removeProperty('--avance');
        const seg = b.querySelector('.seg');
        if (seg) seg.textContent = String(segundosDe(c));
        b.querySelector('.tl').textContent = rotuloTimer(c);
      }
      c.querySelectorAll('.opcion.elegida').forEach((o) => o.classList.remove('elegida'));
    });
    slide.querySelectorAll('.giro.girada').forEach((g) => { g.classList.remove('girada'); g.setAttribute('aria-pressed', 'false'); });
  }

  /* ---------- Cuenta regresiva de una actividad o de un receso ----------
     <div class="cuenta" data-minutos="20" data-rotulo="Tiempo de trabajo"></div>
     (o data-segundos="90", o data-bloque="Nombre del bloque" para tomar los minutos del plan;
     data-sonido avisa con tres tonos al terminar). El motor la arma sola. Sigue corriendo aunque
     se cambie de lámina: arriba a la izquierda queda un aviso con lo que falta. */
  const cuentas = [];
  let tCuentas = 0;
  let audio = null;
  document.querySelectorAll('.cuenta').forEach((el) => {
    const b = BLOQUE[el.dataset.bloque];
    let base = 5 * 60000;
    if (el.dataset.segundos !== undefined && Number(el.dataset.segundos) > 0) base = Number(el.dataset.segundos) * 1000;
    else if (el.dataset.minutos !== undefined && Number(el.dataset.minutos) > 0) base = Number(el.dataset.minutos) * 60000;
    else if (b) base = Number(b.min) * 60000;
    el.innerHTML = `
      <p class="cuenta-et"></p>
      <p class="cuenta-num no-pptx" role="timer" aria-live="off"></p>
      <div class="cuenta-barra no-pptx" aria-hidden="true"><i></i></div>
      <div class="cuenta-btns solo-web no-pptx">
        <button type="button" data-cuenta="menos" aria-label="Restar un minuto" title="Restar 1 minuto">−1</button>
        <button type="button" class="principal" data-cuenta="alternar">${ico('play')}<span>Iniciar</span></button>
        <button type="button" data-cuenta="mas" aria-label="Sumar un minuto" title="Sumar 1 minuto">+1</button>
        <button type="button" data-cuenta="reiniciar" aria-label="Reiniciar la cuenta" title="Reiniciar">${ico('reiniciar')}</button>
      </div>`;
    const c = { el, slide: el.closest('.slide'), base, totalMs: base, restoMs: base, fin: 0, corriendo: false, empezada: false, terminada: false, avisada: false,
                rotulo: el.dataset.rotulo || 'Tiempo', horas: base >= 100 * 60000 };
    el._cuenta = c;
    cuentas.push(c);
    pintarCuenta(c);
  });
  function restoDe(c) { return c.corriendo ? Math.max(0, c.fin - Date.now()) : c.restoMs; }
  /* queda poco: el último 20 % del tiempo, con un máximo de un minuto y un mínimo de diez segundos */
  function enAlerta(c, resto) { return !c.terminada && resto > 0 && resto <= Math.max(10000, Math.min(60000, c.base * 0.2)); }
  function pintarCuenta(c) {
    const resto = restoDe(c);
    const txt = formato(Math.ceil(resto / 1000) * 1000, c.horas);
    const num = c.el.querySelector('.cuenta-num');
    if (num.dataset.t !== txt) {
      num.dataset.t = txt;
      num.innerHTML = txt.split('').map((ch) => (ch === ':' ? '<span class="s">:</span>' : `<span class="d">${ch}</span>`)).join('');
    }
    c.el.style.setProperty('--avance', (1 - Math.min(1, resto / c.totalMs)).toFixed(4));
    c.el.classList.toggle('corriendo', c.corriendo);
    c.el.classList.toggle('alerta', enAlerta(c, resto));
    c.el.classList.toggle('terminada', c.terminada);
    c.el.querySelector('.cuenta-et').textContent = c.terminada ? '¡Tiempo!' : c.rotulo;
    const b = c.el.querySelector('[data-cuenta="alternar"]');
    b.querySelector('use').setAttribute('href', c.terminada ? '#m-reiniciar' : c.corriendo ? '#m-pause' : '#m-play');
    b.querySelector('span').textContent = c.terminada ? 'Reiniciar' : c.corriendo ? 'Pausar' : (c.empezada ? 'Reanudar' : 'Iniciar');
  }
  function pintarFlotante() {
    if (!flotante) return;
    const fuera = (c) => c.slide !== slides[actual];
    const c = cuentas.find((x) => x.corriendo && fuera(x)) || cuentas.find((x) => x.terminada && !x.avisada && fuera(x));
    if (!c || flujo.matches || exportar) { flotante.hidden = true; return; }
    const resto = restoDe(c);
    flotante.hidden = false;
    flotante._cuenta = c;
    flotante.querySelector('span').textContent = c.terminada ? '¡Tiempo!' : formato(Math.ceil(resto / 1000) * 1000, c.horas);
    flotante.classList.toggle('alerta', enAlerta(c, resto));
    flotante.classList.toggle('terminada', c.terminada);
    flotante.setAttribute('aria-label', `Cuenta regresiva: ir a la lámina ${slides.indexOf(c.slide) + 1}`);
  }
  function sonar(c) {
    if (!audio || !c.el.hasAttribute('data-sonido')) return;
    try {
      [0, 0.32, 0.64].forEach((t, k) => {
        const o = audio.createOscillator();
        const g = audio.createGain();
        const t0 = audio.currentTime + t;
        o.type = 'sine';
        o.frequency.value = k === 2 ? 1175 : 880;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
        o.connect(g);
        g.connect(audio.destination);
        o.start(t0);
        o.stop(t0 + 0.28);
      });
    } catch (e) { /* sin sonido */ }
  }
  function tickCuentas() {
    let alguna = false;
    cuentas.forEach((c) => {
      if (!c.corriendo) return;
      if (Date.now() >= c.fin) {
        c.corriendo = false;
        c.terminada = true;
        c.restoMs = 0;
        c.avisada = c.slide === slides[actual];
        sonar(c);
      } else alguna = true;
      pintarCuenta(c);
    });
    pintarFlotante();
    if (!alguna) { clearInterval(tCuentas); tCuentas = 0; }
  }
  function reiniciarCuenta(c) {
    c.corriendo = false;
    c.empezada = false;
    c.terminada = false;
    c.avisada = false;
    c.totalMs = c.base;
    c.restoMs = c.base;
    pintarCuenta(c);
    pintarFlotante();
  }
  function alternarCuenta(c) {
    if (c.terminada) { reiniciarCuenta(c); return; }
    if (c.corriendo) {
      c.restoMs = restoDe(c);
      c.corriendo = false;
    } else {
      if (c.restoMs <= 0) { c.restoMs = c.base; c.totalMs = c.base; }
      c.fin = Date.now() + c.restoMs;
      c.corriendo = true;
      c.empezada = true;
      if (c.el.hasAttribute('data-sonido')) {
        try {
          audio = audio || new (window.AudioContext || window.webkitAudioContext)();
          if (audio.state === 'suspended') audio.resume();
        } catch (e) { audio = null; }
      }
      if (!tCuentas) tCuentas = setInterval(tickCuentas, 250);
    }
    pintarCuenta(c);
    pintarFlotante();
  }
  function ajustarCuenta(c, min) {
    const resto = Math.max(0, restoDe(c) + min * 60000);
    if (resto === 0) return;
    c.terminada = false;
    c.avisada = false;
    if (c.corriendo) c.fin = Date.now() + resto; else c.restoMs = resto;
    c.totalMs = Math.max(c.totalMs, resto);
    pintarCuenta(c);
    pintarFlotante();
  }
  if (flotante) flotante.addEventListener('click', () => { if (flotante._cuenta) ir(slides.indexOf(flotante._cuenta.slide)); });

  /* Tecla T: maneja el temporizador de la lámina en pantalla sin usar el mouse. */
  function temporizadorDeLamina() {
    const s = slides[actual];
    const el = s.querySelector('.cuenta');
    if (el && el._cuenta) { alternarCuenta(el._cuenta); return; }
    const c = s.querySelector('.contra-reloj.corriendo') || s.querySelector('.contra-reloj:not(.revelada)');
    if (c) iniciarContra(c);
  }

  /* ---------- Clics: temporizadores, opciones, tarjetas que giran y ventanas ---------- */
  let origenPopup = null;
  function abrirPopup(id, origen) {
    const t = document.getElementById(`pop-${id}`);
    if (!t) return;
    popupCuerpo.replaceChildren(t.content.cloneNode(true));
    origenPopup = origen || null;
    if (typeof popup.showModal === 'function') popup.showModal();
    else popup.setAttribute('open', '');
  }
  document.addEventListener('click', (e) => {
    const tm = e.target.closest('.contra-reloj .timer');
    if (tm) { iniciarContra(tm.closest('.contra-reloj')); return; }
    const bc = e.target.closest('[data-cuenta]');
    if (bc) {
      const c = bc.closest('.cuenta')._cuenta;
      const accion = bc.dataset.cuenta;
      if (accion === 'alternar') alternarCuenta(c);
      else if (accion === 'reiniciar') reiniciarCuenta(c);
      else ajustarCuenta(c, accion === 'mas' ? 1 : -1);
      return;
    }
    const op = e.target.closest('.opcion');
    if (op) {
      const tarjeta = op.closest('.contra-reloj');
      if (tarjeta && tarjeta.classList.contains('revelada')) return;
      const grupo = op.closest('.opciones') || op.parentElement;
      grupo.querySelectorAll('.opcion').forEach((x) => x.classList.toggle('elegida', x === op && !op.classList.contains('elegida')));
      return;
    }
    const g = e.target.closest('.giro');
    if (g) { g.setAttribute('aria-pressed', String(g.classList.toggle('girada'))); return; }
    const b = e.target.closest('[data-popup]');
    if (b) abrirPopup(b.dataset.popup, b);
  });
  document.querySelectorAll('.giro').forEach((g) => g.setAttribute('aria-pressed', 'false'));
  $('popupCerrar').addEventListener('click', () => popup.close());
  popup.addEventListener('click', (e) => {
    const r = popup.getBoundingClientRect();
    const fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (fuera && e.target === popup) popup.close();
  });
  popup.addEventListener('close', () => { if (origenPopup) origenPopup.focus({ preventScroll: true }); });

  /* ---------- Progreso con scroll en el celular ---------- */
  function progresoScroll() {
    if (!flujo.matches) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    barra.style.width = `${max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0}%`;
  }
  window.addEventListener('scroll', progresoScroll, { passive: true });

  /* ---------- Reloj de la clase (solo en la web) ----------
     Un único reloj continuo para toda la clase: no se reinicia al cambiar de lámina ni de bloque.
     Al lado, cuánto queda del tiempo previsto para el bloque en pantalla, contado desde que se entró
     a ese bloque. Los bloques y sus minutos salen del plan de la configuración; cada lámina dice a
     qué bloque pertenece con data-parte. Parte al avanzar desde la portada (o con ▶ / tecla P).
     Se ajusta con −1 / +1 (teclas − y +), se pausa con P y se reinicia con ↺. Sigue contando aunque
     se recargue la página, y dos ventanas de la misma clase lo comparten. */
  const CLAVE_RELOJ = `reloj-clase:${CONFIG.id}`;
  const HUECO_MAX = 10 * 60 * 1000;   // si la página estuvo cerrada más de 10 minutos, ese rato no se cuenta
  const rc = {
    el: $('relojClase'), bloque: $('rcBloque'), tiempo: $('rcTiempo'), meta: $('rcMeta'),
    barra: $('rcBarra'), linea: $('rcLinea'), pausa: $('rcPausa'),
  };
  const hayReloj = PLAN.length > 0 && !exportar;
  const relojVacio = () => ({ iniciado: false, corriendo: false, ms: 0, ultimo: 0, inicios: {} });
  const leerReloj = (texto) => {
    try {
      const d = JSON.parse(texto || 'null');
      if (d && typeof d === 'object' && typeof d.ms === 'number') return Object.assign(relojVacio(), d);
    } catch (e) { /* sin almacenamiento */ }
    return null;
  };
  let reloj = relojVacio();
  if (hayReloj) {
    try { reloj = leerReloj(localStorage.getItem(CLAVE_RELOJ)) || relojVacio(); } catch (e) { /* modo privado */ }
    rc.el.hidden = false;
    $('rcDe').textContent = `/ ${formato(TOTAL_MS, CON_HORAS)}`;
    // marcas del plan en la línea de tiempo (fin de cada bloque)
    let acumulado = 0;
    PLAN.slice(0, -1).forEach((b) => {
      acumulado += Number(b.min);
      const s = document.createElement('s');
      s.style.left = `${(acumulado * 60000 / TOTAL_MS) * 100}%`;
      rc.linea.appendChild(s);
    });
  }
  function guardarReloj() {
    if (!hayReloj) return;
    try { localStorage.setItem(CLAVE_RELOJ, JSON.stringify(reloj)); } catch (e) { /* modo privado */ }
  }
  const bloqueActual = () => slides[actual].dataset.parte || (PLAN[0] ? PLAN[0].bloque : '');
  function marcarInicioBloque() {
    const b = bloqueActual();
    if (reloj.iniciado && !(b in reloj.inicios)) reloj.inicios[b] = reloj.ms;
  }
  function tickReloj() {
    const ahora = Date.now();
    if (reloj.corriendo && reloj.ultimo) {
      const hueco = ahora - reloj.ultimo;
      if (hueco > 0 && hueco <= HUECO_MAX) reloj.ms += hueco;
    }
    reloj.ultimo = ahora;
  }
  function pintarReloj() {
    if (!hayReloj) return;
    const nombre = bloqueActual();
    const b = BLOQUE[nombre] || { min: 0 };
    const plan = Number(b.min) * 60000;
    const usado = reloj.iniciado ? reloj.ms - (nombre in reloj.inicios ? reloj.inicios[nombre] : reloj.ms) : 0;
    const resto = plan - usado;
    const tipo = b.tipo || '';
    const esActividad = tipo === 'actividad';
    rc.el.classList.toggle('corriendo', reloj.corriendo);
    rc.el.classList.toggle('pausado', reloj.iniciado && !reloj.corriendo);
    rc.el.classList.toggle('actividad', esActividad);
    rc.el.classList.toggle('receso', tipo === 'receso');
    rc.el.classList.toggle('alerta', reloj.iniciado && plan > 0 && resto > 0 && resto <= plan * 0.2);
    rc.el.classList.toggle('excedido', reloj.iniciado && plan > 0 && resto <= 0);
    rc.tiempo.textContent = formato(reloj.ms, CON_HORAS);
    rc.bloque.textContent = `${b.corto || nombre} · ~${b.min} min${reloj.iniciado && !reloj.corriendo ? ' · en pausa' : ''}`;
    if (!reloj.iniciado) rc.meta.textContent = 'parte al avanzar';
    else if (!plan) rc.meta.textContent = '';
    else if (resto > 0) rc.meta.textContent = `quedan ${formato(resto, resto >= 100 * 60000)}`;
    else if (esActividad) rc.meta.textContent = `¡Tiempo! +${formato(-resto)}`;
    else if (tipo === 'receso') rc.meta.textContent = `volvemos · +${formato(-resto)}`;
    else rc.meta.textContent = `+${formato(-resto)} sobre lo previsto`;
    rc.barra.style.width = `${Math.min(100, (reloj.ms / TOTAL_MS) * 100)}%`;
    rc.pausa.querySelector('use').setAttribute('href', reloj.corriendo ? '#m-pause' : '#m-play');
    rc.pausa.setAttribute('aria-label', reloj.corriendo ? 'Pausar el reloj (tecla P)' : 'Iniciar o reanudar el reloj (tecla P)');
  }
  function arrancarReloj() {
    if (!hayReloj) return;
    reloj.iniciado = true;
    reloj.corriendo = true;
    reloj.ultimo = Date.now();
    marcarInicioBloque();
    guardarReloj();
    pintarReloj();
  }
  function alternarReloj() {
    if (!hayReloj) return;
    tickReloj();
    if (reloj.corriendo) reloj.corriendo = false;
    else { reloj.iniciado = true; reloj.corriendo = true; reloj.ultimo = Date.now(); marcarInicioBloque(); }
    guardarReloj();
    pintarReloj();
  }
  function ajustarReloj(min) {
    if (!hayReloj) return;
    tickReloj();
    reloj.iniciado = true;
    marcarInicioBloque();
    reloj.ms = Math.max(0, reloj.ms + min * 60000);
    guardarReloj();
    pintarReloj();
  }
  function reiniciarReloj() {
    if (!window.confirm('¿Reiniciar el reloj de la clase? Vuelve a 00:00.')) return;
    reloj = relojVacio();
    guardarReloj();
    pintarReloj();
  }
  if (hayReloj) {
    rc.pausa.addEventListener('click', alternarReloj);
    $('rcMenos').addEventListener('click', () => ajustarReloj(-1));
    $('rcMas').addEventListener('click', () => ajustarReloj(1));
    $('rcReiniciar').addEventListener('click', reiniciarReloj);
    setInterval(() => { tickReloj(); pintarReloj(); guardarReloj(); }, 1000);
    window.addEventListener('pagehide', () => { tickReloj(); guardarReloj(); });
    // otra ventana de la misma clase pausó, ajustó o reinició el reloj
    window.addEventListener('storage', (e) => {
      if (e.key !== CLAVE_RELOJ) return;
      reloj = leerReloj(e.newValue) || relojVacio();
      pintarReloj();
    });
  }

  /* ---------- Inicio ---------- */
  window.addEventListener('resize', () => { escalar(); if (!indice.hidden) escalarMinis(); progresoScroll(); });
  window.addEventListener('hashchange', () => { const n = leerHash(); if (n !== actual) ir(n, { desdeHash: true }); });
  const alCambiarFlujo = () => { ir(actual, { desplazar: false }); progresoScroll(); };
  if (flujo.addEventListener) flujo.addEventListener('change', alCambiarFlujo);
  else if (flujo.addListener) flujo.addListener(alCambiarFlujo);

  if (vistaRelator) { panelNotas.hidden = false; btnNotas.setAttribute('aria-pressed', 'true'); }
  escalar();
  ir(leerHash(), { desdeHash: true });
  progresoScroll();
  if (!exportar) mostrarControles();

  if (canal) {
    canal.onmessage = (e) => {
      const d = e.data || {};
      if (d.pide) { avisar(); return; }
      if (typeof d.n !== 'number') return;
      if (d.n !== actual) ir(d.n, { remoto: true, pasos: d.k || 0 });
      else { ponerPasos(slides[actual], d.k || 0); pintarPasos(); }
    };
    canal.postMessage({ pide: true });   // una ventana recién abierta se pone en la lámina de las demás
  }

  // Para las herramientas (revisar.py y exportar.py).
  window.presentacion = { ir: (n) => ir(n, { desdeHash: true, pasos: 'todos', remoto: true }), total, config: CONFIG };
})();
