/* =====================================================================
   EXPERIENCIA · Entrena tu filtro (tema 1, lámina «¿Qué es el machine learning?»)
   Un clasificador de verdad, pequeño: Bayes ingenuo sobre las palabras del asunto,
   con suavizado de Laplace. Aprende de las etiquetas que pone el grupo y clasifica
   correos nuevos. «Etiquetar con sesgo» muestra cómo unos datos sesgados enseñan sesgo.
   Teclas en la lámina: S etiqueta con sesgo · R vuelve a las etiquetas de partida.
   ===================================================================== */
(function () {
  'use strict';

  const ENTRENAMIENTO = [
    { t: 'Factura 4581 de Ferretería Los Andes', y: 'imp' },
    { t: '¡¡Ganaste un celular!! Haz clic aquí', y: 'spam' },
    { t: 'Reunión de coordinación el lunes a las 9:00', y: 'imp' },
    { t: 'Últimas horas: 80 % de descuento en todo', y: 'spam' },
    { t: 'Rendición de gastos de noviembre', y: 'imp' },
    { t: 'Tu cuenta será bloqueada: confirma tu clave', y: 'spam' },
    { t: 'Proveedor: cotización de cascos de seguridad', y: 'imp' },
    { t: 'Oferta exclusiva solo para ti, haz clic', y: 'spam' },
  ];
  const NUEVOS = [
    'Factura del proveedor de guantes',
    'Haz clic aquí y gana un descuento',
    'Cambio de horario de la reunión del lunes',
    'Confirma tu clave para no perder tu cuenta',
  ];
  const VACIAS = new Set('a al de del el en la las los un una y o tu ti tus su para por con sin que se es no mi'.split(' '));
  const SESGO = /proveedor|factura/i;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  function palabras(t) {
    return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ')
      .split(/\s+/).filter((w) => w.length > 1 && !VACIAS.has(w) && !/^\d+$/.test(w));
  }

  /* Bayes ingenuo con suavizado de Laplace */
  function entrenar(datos) {
    const cuenta = { imp: Object.create(null), spam: Object.create(null) };
    const total = { imp: 0, spam: 0 };
    const docs = { imp: 0, spam: 0 };
    const vocab = new Set();
    datos.forEach((d) => {
      docs[d.y] += 1;
      palabras(d.t).forEach((w) => { cuenta[d.y][w] = (cuenta[d.y][w] || 0) + 1; total[d.y] += 1; vocab.add(w); });
    });
    const V = vocab.size || 1;
    const logp = (w, y) => Math.log(((cuenta[y][w] || 0) + 1) / (total[y] + V));
    const n = docs.imp + docs.spam || 1;
    return {
      prob(t) {
        let a = Math.log((docs.spam + 1) / (n + 2));
        let b = Math.log((docs.imp + 1) / (n + 2));
        palabras(t).forEach((w) => { a += logp(w, 'spam'); b += logp(w, 'imp'); });
        return 1 / (1 + Math.exp(b - a)); // probabilidad de spam
      },
      pesos() {
        return Array.from(vocab).map((w) => ({ w, r: logp(w, 'spam') - logp(w, 'imp') })).sort((x, y) => y.r - x.r);
      },
    };
  }

  Experiencias.registrar('entrena', {
    montar(el, ctx) {
      const st = { datos: ENTRENAMIENTO.map((d) => ({ ...d })) };
      el.insertAdjacentHTML('beforeend', `
<div class="ent">
  <div class="inst ent-bandeja">
    <p class="inst-et">1 · Ejemplos etiquetados por el grupo</p>
    <ol class="ent-lista"></ol>
  </div>
  <div class="inst ent-aprendio">
    <p class="inst-et">2 · Lo que aprendió</p>
    <p class="ent-sub">Palabras que más empujan a…</p>
    <div class="ent-pesos"><div class="ent-col spam"><p class="ent-tit">Spam</p><ol></ol></div><div class="ent-col imp"><p class="ent-tit">Importante</p><ol></ol></div></div>
  </div>
  <div class="inst ent-nuevos">
    <p class="inst-et">3 · Correos nuevos: ¿qué dice el filtro?</p>
    <ol class="ent-pred"></ol>
    <div class="ent-acciones">
      <button type="button" class="btn-inst ent-sesgo" aria-pressed="false">Etiquetar con sesgo <kbd>S</kbd></button>
      <button type="button" class="btn-inst ent-reset" aria-label="Volver a las etiquetas de partida">↺ <kbd>R</kbd></button>
    </div>
  </div>
</div>
<p class="ent-pie"><b>Así aprende el machine learning:</b> de ejemplos que alguien etiquetó. Si los ejemplos vienen sesgados, el modelo aprende el sesgo.</p>`);
      const $ = (s) => el.querySelector(s);
      ctx.aislar($('.ent'));

      function pintar() {
        const m = entrenar(st.datos);
        $('.ent-lista').innerHTML = st.datos.map((d, i) => `<li class="${d.y}${d.sesgo ? ' sesgada' : ''}">
          <span class="ent-asunto">${esc(d.t)}</span>
          <span class="ent-btns" role="group" aria-label="Etiqueta">
            <button type="button" data-i="${i}" data-y="imp" aria-pressed="${d.y === 'imp'}">Importante</button>
            <button type="button" data-i="${i}" data-y="spam" aria-pressed="${d.y === 'spam'}">Spam</button>
          </span></li>`).join('');
        const pesos = m.pesos();
        const top = (arr) => arr.slice(0, 5).map((p) => `<li><span>${esc(p.w)}</span><i style="--w:${Math.min(100, Math.abs(p.r) * 45)}%"></i></li>`).join('');
        $('.ent-col.spam ol').innerHTML = top(pesos.filter((p) => p.r > 0));
        $('.ent-col.imp ol').innerHTML = top(pesos.filter((p) => p.r < 0).reverse());
        $('.ent-pred').innerHTML = NUEVOS.map((t) => {
          const p = m.prob(t);
          const spam = p >= 0.5;
          const conf = Math.round((spam ? p : 1 - p) * 100);
          return `<li class="${spam ? 'spam' : 'imp'}"><span class="ent-asunto">${esc(t)}</span>
            <span class="ent-veredicto"><b>${spam ? 'Spam' : 'Importante'}</b> <span class="lectura">${conf} %</span></span></li>`;
        }).join('');
      }
      el.addEventListener('click', (e) => {
        const b = e.target.closest('.ent-btns button');
        if (!b) return;
        const d = st.datos[Number(b.dataset.i)];
        d.y = b.dataset.y; d.sesgo = false;
        pintar();
      });
      function sesgar() {
        const activo = $('.ent-sesgo').getAttribute('aria-pressed') === 'true';
        if (activo) { reiniciar(); return; }
        st.datos.forEach((d) => { if (SESGO.test(d.t)) { d.y = 'spam'; d.sesgo = true; } });
        $('.ent-sesgo').setAttribute('aria-pressed', 'true');
        pintar();
      }
      function reiniciar() {
        st.datos = ENTRENAMIENTO.map((d) => ({ ...d }));
        $('.ent-sesgo').setAttribute('aria-pressed', 'false');
        pintar();
      }
      $('.ent-sesgo').addEventListener('click', sesgar);
      $('.ent-reset').addEventListener('click', reiniciar);
      ctx.acciones = { sesgar, reiniciar };
      pintar();
    },
    tecla(e, el, ctx) {
      if (!ctx.acciones) return false;
      const k = e.key.toLowerCase();
      if (k === 's') { ctx.acciones.sesgar(); return true; }
      if (k === 'r') { ctx.acciones.reiniciar(); return true; }
      return false;
    },
  });
})();
