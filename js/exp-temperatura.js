/* =====================================================================
   EXPERIENCIA · La ruleta de la temperatura (tema 3, lámina «Temperatura»)
   Una frase, ocho palabras posibles con probabilidades DE EJEMPLO (no salen
   de un modelo real) y un control de temperatura que las transforma con la
   fórmula de verdad: q_i = p_i^(1/T) / Σ p_j^(1/T)  (equivale a softmax(log p / T)).
   El muestreo es real: cada «Generar» sortea con esas probabilidades.
   Teclas en la lámina: G generar · V generar 20 · R reiniciar · 1 2 3 temperaturas.
   ===================================================================== */
(function () {
  'use strict';

  const FRASE = 'Todas las mañanas tomo…';
  const PALABRAS = [
    { t: 'café', p: 0.44 },
    { t: 'té', p: 0.16 },
    { t: 'agua', p: 0.11 },
    { t: 'la micro', p: 0.09 },
    { t: 'desayuno', p: 0.07 },
    { t: 'decisiones', p: 0.06 },
    { t: 'apuntes', p: 0.04 },
    { t: 'once', p: 0.03 },
  ];
  const COLORES = ['#3D9BE9', '#1F6FB2', '#5FB0EE', '#9FD0FA', '#BE3455', '#F2557A', '#ED1566', '#FF4B92'];
  const CHISTES = {
    'la micro': '«Tomo la micro»: también es tomar 🚌. Probable… en Chile.',
    decisiones: 'Tomar decisiones antes del café: valiente 💼.',
    apuntes: '«Tomo apuntes» suena bien… ¿pero todas las mañanas? 📝',
    once: '¿Once a las ocho de la mañana? 🫖🥖 Con temperatura alta, la IA se arriesga de más.',
  };
  const PRESETS = [0.2, 0.8, 1.5];
  const T_MIN = 0.1;
  const T_MAX = 2;

  const coma = (x, d = 2) => x.toFixed(d).replace('.', ',');
  const pct = (x) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0).replace('.', ',')} %`;

  function distribucion(T) {
    const w = PALABRAS.map((w) => Math.pow(w.p, 1 / T));
    const s = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / s);
  }
  function azar() {
    if (window.crypto && crypto.getRandomValues) {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] / 4294967296;
    }
    return Math.random();
  }
  function sortear(q) {
    const r = azar();
    let acc = 0;
    for (let i = 0; i < q.length; i += 1) { acc += q[i]; if (r < acc) return i; }
    return q.length - 1;
  }

  /* ---------- Ruleta en SVG ---------- */
  const R = 112;
  const C = 128;
  function puntoEn(ang, r) {
    const a = (ang - 90) * Math.PI / 180;
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  }
  function sector(a0, a1) {
    const [x0, y0] = puntoEn(a0, R);
    const [x1, y1] = puntoEn(a1, R);
    const grande = a1 - a0 > 180 ? 1 : 0;
    return `M${C},${C} L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${grande} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z`;
  }

  function plantilla() {
    return `
