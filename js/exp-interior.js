/* =====================================================================
   EXPERIENCIA · Viaje al interior (tema 1, lámina 24 «¿Cómo funciona?»)
   Un modelo de lenguaje de verdad, diminuto: el mini-GPT del simulador
   (js/vendor/minigpt/modelo.js y pesos.js, copiados sin cambios de
   simulador-red-neuronal/maquina). Arquitectura de GPT-2 a escala de
   juguete: 2 bloques, 2 cabezales, 64 neuronas por bloque, contexto de 12
   fichas, 7.232 parámetros. Aprendió nombres en español y predice la letra
   que sigue (28 símbolos: a–z, ñ y «·», que marca el inicio y el fin).

   Cálculo real del modelo: las probabilidades de la derecha, los 16
   números de cada letra, las luces de las 64 neuronas de cada bloque y el
   histograma de salida salen de forward(). El sorteo de cada letra es al
   azar (crypto.getRandomValues) con esas mismas probabilidades, sin
   temperatura. Esquema: las cajas, las flechas y el pulso que las recorre.
   La lista de nombres (js/vendor/minigpt/nombres.js) usa el filtro de
   cargar() de entrenar.py.

   Teclas en la lámina: Enter revelar · L una letra · G generar un nombre ·
   R volver al comienzo. Con el foco en el campo de texto las letras
   escriben; ahí Enter revela y Esc sale del campo.
   ===================================================================== */
