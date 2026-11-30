/* =====================================================================
   EXPERIENCIA · Tipos de IA en tu día (tema 1, lámina «Tipos de IA»)
   Pedido del relator (30-11-2026): cada tipo de IA se cliquea y muestra ejemplos
   reales de uso diario, para mostrar que hoy está en todas partes. Las cuatro
   tarjetas son las de la lámina original; al hacer clic en una, el esquema de la
   izquierda deja su lugar a los ejemplos de ese tipo. Cada ejemplo viene de la
   página oficial del producto, revisada el 30-11-2026 (fuentes al pie del panel y en las referencias).
   Teclas en la lámina: 1 a 4 abren un tipo (otra vez, lo cierran) · Esc vuelve al esquema.
   ===================================================================== */
(function () {
  'use strict';

  // [emoji, producto, lo que hace]; el orden de los tipos es el de las tarjetas
  const TIPOS = [
    {
      t: 'Clasifica y predice',
      ej: [
        ['📩', 'Gmail', 'frena con IA casi 10 millones de correos spam por minuto.'],
        ['💳', 'Visa', 'revisa cada compra con tu tarjeta en un milisegundo para frenar el fraude.'],
        ['🗺️', 'Google Maps', 'predice cuánto te vas a demorar según el tráfico.'],
      ],
      fuente: 'Fuentes: Google (s. f.-e); Visa (2023); Lau (2020).',
    },
    {
      t: 'Reconoce',
      ej: [
        ['🔓', 'Face ID', 'reconoce tu cara para desbloquear el iPhone.'],
        ['📷', 'Google Lens', 'lee el texto de una foto y lo traduce sobre la misma imagen.'],
        ['🖼️', 'Fotos de Apple', 'reconoce a las personas que aparecen en tus fotos.'],
        ['🎙️', 'El teclado de Google', 'escribe lo que le dictas, con una red neuronal.'],
      ],
      fuente: 'Fuentes: Apple (2026); Edwards (2022); Apple (2021); Schalkwyk (2019).',
    },
    {
      t: 'Recomienda',
      ej: [
        ['▶️', 'YouTube', 'elige el video que sigue: un modelo predice si te va a gustar.'],
        ['📱', 'TikTok', 'arma tu «Para ti» con modelos de aprendizaje automático.'],
        ['🎬', 'Netflix', 'te sugiere qué ver con sus algoritmos, según lo que has visto.'],
        ['🎧', 'Spotify', 'su DJ con IA elige música según tus gustos (Premium).'],
      ],
      fuente: 'Fuentes: Goodrow (2021); TikTok (s. f.); Netflix (s. f.); Spotify (2024).',
    },
    {
      t: 'Genera',
      gen: true,
      ej: [
        ['💬', 'Gemini', 'escribe el primer borrador de un correo y resume temas complejos.'],
        ['✉️', 'Gmail', 'redacta o mejora tu correo con «Ayúdame a escribir».'],
        ['🖼️', 'Canva', 'crea imágenes con solo describirlas («Contenido Mágico»).'],
        ['🪄', 'Google Fotos', 'mueve a una persona y rellena el hueco con IA generativa.'],
      ],
      fuente: 'Fuentes: Google (s. f.-i); Google (s. f.-b); Canva (s. f.); Ben-Yair (2023).',
    },
  ];

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  Experiencias.registrar('tipos', {
    montar(el, ctx) {
      const orig = ctx.slide.querySelector('.vista-original .diagrama-lado');
      if (!orig) return;
      // el esquema de círculos, con sus id renombrados (los originales siguen en la lámina oculta)
      const diag = orig.querySelector('.anidado').cloneNode(true);
      diag.classList.remove('anim');
      diag.classList.add('tip-diag');
      diag.querySelectorAll('[id]').forEach((n) => { n.id = `${n.id}-tip`; });
      diag.querySelectorAll('[fill^="url(#"], [filter^="url(#"]').forEach((n) => {
        ['fill', 'filter'].forEach((a) => {
          const v = n.getAttribute(a);
          if (v && v.startsWith('url(#')) n.setAttribute(a, v.replace(/\)$/, '-tip)'));
        });
      });
      const tarjetas = Array.from(orig.querySelectorAll('.tarjeta-ico'));

      el.insertAdjacentHTML('beforeend', `
<div class="diagrama-lado tip crece">
  <div class="tip-izq">
    <div class="tip-panel" hidden aria-live="polite">
      <p class="tip-et"><small>En tu día</small><b class="tip-nombre"></b></p>
      <ul class="tip-ejs"></ul>
      <p class="tip-fuente"></p>
    </div>
  </div>
  <div class="grid-2 movil-2 tip-cards">
    ${tarjetas.map((a, k) => `<button type="button" class="card tarjeta-ico tip-card${a.classList.contains('clave') ? ' clave' : ''}" data-k="${k}" aria-pressed="false">
      ${a.innerHTML}<span class="tip-ver">Ejemplos de tu día <kbd>${k + 1}</kbd></span></button>`).join('')}
  </div>
</div>`);
      const $ = (s) => el.querySelector(s);
      const raiz = $('.tip');
      $('.tip-izq').prepend(diag);
      const panel = $('.tip-panel');
      const botones = Array.from(el.querySelectorAll('.tip-card'));
      const st = { k: -1 };

      function abrir(k) {
        if (k === st.k) { cerrar(); return; }
        const d = TIPOS[k];
        st.k = k;
        botones.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
        $('.tip-nombre').textContent = d.t;
        $('.tip-ejs').innerHTML = d.ej.map(([e, p, q], i) => `<li style="--i:${i}"><span class="tip-emo" aria-hidden="true">${e}</span><p><b>${esc(p)}</b> ${esc(q)}</p></li>`).join('');
        $('.tip-fuente').textContent = d.fuente;
        panel.classList.toggle('gen', !!d.gen);
        panel.hidden = false;
        raiz.classList.add('con-panel');
        panel.classList.remove('anima');
        if (!ctx.reducido()) { void panel.offsetWidth; panel.classList.add('anima'); }
      }
      function cerrar() {
        st.k = -1;
        panel.hidden = true;
        raiz.classList.remove('con-panel');
        botones.forEach((b) => b.setAttribute('aria-pressed', 'false'));
      }
      botones.forEach((b) => b.addEventListener('click', () => abrir(Number(b.dataset.k))));
      ctx.acciones = { abrir, cerrar, abierto: () => st.k >= 0 };
    },
    salir(el, ctx) { if (ctx.acciones) ctx.acciones.cerrar(); },
    tecla(e, el, ctx) {
      const a = ctx.acciones;
      if (!a) return false;
      if (/^[1-4]$/.test(e.key)) { a.abrir(Number(e.key) - 1); return true; }
      if (e.key === 'Escape' && a.abierto()) { a.cerrar(); return true; }
      return false;
    },
  });
})();