<div class="lab">
  <div class="inst lab-control">
    <p class="inst-et">La frase</p>
    <p class="lab-frase">«${FRASE}»</p>
    <p class="inst-et">Temperatura</p>
    <p class="lab-t"><span class="lab-t-n">0,80</span></p>
    <input class="lab-slider" type="range" min="${T_MIN}" max="${T_MAX}" step="0.05" value="0.8" aria-label="Temperatura">
    <div class="lab-escala"><span>0,1 · enfocada</span><span>2,0 · arriesgada</span></div>
    <div class="lab-presets" role="group" aria-label="Temperaturas de ejemplo">
      ${PRESETS.map((t, i) => `<button type="button" class="btn-inst lab-preset" data-t="${t}">${coma(t, 1)} <kbd>${i + 1}</kbd></button>`).join('')}
    </div>
    <div class="lab-acciones">
      <button type="button" class="btn-inst primario lab-gen">Generar <kbd>G</kbd></button>
      <button type="button" class="btn-inst lab-gen20">Generar 20 <kbd>V</kbd></button>
      <button type="button" class="btn-inst lab-comp">Comparar 0,2 y 1,5</button>
      <button type="button" class="btn-inst lab-reset" aria-label="Reiniciar">↺ <kbd>R</kbd></button>
    </div>
  </div>
  <div class="inst lab-barras">
    <div class="lab-barras-cab"><p class="inst-et">Probabilidad de la palabra siguiente</p><p class="lectura lab-t-mini">T = 0,80</p></div>
    <ol class="lab-lista">
      ${PALABRAS.map((w, i) => `<li class="lab-fila" data-i="${i}" style="--c:${COLORES[i]}">
        <span class="lab-pal">${w.t}</span>
        <span class="lab-pista"><i></i></span>
        <span class="lab-pct lectura">0 %</span>
        <span class="lab-n lectura" title="Veces que salió">×0</span>
      </li>`).join('')}
    </ol>
    <div class="lab-comparar" hidden>
      <div class="lab-comp-cab"><p class="inst-et">50 sorteos con cada temperatura</p><button type="button" class="btn-inst lab-comp-cerrar">Cerrar</button></div>
      <div class="lab-comp-grid"></div>
    </div>
    <p class="nota-ej">Probabilidades de ejemplo para la clase, no de un modelo real. El sorteo sí es al azar.</p>
  </div>
  <div class="inst lab-ruleta">
    <div class="lab-rueda-caja">
      <span class="lab-puntero" aria-hidden="true"></span>
      <svg class="lab-rueda" viewBox="0 0 256 256" aria-hidden="true"><g class="lab-giro"></g><circle cx="128" cy="128" r="30" class="lab-eje"/></svg>
    </div>
    <p class="inst-et">Salió</p>
    <p class="lab-salio" aria-live="polite">—</p>
    <p class="lab-chiste" hidden></p>
    <p class="inst-et">Historial</p>
    <div class="lab-hist" aria-label="Últimos resultados"></div>
  </div>
