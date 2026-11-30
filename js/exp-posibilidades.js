/* =====================================================================
   EXPERIENCIA · El espacio de posibilidades (tema 2, lámina «¿Qué es un prompt?»)
   «Agéndame con ellos la próxima semana» deja 1.620 maneras de entenderlo en este
   ejemplo: 6 personas o grupos × 5 días × 9 horas × 3 formatos × 2 duraciones.
   Cada punto de la nube es una reunión posible. Con cada detalle que se agrega al
   pedido, los puntos que ya no calzan se van, hasta que queda una sola reunión.
   Es un ejemplo ilustrativo (la lámina lo dice): no muestra cómo calcula un modelo.
   Teclas en la lámina: 1 a 5 ponen o quitan un detalle · Enter agrega el siguiente ·
   R vuelve al pedido vago.
   ===================================================================== */
(function () {
  'use strict';

  const DIM = [
    { k: 'quien', op: ['tu jefa', 'el equipo de bodega', 'el proveedor', 'un cliente', 'gerencia', 'Recursos Humanos'] },
    { k: 'dia', op: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'] },
    { k: 'hora', op: ['9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'] },
    { k: 'formato', op: ['presencial', 'por Teams', 'por teléfono'] },
    { k: 'dur', op: ['30 minutos', '1 hora'] },
  ];
  // los detalles que se pueden agregar, en el orden de Enter
  const DETALLES = [
    { d: 0, v: 1, txt: 'con el equipo de bodega', pregunta: '¿Con quiénes?' },
    { d: 1, v: 1, txt: 'el martes', pregunta: '¿Qué día?' },
    { d: 2, v: 1, txt: 'a las 10:00', pregunta: '¿A qué hora?' },
    { d: 3, v: 1, txt: 'por Teams', pregunta: '¿Presencial o en línea?' },
    { d: 4, v: 0, txt: 'por 30 minutos', pregunta: '¿Cuánto dura?' },
  ];
  const TOTAL = DIM.reduce((p, x) => p * x.op.length, 1);
  const miles = (n) => n.toLocaleString('es-CL');
  const ANCHO = 700;
  const ALTO = 440;

  function color(nombre) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(`--${nombre}-rgb`).trim();
    return v || '61,155,233';
  }

  Experiencias.registrar('posibilidades', {
    montar(el, ctx) {
      const slide = ctx.slide;
      el.insertAdjacentHTML('beforeend', `
<p class="pos-lead">Un pedido vago deja todo por adivinar: <b>cada detalle que agregas</b> descarta maneras de entenderlo.</p>
<div class="pos">
  <div class="pos-izq">
    <div class="inst pos-pedido">
      <p class="inst-et">Tu pedido</p>
      <p class="pos-texto"></p>
    </div>
    <p class="pos-falta">¿Qué le falta? <span>Escríbelo en el chat.</span></p>
    <div class="pos-detalles" role="group" aria-label="Detalles del pedido">
      ${DETALLES.map((x, i) => `<button type="button" class="btn-inst pos-det" data-i="${i}" aria-pressed="false"><kbd>${i + 1}</kbd><span class="pos-q">${x.pregunta}</span><span class="pos-r">${x.txt}</span></button>`).join('')}
    </div>
    <div class="pos-acciones">
      <button type="button" class="btn-inst primario pos-sig">Agregar un detalle <kbd>Enter</kbd></button>
      <button type="button" class="btn-inst pos-reset" aria-label="Volver al pedido vago">↺ <kbd>R</kbd></button>
    </div>
  </div>
  <div class="pos-der">
    <canvas class="pos-lienzo" width="${ANCHO}" height="${ALTO}" aria-hidden="true"></canvas>
    <div class="pos-cuenta" aria-live="polite"><b class="pos-n">${miles(TOTAL)}</b><span class="pos-n-et">maneras de entender tu pedido</span></div>
    <div class="pos-final" hidden><p class="inst-et">La que tú querías</p><p class="pos-final-tx"></p></div>
    <p class="nota-ej pos-nota">Ejemplo ilustrativo: cada punto es una reunión posible (6 personas o grupos × 5 días × 9 horas × 3 formatos × 2 duraciones).</p>
  </div>
</div>`);
      ctx.aislar(el.querySelector('.pos'));
      const $ = (s) => el.querySelector(s);
      const lienzo = $('.pos-lienzo');
      const g = lienzo.getContext('2d');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      lienzo.width = ANCHO * dpr;
      lienzo.height = ALTO * dpr;
      g.scale(dpr, dpr);
      const CE = color('ce');
      const FU = color('fu');

      // un punto por combinación; posición en una esfera (Fibonacci) y una dirección de salida
      const puntos = [];
      let id = 0;
      for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) for (let c = 0; c < 9; c++) for (let d = 0; d < 3; d++) for (let e = 0; e < 2; e++) {
        const ang = Math.random() * Math.PI * 2;
        const el2 = Math.acos(2 * Math.random() - 1);
        puntos.push({ id: id++, v: [a, b, c, d, e], vivo: true, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, sx: 0, sy: 0, sz: 0, op: 1, opT: 1,
          fx: Math.sin(el2) * Math.cos(ang), fy: Math.cos(el2), fz: Math.sin(el2) * Math.sin(ang), salida: 0 });
      }
      const st = { activos: new Set(), giro: 0, t0: 0, dur: 1100, anim: false, raf: 0, ultimo: 0, quieto: 0, activa: false };

      function esfera(lista, radio) {
        const n = lista.length;
        const dorado = Math.PI * (3 - Math.sqrt(5));
        lista.forEach((p, i) => {
          const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
          const r = Math.sqrt(Math.max(0, 1 - y * y));
          const th = dorado * i;
          p.tx = Math.cos(th) * r * radio;
          p.ty = y * radio;
          p.tz = Math.sin(th) * r * radio;
        });
      }
      function radioPara(n) { return n <= 1 ? 0 : 170 * Math.cbrt(n / TOTAL) + 18; }

      function calzan(p) {
        for (const i of st.activos) { const x = DETALLES[i]; if (p.v[x.d] !== x.v) return false; }
        return true;
      }

      function aplicar(instante) {
        const vivos = [];
        puntos.forEach((p) => {
          const antes = p.vivo;
          p.vivo = calzan(p);
          p.sx = p.x; p.sy = p.y; p.sz = p.z;
          if (p.vivo) { vivos.push(p); p.opT = 1; }
          else {
            p.opT = 0;
            if (antes) { const r = 260 + Math.random() * 160; p.tx = p.x + p.fx * r; p.ty = p.y + p.fy * r; p.tz = p.z + p.fz * r; }
          }
          if (p.vivo && !antes) { p.sx = p.fx * 420; p.sy = p.fy * 420; p.sz = p.fz * 420; p.op = 0; }
        });
        st.vivos = vivos.length;
        esfera(vivos, radioPara(vivos.length));
        $('.pos-n').textContent = miles(vivos.length);
        $('.pos-n-et').textContent = vivos.length === 1 ? 'manera: la que querías' : 'maneras de entender tu pedido';
        el.classList.toggle('pos-uno', vivos.length === 1);
        const fin = $('.pos-final');
        if (vivos.length === 1) {
          const v = vivos[0].v;
          $('.pos-final-tx').textContent = `${cap(DIM[1].op[v[1]])} a las ${DIM[2].op[v[2]]}, ${DIM[3].op[v[3]]}, ${DIM[4].op[v[4]]}, con ${DIM[0].op[v[0]]}.`;
          fin.hidden = false;
        } else fin.hidden = true;
        pintarPedido();
        el.querySelectorAll('.pos-det').forEach((b) => b.setAttribute('aria-pressed', String(st.activos.has(Number(b.dataset.i)))));
        $('.pos-sig').disabled = st.activos.size === DETALLES.length;
        if (instante || ctx.reducido()) {
          puntos.forEach((p) => { p.x = p.tx; p.y = p.ty; p.z = p.tz; p.op = p.opT; });
          dibujar();
          return;
        }
        st.t0 = performance.now(); st.anim = true; st.quieto = performance.now();
        arrancar();
      }
      const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

      function pintarPedido() {
        const usa = (i) => st.activos.has(i);
        const pz = (i) => (usa(i) ? ` <mark>${DETALLES[i].txt}</mark>` : '');
        const coma = (i) => (usa(i) ? ',' : '');
        // «Agéndame [con el equipo de bodega] la próxima semana[, el martes][ a las 10:00][, por Teams][, por 30 minutos].»
        let t = `«Agéndame${pz(0) || ' con ellos'} la próxima semana`;
        if (usa(1)) t += `,${pz(1)}`;
        if (usa(2)) t += `${usa(1) ? '' : ','}${pz(2)}`;
        if (usa(3)) t += `${coma(3)}${pz(3)}`;
        if (usa(4)) t += `${coma(4)}${pz(4)}`;
        $('.pos-texto').innerHTML = t + '»';
      }

      // Rendimiento (29-11-2026): antes se pintaba cada punto por separado (1.620 pinturas por cuadro). Ahora los
      // puntos se agrupan por capa (los que siguen en juego, encima) y por transparencia, que ya depende de la
      // profundidad: los lejanos, más tenues, se pintan primero. Son unas pocas pinturas por cuadro y se ve igual.
      const TRAMOS = 12;
      const grupos = new Map();
      function dibujar() {
        g.clearRect(0, 0, ANCHO, ALTO);
        const cx = ANCHO / 2, cy = ALTO / 2 + 6, foco = 620;
        const cosg = Math.cos(st.giro), sing = Math.sin(st.giro);
        const uno = el.classList.contains('pos-uno');
        grupos.forEach((lista) => { lista.length = 0; });
        const destacados = [];
        for (const p of puntos) {
          if (p.op <= 0.01) continue;
          const x = p.x * cosg - p.z * sing;
          const z = p.x * sing + p.z * cosg;
          const s = foco / (foco + z + 260);
          const px = cx + x * s, py = cy + p.y * s;
          if (uno && p.vivo) { destacados.push(px, py); continue; }
          const prof = Math.max(0.25, Math.min(1, 1.15 - (z + 200) / 600));
          let r = 1.5 * s + 0.4;
          let a = p.op * (p.vivo ? 0.9 : 0.55) * prof;
          if (st.activos.size && p.vivo) { r += st.vivos <= 6 ? 3.2 : st.vivos <= 60 ? 1.6 : 0.7; a = Math.min(1, a + (st.vivos <= 60 ? 0.45 : 0.15)); }
          const clave = (p.vivo ? 100 : 0) + Math.max(1, Math.round(a * TRAMOS));
          let lista = grupos.get(clave);
          if (!lista) { lista = []; grupos.set(clave, lista); }
          lista.push(px, py, r);
        }
        [...grupos.keys()].sort((a, b) => a - b).forEach((clave) => {
          const lista = grupos.get(clave);
          if (!lista.length) return;
          g.fillStyle = `rgba(${CE},${((clave % 100) / TRAMOS).toFixed(3)})`;
          g.beginPath();
          for (let i = 0; i < lista.length; i += 3) {
            g.moveTo(lista[i] + lista[i + 2], lista[i + 1]);
            g.arc(lista[i], lista[i + 1], lista[i + 2], 0, Math.PI * 2);
          }
          g.fill();
        });
        for (let i = 0; i < destacados.length; i += 2) {
          const px = destacados[i], py = destacados[i + 1];
          g.beginPath();
          g.fillStyle = `rgba(${FU},1)`;
          g.arc(px, py, 9, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.strokeStyle = `rgba(${FU},.35)`;
          g.lineWidth = 2;
          g.arc(px, py, 22, 0, Math.PI * 2);
          g.stroke();
        }
      }

      const suave = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
      function paso(ahora) {
        st.raf = 0;
        if (!st.activa) return;
        const dt = Math.min(64, ahora - (st.ultimo || ahora));
        st.ultimo = ahora;
        if (!ctx.reducido()) st.giro += dt * 0.00012;
        if (st.anim) {
          const u = suave((ahora - st.t0) / st.dur);
          puntos.forEach((p) => {
            p.x = p.sx + (p.tx - p.sx) * u;
            p.y = p.sy + (p.ty - p.sy) * u;
            p.z = p.sz + (p.tz - p.sz) * u;
            p.op = p.op + (p.opT - p.op) * Math.min(1, dt / 160);
          });
          if (u >= 1) { st.anim = false; puntos.forEach((p) => { p.op = p.opT; }); }
        }
        dibujar();
        // girar unos segundos después de cada cambio y quedarse quieto (se comparte pantalla)
        if (st.anim || ahora - st.quieto < 9000) arrancar();
      }
      function arrancar() { if (!st.raf && st.activa) st.raf = requestAnimationFrame(paso); }

      function alternar(i) {
        if (st.activos.has(i)) st.activos.delete(i); else st.activos.add(i);
        aplicar(false);
      }
      function siguiente() {
        const i = DETALLES.findIndex((_, k) => !st.activos.has(k));
        if (i >= 0) alternar(i);
      }
      function reiniciar() { st.activos.clear(); aplicar(false); }

      el.querySelectorAll('.pos-det').forEach((b) => b.addEventListener('click', () => alternar(Number(b.dataset.i))));
      $('.pos-sig').addEventListener('click', siguiente);
      $('.pos-reset').addEventListener('click', reiniciar);

      esfera(puntos, radioPara(TOTAL));
      puntos.forEach((p) => { p.x = p.tx; p.y = p.ty; p.z = p.tz; });
      aplicar(true);
      ctx.acciones = {
        siguiente, reiniciar, alternar,
        entrar() { st.activa = true; st.ultimo = 0; st.quieto = performance.now(); arrancar(); },
        salir() { st.activa = false; if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0; },
      };
      ctx.acciones.entrar();
      slide.dataset.posibilidades = '1';
    },
    entrar(el, ctx) { if (ctx.acciones) ctx.acciones.entrar(); },
    salir(el, ctx) { if (ctx.acciones) ctx.acciones.salir(); },
    tecla(e, el, ctx) {
      const a = ctx.acciones;
      if (!a) return false;
      if (/^[1-5]$/.test(e.key)) { a.alternar(Number(e.key) - 1); return true; }
      if (e.key === 'Enter') { a.siguiente(); return true; }
      if (e.key.toLowerCase() === 'r') { a.reiniciar(); return true; }
      return false;
    },
  });
})();