(function () {
  'use strict';

  const COMIENZOS = ['mari', 'cata', 'fran', 'jo'];
  const MAX_LETRAS = 11;   // el modelo lee 12 fichas: el inicio y hasta 11 letras
  const MAX_COMIENZO = 10; // lo que se escribe en el campo: siempre cabe al menos una letra del modelo
  const TOP = 8;           // filas de la derecha
  // Tiempos del pulso que recorre el esquema (ms desde que parte). Con movimiento reducido no hay pulso.
  const RITMO = { b1: 170, b2: 340, sal: 510, marca: 830, letra: 1020, sigue: 1260 };
  const QUIETO = { b1: 0, b2: 0, sal: 0, marca: 0, letra: 0, sigue: 700 };

  const coma = (x, d = 1) => x.toFixed(d).replace('.', ',');
  const pct = (x) => (x > 0 && x < 0.0005 ? '<0,1 %' : `${coma(x * 100)} %`);
  const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const ico = (id) => `<svg class="i" aria-hidden="true"><use href="#${id}"/></svg>`;

  function azar() {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] / 4294967296;
  }
  /* Solo letras del vocabulario del modelo: minúsculas, sin tildes (la ñ se queda), hasta 10 */
  function limpiar(txt) {
    return Array.from(String(txt).toLowerCase())
      .map((c) => (c === 'ñ' ? c : c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))
      .join('').replace(/[^a-zñ]/g, '').slice(0, MAX_COMIENZO);
  }

  /* ---------- El modelo: se carga la primera vez que la lámina queda a la vista ---------- */
  let promesa = null;
  function cargarModelo() {
    promesa = promesa || Promise.all([
      import('./vendor/minigpt/modelo.js'),
      import('./vendor/minigpt/pesos.js'),
      import('./vendor/minigpt/nombres.js'),
    ]).then(([m, pesos, lista]) => {
      // escala de color de los 16 números de entrada: el mayor |letra + posición| de la tabla aprendida
      const W = pesos.W;
      let maxEmb = 0;
      W.wte.forEach((fila) => W.wpe.forEach((pos) => fila.forEach((v, d) => { maxEmb = Math.max(maxEmb, Math.abs(v + pos[d])); })));
      return { m, lista: new Set(lista.NOMBRES), totalNombres: lista.NOMBRES.length, maxEmb };
    });
    return promesa;
  }

  /* Una pasada real del modelo: probabilidades de la letra siguiente y lo que pasó adentro */
  function pasada(M, texto) {
    const ids = [0, ...Array.from(texto).map(M.m.tokenOf)];
    const tr = M.m.pass(ids);
    const p = M.m.probsOf(tr.logits, 1);
    const orden = Array.from(p.keys()).sort((a, b) => p[b] - p[a]);
    const pos = tr.n - 1;
    return { texto, ids, p, orden, emb: tr.stream[0], act: tr.blocks.map((B) => B.act[pos]) };
  }

  function plantilla() {
    const filas = Array.from({ length: TOP + 1 }, (_, k) => `<li class="vi-fila${k === TOP ? ' extra' : ''}">
          <span class="vi-sim"></span><span class="vi-pista"><i></i></span><span class="vi-pct lectura"></span></li>`).join('');
    return `
<div class="vi">
  <div class="inst vi-entrada">
    <div class="vi-comienzo">
      <p class="inst-et">Comienzo del nombre</p>
      <div class="vi-chips" role="group" aria-label="Comienzos de nombre">
        ${COMIENZOS.map((c) => `<button type="button" class="btn-inst vi-chip" data-c="${c}" disabled>${c}</button>`).join('')}
      </div>
      <input class="vi-campo" type="text" maxlength="${MAX_COMIENZO}" autocomplete="off" autocapitalize="off" spellcheck="false"
        placeholder="u otro comienzo" aria-label="Escribe el comienzo de un nombre" disabled>
    </div>
    <div class="vi-palabra" role="img" aria-label=""></div>
    <p class="vi-estado" aria-live="polite"><b>Cargando el modelo…</b><span></span></p>
    <div class="vi-acciones">
      <button type="button" class="btn-inst vi-revelar" disabled>Revelar <kbd>Enter</kbd></button>
      <button type="button" class="btn-inst vi-letra" disabled>Una letra <kbd>L</kbd></button>
      <button type="button" class="btn-inst vi-generar" disabled>Generar un nombre <kbd>G</kbd></button>
      <button type="button" class="btn-inst vi-volver" disabled aria-label="Volver al comienzo" title="Volver al comienzo">↺ <kbd>R</kbd></button>
    </div>
  </div>

  <div class="inst vi-interior">
    <div class="vi-int-cab">
      <p class="inst-et">Por dentro</p>
      <span class="vi-rotulo esquema">Esquema</span>
      <p class="vi-leyenda">Luces: valores reales del modelo (<i class="mas"></i>positivo, <i class="menos"></i>negativo)</p>
    </div>
    <div class="vi-tren">
      <div class="vi-est" data-e="0"><p class="vi-est-t">Letras</p><div class="vi-fichitas"></div><div class="vi-numeros"></div><p class="vi-est-c">16 números por letra</p></div>
      <i class="vi-flecha" data-f="1" aria-hidden="true"></i>
      <div class="vi-est apagada" data-e="1"><p class="vi-est-t">Bloque 1</p><div class="vi-luces"></div><p class="vi-est-c">64 neuronas</p></div>
      <i class="vi-flecha" data-f="2" aria-hidden="true"></i>
      <div class="vi-est apagada" data-e="2"><p class="vi-est-t">Bloque 2</p><div class="vi-luces"></div><p class="vi-est-c">64 neuronas</p></div>
      <i class="vi-flecha" data-f="3" aria-hidden="true"></i>
      <div class="vi-est apagada" data-e="3"><p class="vi-est-t">Salida</p><div class="vi-hist28"><b class="vi-hist28-q" aria-hidden="true">?</b></div><p class="vi-est-c">28 probabilidades</p></div>
    </div>
  </div>

  <div class="inst vi-salida oculta">
    <div class="vi-sal-cab"><p class="inst-et">Letra siguiente</p><span class="vi-rotulo real">Cálculo real del modelo</span></div>
    <p class="vi-contexto"></p>
    <div class="vi-cuerpo">
      <ol class="vi-lista">${filas}</ol>
      <div class="vi-tapa"><div class="chat">${ico('i-message-circle')}<span>¿Qué letra sigue? Escríbela en el chat</span></div></div>
    </div>
    <div class="vi-hist">
      <p class="inst-et">Nombres que salieron <span class="vi-cuenta lectura"></span></p>
      <div class="vi-hist-lista"><span class="vi-hist-vacio">Aún ninguno: prueba con «Generar un nombre».</span></div>
    </div>
  </div>
</div>
<p class="vi-pie"><b>Modelo real y diminuto:</b> <span class="vi-n-par">7.232</span> parámetros, entrenado con una lista de <span class="vi-n-nom">1.357</span> nombres. Gemini o ChatGPT usan la misma idea a una escala muchísimo mayor y con fragmentos de palabras en vez de letras.</p>`;
  }

  Experiencias.registrar('interior', {
    montar(el, ctx) {
      el.insertAdjacentHTML('beforeend', plantilla());
      const $ = (s) => el.querySelector(s);
      const raiz = $('.vi');
      const campo = $('.vi-campo');
      const chips = Array.from(el.querySelectorAll('.vi-chip'));
      const palabra = $('.vi-palabra');
      const estadoEl = $('.vi-estado');
      const salida = $('.vi-salida');
      const contextoEl = $('.vi-contexto');
      const filas = Array.from(el.querySelectorAll('.vi-fila'));
      const estaciones = Array.from(el.querySelectorAll('.vi-est'));
      const flechas = Array.from(el.querySelectorAll('.vi-flecha'));
      const fichitas = $('.vi-fichitas');
      const numeros = $('.vi-numeros');
      const luces = Array.from(el.querySelectorAll('.vi-luces')).map((g) => {
        g.innerHTML = '<i></i>'.repeat(64);
        return Array.from(g.children);
      });
      const hist28 = $('.vi-hist28');
      hist28.insertAdjacentHTML('beforeend', '<i></i>'.repeat(28));
      const barras28 = Array.from(hist28.querySelectorAll('i'));
      const histLista = $('.vi-hist-lista');
      const cuenta = $('.vi-cuenta');
      const btn = {
        revelar: $('.vi-revelar'), letra: $('.vi-letra'), generar: $('.vi-generar'), volver: $('.vi-volver'),
      };
      ctx.aislar(raiz);

      const st = {
        M: null, prefijo: 'mari', texto: 'mari', contexto: null, visible: false, elegida: -1,
        terminado: false, finPorModelo: false, ocupado: false, corriendo: false, hist: [], serie: 0, timers: [],
      };
      ctx.st = st;
      const ritmo = () => (ctx.reducido() ? QUIETO : RITMO);

      /* ---------- Tiempos: todo lo programado se cancela junto ---------- */
      function plan(pasos) {
        const id = ++st.serie;
        pasos.forEach(([ms, fn]) => {
          if (ms <= 0) fn();
          else st.timers.push(setTimeout(() => { if (id === st.serie) fn(); }, ms));
        });
      }
      function cancelar() {
        st.serie += 1;
        st.timers.forEach(clearTimeout);
        st.timers = [];
        st.ocupado = false;
        st.corriendo = false;
        estaciones.forEach((e) => e.classList.remove('pulso'));
        flechas.forEach((f) => f.classList.remove('pulso'));
      }

      /* ---------- Pintar ---------- */
      /* nueva: 'letra' (la última letra entra con un salto), 'fin' (entra el «fin») o nada */
      function pintarPalabra(nueva) {
        const letras = Array.from(st.texto);
        const nPre = st.prefijo.length;
        const hueco = !st.terminado && letras.length < MAX_LETRAS;
        const fin = st.terminado && st.finPorModelo;
        const n = Math.max(1, letras.length + (hueco ? 1 : 0));
        const ancho = palabra.clientWidth || 600;
        const tam = Math.max(30, Math.min(54, Math.floor((ancho - (fin ? 66 : 0) - (n - 1) * 6) / n)));
        palabra.style.setProperty('--tam', `${tam}px`);
        palabra.innerHTML = letras.map((c, i) =>
          `<span class="vi-ficha${i >= nPre ? ' gen' : ''}${nueva === 'letra' && i === letras.length - 1 ? ' nueva' : ''}">${c}</span>`).join('')
          + (hueco ? '<span class="vi-ficha hueco">?</span>' : '')
          + (fin ? `<span class="vi-fin${nueva === 'fin' ? ' nueva' : ''}">fin</span>` : '')
          + (st.terminado && !letras.length ? '<span class="vi-ficha vacia">—</span>' : '');
        palabra.setAttribute('aria-label', st.terminado
          ? `Nombre generado: ${st.texto || 'ninguna letra'}`
          : `Comienzo: ${st.texto || 'vacío'}; falta la letra que sigue`);
      }

      function estado(tipo, a, b = '') {
        estadoEl.className = `vi-estado${tipo ? ` ${tipo}` : ''}`;
        estadoEl.innerHTML = `<b>${a}</b><span>${b}</span>`;
      }
      const nombreSim = (s) => (s === 0 ? 'fin del nombre' : `«${st.M.m.VOCAB[s]}»`);

      function pintarBarras() {
        const c = st.contexto;
        const ver = st.visible;
        salida.classList.toggle('oculta', !ver);
        if (ver) contextoEl.innerHTML = c.texto ? `Después de <b>«${c.texto}»</b>` : 'Para la <b>primera letra</b>';
        else contextoEl.innerHTML = st.texto ? `¿Qué sigue después de <b>«${st.texto}»</b>?` : '¿Con qué <b>letra empieza</b>?';
        const rango = st.elegida >= 0 ? c.orden.indexOf(st.elegida) : -1;
        filas.forEach((f, k) => {
          const sim = f.querySelector('.vi-sim');
          const pc = f.querySelector('.vi-pct');
          const extra = k === TOP;
          if (!ver || (extra && rango < TOP)) {
            f.className = `vi-fila${extra ? ' extra vacia' : ''}`;
            f.style.setProperty('--w', '0%');
            sim.innerHTML = extra ? '' : '<b class="vi-letra-t">?</b>';
            pc.textContent = '';
            return;
          }
          const s = extra ? st.elegida : c.orden[k];
          const p = c.p[s];
          f.className = `vi-fila${extra ? ' extra' : ''}${k === 0 ? ' top' : ''}${s === st.elegida ? ' sale' : ''}${s === 0 ? ' fin' : ''}`;
          f.style.setProperty('--w', `${(p * 100).toFixed(2)}%`);
          f.style.setProperty('--k', String(k));
          sim.innerHTML = (s === 0 ? '<b class="vi-fin-t">fin del nombre</b>' : `<b class="vi-letra-t">${st.M.m.VOCAB[s]}</b>`)
            + (extra ? `<small>puesto ${rango + 1}</small>` : '');
          pc.textContent = pct(p);
        });
      }

      /* Lo de adentro, para st.contexto: fichas, 16 números por letra, luces de los bloques y salida */
      function pintarInterior() {
        const c = st.contexto;
        const M = st.M;
        fichitas.innerHTML = c.ids.map((t, i) =>
          `<b class="${t === 0 ? 'ini' : ''}${i === c.ids.length - 1 ? ' ult' : ''}">${t === 0 ? '·' : M.m.VOCAB[t]}</b>`).join('');
        numeros.innerHTML = c.emb.map((v) => `<span>${Array.from(v).map((x) => {
          const a = Math.pow(Math.min(1, Math.abs(x) / M.maxEmb), 0.7).toFixed(3);
          return `<i class="${x < 0 ? 'neg' : ''}" style="--a:${a}"></i>`;
        }).join('')}</span>`).join('');
        fichitas.style.setProperty('--n', String(c.ids.length));
        numeros.style.setProperty('--n', String(c.ids.length));
        const escala = M.m.SCALE.act;
        c.act.forEach((act, b) => act.forEach((v, k) => {
          const d = luces[b][k];
          const neg = v < 0;
          d.classList.toggle('neg', neg);
          d.style.setProperty('--a', (neg ? Math.min(1, -v / 0.17) * 0.3 : Math.pow(Math.min(1, v / escala), 0.6)).toFixed(3));
        }));
        const marca = st.elegida >= 0 ? st.elegida : c.orden[0];
        // a–z y ñ, y al final el «·» (fin del nombre)
        barras28.forEach((bar, j) => {
          const s = j === 27 ? 0 : j + 1;
          bar.style.setProperty('--p', String(Math.max(0.02, c.p[s])));
          bar.classList.toggle('marca', s === marca);
        });
      }

      function pintarHist() {
        const h = st.hist;
        if (!h.length) {
          histLista.innerHTML = '<span class="vi-hist-vacio">Aún ninguno: prueba con «Generar un nombre».</span>';
          cuenta.textContent = '';
          return;
        }
        const inventados = h.filter((x) => !x.enLista).length;
        cuenta.textContent = `· ${inventados} de ${h.length} inventados`;
        histLista.innerHTML = h.slice(0, 6).map((x, i) =>
          `<span class="vi-nom${x.enLista ? ' lista' : ' inventado'}${i === 0 ? ' nuevo' : ''}" title="${x.enLista ? 'Está en la lista' : 'No estaba en la lista'}">${ico(x.enLista ? 'i-circle-check' : 'i-sparkles')}${x.nombre || '—'}</span>`).join('');
      }

      function pintarBotones() {
        const listo = !!st.M;
        const ocupado = st.ocupado || st.corriendo;
        const yaRevelado = st.visible && st.contexto && st.contexto.texto === st.texto && st.elegida < 0;
        btn.revelar.disabled = !listo || ocupado || st.terminado || yaRevelado;
        btn.letra.disabled = !listo || ocupado;
        btn.generar.disabled = !listo || ocupado;
        btn.volver.disabled = !listo;
        chips.forEach((c) => { c.disabled = !listo; c.classList.toggle('activo', c.dataset.c === st.prefijo); });
        campo.disabled = !listo;
        btn.revelar.classList.toggle('primario', !btn.revelar.disabled && !st.visible);
        btn.generar.classList.toggle('primario', !btn.generar.disabled && !btn.revelar.classList.contains('primario'));
      }

      /* ---------- El pulso que recorre el esquema: letras → bloque 1 → bloque 2 → salida ---------- */
      function pulso(e) {
        if (ctx.reducido()) return;
        const est = estaciones[e];
        est.classList.remove('pulso');
        void est.offsetWidth;
        est.classList.add('pulso');
        if (e > 0) {
          const f = flechas[e - 1];
          f.classList.remove('pulso');
          void f.offsetWidth;
          f.classList.add('pulso');
        }
      }
      function encender(e) { estaciones[e].classList.remove('apagada'); }
      function apagar() { estaciones.slice(1).forEach((e) => e.classList.add('apagada')); }

      function recorrido(R, alLlegar) {
        return [
          [0, () => { pintarInterior(); pulso(0); }],
          [R.b1, () => { encender(1); pulso(1); }],
          [R.b2, () => { encender(2); pulso(2); }],
          [R.sal, () => { encender(3); pulso(3); alLlegar(); }],
        ];
      }

      /* ---------- Acciones ---------- */
      function elegirComienzo(p, desdeCampo) {
        cancelar();
        st.prefijo = p;
        st.texto = p;
        st.visible = false;
        st.elegida = -1;
        st.terminado = false;
        st.finPorModelo = false;
        st.contexto = pasada(st.M, p);
        if (!desdeCampo) campo.value = p;
        apagar();
        pintarInterior();
        pintarPalabra(false);
        pintarBarras();
        estado('', p ? '¿Qué letra sigue?' : '¿Con qué letra empieza?', 'Escríbela en el chat y después revela lo que calcula el modelo.');
        pintarBotones();
      }

      function revelar() {
        if (!st.M || st.ocupado || st.corriendo || st.terminado) return;
        if (st.visible && st.contexto.texto === st.texto && st.elegida < 0) return;
        st.contexto = pasada(st.M, st.texto);
        st.elegida = -1;
        st.ocupado = true;
        pintarBotones();
        plan(recorrido(ritmo(), () => {
          st.visible = true;
          pintarBarras();
          const c = st.contexto;
          const s = c.orden[0];
          estado('', s === 0 ? `Lo más probable: que el nombre termine (${pct(c.p[0])})` : `La más probable: «${st.M.m.VOCAB[s]}» (${pct(c.p[s])})`,
            '¿Quién acertó en el chat?');
          st.ocupado = false;
          pintarBotones();
        }));
      }

      function terminar(porModelo, nueva) {
        st.terminado = true;
        st.finPorModelo = porModelo;
        const enLista = st.M.lista.has(st.texto);
        st.hist.unshift({ nombre: st.texto, enLista });
        pintarPalabra(nueva);
        const tope = porModelo ? '' : ' Llegó al máximo de 11 letras.';
        if (!st.texto) estado('inventado', `${ico('i-sparkles')} Terminó sin escribir ninguna letra`, `El sorteo eligió «fin» de entrada.${tope}`);
        else if (enLista) estado('lista', `${ico('i-circle-check')} «${st.texto}» está en la lista`, `Es uno de los ${miles(st.M.totalNombres)} nombres de la lista con que se entrenó.${tope}`);
        else estado('inventado', `${ico('i-sparkles')} Suena a nombre, pero no estaba en la lista`, `Lo inventó: predice lo probable, no lo verdadero.${tope}`);
        pintarHist();
      }

      /* Una letra: pasada real, sorteo con sus probabilidades y la letra (o el fin) al nombre */
      function unaLetra(alTerminar) {
        if (!st.M || st.ocupado) return;
        if (st.terminado) { st.texto = st.prefijo; st.terminado = false; st.finPorModelo = false; }
        if (Array.from(st.texto).length >= MAX_LETRAS) {
          terminar(false);
          st.corriendo = false;
          pintarBotones();
          return;
        }
        st.ocupado = true;
        st.contexto = pasada(st.M, st.texto);
        st.elegida = -1;
        pintarPalabra(false);
        pintarBotones();
        const c = st.contexto;
        const s = st.M.m.sample(c.p, azar());
        const R = ritmo();
        plan([
          ...recorrido(R, () => { st.visible = true; pintarBarras(); }),
          [R.marca, () => {
            st.elegida = s;
            pintarBarras();
            pintarInterior();
            const masProbable = s === c.orden[0];
            estado('', `Salió ${nombreSim(s)} (${pct(c.p[s])})`,
              masProbable ? 'Era la más probable.' : 'No era la más probable: es un sorteo.');
          }],
          [R.letra, () => {
            if (s === 0) terminar(true, 'fin');
            else {
              st.texto += st.M.m.VOCAB[s];
              // como en entrenar.py (while len(ids) < T): con 11 letras el nombre termina ahí
              if (Array.from(st.texto).length >= MAX_LETRAS) terminar(false, 'letra');
              else pintarPalabra('letra');
            }
            st.ocupado = false;
            if (!alTerminar || st.terminado) st.corriendo = false;
            pintarBotones();
          }],
          [R.sigue, () => { if (alTerminar && !st.terminado) alTerminar(); }],
        ]);
      }

      function generar() {
        if (!st.M || st.ocupado || st.corriendo) return;
        if (st.terminado) { st.texto = st.prefijo; st.terminado = false; st.finPorModelo = false; }
        st.corriendo = true;
        const seguir = () => { if (st.corriendo) unaLetra(seguir); };
        seguir();
      }

      function volver() {
        if (!st.M) return;
        elegirComienzo(st.prefijo, false);
      }

      /* ---------- Eventos ---------- */
      chips.forEach((c) => c.addEventListener('click', () => elegirComienzo(c.dataset.c, false)));
      const alEscribir = () => {
        const limpio = limpiar(campo.value);
        if (limpio !== campo.value) campo.value = limpio;
        if (limpio !== st.prefijo || st.texto !== limpio || st.terminado) elegirComienzo(limpio, true);
      };
      campo.addEventListener('input', (e) => { if (!e.isComposing) alEscribir(); });
      campo.addEventListener('compositionend', alEscribir);
      campo.addEventListener('keydown', (e) => {
        if (e.isComposing) return;
        if (e.key === 'Enter') { e.preventDefault(); campo.blur(); revelar(); }
        else if (e.key === 'Escape') { e.preventDefault(); campo.blur(); }
      });
      btn.revelar.addEventListener('click', revelar);
      const unaLetraSola = () => { if (!st.corriendo) unaLetra(null); };
      btn.letra.addEventListener('click', unaLetraSola);
      btn.generar.addEventListener('click', generar);
      btn.volver.addEventListener('click', volver);

      /* Al dejar la lámina se detiene lo que estaba corriendo; el nombre queda como iba */
      function pausar() {
        cancelar();
        if (!st.M) return;
        if (!st.visible) apagar();
        pintarBotones();
      }

      ctx.acciones = { revelar, unaLetra: unaLetraSola, generar, volver, pausar };

      cargarModelo().then((M) => {
        st.M = M;
        $('.vi-n-par').textContent = miles(M.m.PARAMS);
        $('.vi-n-nom').textContent = miles(M.totalNombres);
        elegirComienzo(st.prefijo, false);
      }).catch((err) => {
        console.error('No se pudo cargar el mini-GPT', err);
        estado('error', 'No se pudo cargar el modelo', 'Abre la presentación desde su sitio web o un servidor local, o usa «Ver lámina original».');
      });
    },

    salir(el, ctx) {
      if (ctx.acciones) ctx.acciones.pausar();
    },

    tecla(e, el, ctx) {
      if (!ctx.acciones || !ctx.st || !ctx.st.M) return false;
      const indice = document.getElementById('indice');
      if ((indice && !indice.hidden) || document.querySelector('dialog[open]')) return false;
      if (e.key === 'Enter') { if (!e.repeat) ctx.acciones.revelar(); return true; }
      const k = e.key.toLowerCase();
      if (k === 'l') { if (!e.repeat) ctx.acciones.unaLetra(); return true; }
      if (k === 'g') { if (!e.repeat) ctx.acciones.generar(); return true; }
      if (k === 'r') { ctx.acciones.volver(); return true; }
      return false;
    },
  });
})();