</div>
<p class="lab-pie"><b>La temperatura cambia la distribución,</b> no lo que el modelo sabe: no la hace más inteligente ni más veraz.</p>`;
  }

  Experiencias.registrar('temperatura', {
    montar(el, ctx) {
      const caja = el.querySelector('.lab-caja') || el;
      caja.insertAdjacentHTML('beforeend', plantilla());
      const $ = (s) => el.querySelector(s);
      const st = { T: 0.8, giro: 0, cuentas: PALABRAS.map(() => 0), hist: [], ocupado: false };
      ctx.st = st;
      const slider = $('.lab-slider');
      const filas = Array.from(el.querySelectorAll('.lab-fila'));
      const giro = $('.lab-giro');
      ctx.aislar($('.lab'));

      function pintarRueda(q) {
        let a = 0;
        giro.innerHTML = q.map((x, i) => {
          const a0 = a;
          const a1 = a + x * 360;
          a = a1;
          const medio = (a0 + a1) / 2;
          const [tx, ty] = puntoEn(medio, R * 0.66);
          const rot = medio > 180 ? medio + 90 : medio - 90;
          const etiqueta = a1 - a0 >= 24
            ? `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" transform="rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${PALABRAS[i].t}</text>`
            : '';
          return `<path d="${sector(a0, Math.min(a1, a0 + 359.99))}" fill="${COLORES[i]}" data-i="${i}"/>${etiqueta}`;
        }).join('');
      }
      function pintar() {
        const q = distribucion(st.T);
        const max = Math.max(...q);
        $('.lab-t-n').textContent = coma(st.T);
        $('.lab-t-mini').textContent = `T = ${coma(st.T)}`;
        slider.value = String(st.T);
        filas.forEach((f, i) => {
          f.style.setProperty('--w', `${(q[i] / max) * 100}%`);
          f.querySelector('.lab-pct').textContent = pct(q[i]);
          f.querySelector('.lab-n').textContent = `×${st.cuentas[i]}`;
        });
        el.querySelectorAll('.lab-preset').forEach((b) => b.classList.toggle('activo', Math.abs(Number(b.dataset.t) - st.T) < 0.001));
        pintarRueda(q);
        ctx.q = q;
      }
      function anotar(i) {
        st.cuentas[i] += 1;
        st.hist.unshift(i);
        st.hist = st.hist.slice(0, 14);
        $('.lab-hist').innerHTML = st.hist.map((k, n) => `<span class="lab-chip${n === 0 ? ' nuevo' : ''}" style="--c:${COLORES[k]}">${PALABRAS[k].t}</span>`).join('');
        filas[i].querySelector('.lab-n').textContent = `×${st.cuentas[i]}`;
      }
      function destacar(i) {
        filas.forEach((f, k) => f.classList.toggle('sale', k === i));
        const salio = $('.lab-salio');
        salio.textContent = PALABRAS[i].t;
        salio.style.setProperty('--c', COLORES[i]);
        const chiste = $('.lab-chiste');
        const raro = ctx.q[i] < 0.07 || PALABRAS[i].p <= 0.04;
        if (CHISTES[PALABRAS[i].t] && raro) { chiste.textContent = CHISTES[PALABRAS[i].t]; chiste.hidden = false; }
        else chiste.hidden = true;
      }
      function girarA(i, rapido) {
        const q = ctx.q;
        let a0 = 0;
        for (let k = 0; k < i; k += 1) a0 += q[k] * 360;
        const a1 = a0 + q[i] * 360;
        const destino = a0 + (a1 - a0) * (0.2 + azar() * 0.6);
        const vueltas = rapido ? 1 : 4;
        const base = st.giro - (st.giro % 360);
        st.giro = base + vueltas * 360 + (360 - destino);
        giro.style.transition = ctx.reducido() ? 'none' : `transform ${rapido ? 0.6 : 1.5}s cubic-bezier(.12,.82,.18,1)`;
        giro.style.transform = `rotate(${st.giro}deg)`;
        return ctx.reducido() ? 0 : (rapido ? 600 : 1500);
      }
      function generar() {
        if (st.ocupado) return;
        const i = sortear(ctx.q);
        st.ocupado = true;
        $('.lab-salio').textContent = '…';
        $('.lab-chiste').hidden = true;
        const ms = girarA(i, false);
        setTimeout(() => { anotar(i); destacar(i); st.ocupado = false; }, ms);
      }
      function generar20() {
        if (st.ocupado) return;
        let ultimo = 0;
        for (let n = 0; n < 20; n += 1) { ultimo = sortear(ctx.q); anotar(ultimo); }
        st.ocupado = true;
        const ms = girarA(ultimo, true);
        setTimeout(() => { destacar(ultimo); st.ocupado = false; }, ms);
      }
      function fijarT(T) {
        st.T = Math.min(T_MAX, Math.max(T_MIN, Math.round(T * 100) / 100));
        pintar();
      }
      function reiniciar() {
        st.cuentas = PALABRAS.map(() => 0);
        st.hist = [];
        st.giro = 0;
        giro.style.transition = 'none';
        giro.style.transform = 'rotate(0deg)';
        $('.lab-hist').innerHTML = '';
        $('.lab-salio').textContent = '—';
        $('.lab-chiste').hidden = true;
        $('.lab-comparar').hidden = true;
        filas.forEach((f) => f.classList.remove('sale'));
        fijarT(0.8);
      }
      function comparar() {
        const caja = $('.lab-comparar');
        const columnas = [0.2, 1.5].map((T) => {
          const q = distribucion(T);
          const c = PALABRAS.map(() => 0);
          for (let n = 0; n < 50; n += 1) c[sortear(q)] += 1;
          const max = Math.max(...c, 1);
          return `<div class="lab-comp-col"><p class="lectura">T = ${coma(T, 1)}</p>${PALABRAS.map((w, i) =>
            `<div class="lab-comp-fila" style="--c:${COLORES[i]};--w:${(c[i] / max) * 100}%"><span>${w.t}</span><span class="lab-pista"><i></i></span><b class="lectura">${c[i]}</b></div>`).join('')}</div>`;
        });
        caja.querySelector('.lab-comp-grid').innerHTML = columnas.join('');
        caja.hidden = false;
      }

      slider.addEventListener('input', () => fijarT(Number(slider.value)));
      el.querySelectorAll('.lab-preset').forEach((b) => b.addEventListener('click', () => fijarT(Number(b.dataset.t))));
      $('.lab-gen').addEventListener('click', generar);
      $('.lab-gen20').addEventListener('click', generar20);
      $('.lab-reset').addEventListener('click', reiniciar);
      $('.lab-comp').addEventListener('click', comparar);
      $('.lab-comp-cerrar').addEventListener('click', () => { $('.lab-comparar').hidden = true; });
      ctx.acciones = { generar, generar20, reiniciar, fijarT };
      pintar();
    },
    tecla(e, el, ctx) {
      if (!ctx.acciones) return false;
      const k = e.key.toLowerCase();
      if (k === 'g') { ctx.acciones.generar(); return true; }
      if (k === 'v') { ctx.acciones.generar20(); return true; }
      if (k === 'r') { ctx.acciones.reiniciar(); return true; }
      if (k === '1' || k === '2' || k === '3') { ctx.acciones.fijarT(PRESETS[Number(k) - 1]); return true; }
      return false;
    },
  });
})();
