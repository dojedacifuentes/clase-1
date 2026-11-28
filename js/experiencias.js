/* =====================================================================
   EXPERIENCIAS INTERACTIVAS · base común
   Una experiencia vive en una lámina dentro de <div class="vista-exp" data-exp="nombre">.
   Si la lámina conserva su contenido anterior, va en <div class="vista-original">: se ve en
   el PPTX, en el PDF, en el celular y con el botón «Ver lámina original».

   Cada experiencia se registra en su propio archivo (js/exp-*.js):

     Experiencias.registrar('nombre', {
       montar(el, ctx)  { … },   // la primera vez que su lámina queda a la vista
       entrar(el, ctx)  { … },   // cada vez que se entra (reanudar animaciones)
       salir(el, ctx)   { … },   // cada vez que se sale (pausar, liberar)
       tecla(e, el, ctx) { … },  // teclas propias mientras la lámina está activa;
                                 // devolver true si la usó (no llega al motor)
     });

   ctx trae: slide, reducido() (movimiento reducido), aislar(nodo) (la rueda y el
   deslizar dentro del nodo no cambian de lámina) y la marca de tiempo de montaje.
   No se edita por experiencia: lo propio de cada una va en su archivo.
   ===================================================================== */
(function () {
  'use strict';

  const raiz = document.documentElement;
  const params = new URLSearchParams(location.search);
  const exportar = params.has('export') || raiz.classList.contains('modo-export');
  const movReducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const flujo = window.matchMedia('(max-width: 760px) and (orientation: portrait)');
  const registro = Object.create(null);
  const vivas = [];

  function aislar(nodo) {
    if (!nodo || nodo.dataset.aislado) return;
    nodo.dataset.aislado = '1';
    ['wheel', 'touchstart', 'touchend'].forEach((t) =>
      nodo.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  }

  window.Experiencias = {
    registrar(nombre, def) { registro[nombre] = def; },
    reducido: () => movReducido.matches,
    aislar,
    exportar,
  };

  /* Botón para alternar entre la experiencia y la lámina original */
  function botonAlternar(slide) {
    if (slide.querySelector(':scope > .alternar-vista')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'alternar-vista solo-web';
    const pintar = () => {
      const original = slide.classList.contains('ver-original');
      b.innerHTML = original
        ? '<span aria-hidden="true">✦</span> Ver la experiencia'
        : '<span aria-hidden="true">◧</span> Ver lámina original';
      b.setAttribute('aria-pressed', String(original));
    };
    b.addEventListener('click', () => { slide.classList.toggle('ver-original'); pintar(); });
    pintar();
    slide.appendChild(b);
  }

  function iniciar() {
    document.querySelectorAll('.escenario > .slide [data-exp]').forEach((el) => {
      const slide = el.closest('.slide');
      if (!slide) return;
      slide.classList.add('con-exp');
      if (slide.querySelector('.vista-original')) botonAlternar(slide);
      if (exportar) return;
      const def = registro[el.dataset.exp];
      if (!def) { console.warn(`Experiencia sin registrar: ${el.dataset.exp}`); return; }
      const ctx = { slide, reducido: () => movReducido.matches, aislar, montada: 0 };
      const viva = { el, def, ctx, activa: false };
      vivas.push(viva);
      const revisar = () => {
        const ahora = !flujo.matches && slide.classList.contains('activa') && !slide.classList.contains('ver-original');
        if (ahora && !ctx.montada) {
          try { def.montar && def.montar(el, ctx); } catch (err) { console.error(`No se pudo montar ${el.dataset.exp}`, err); }
          ctx.montada = Date.now();
        }
        if (ahora !== viva.activa) {
          viva.activa = ahora;
          try {
            if (ahora) { if (def.entrar) def.entrar(el, ctx); }
            else if (def.salir) def.salir(el, ctx);
          } catch (err) { console.error(`Error en ${el.dataset.exp}`, err); }
        }
      };
      new MutationObserver(revisar).observe(slide, { attributes: true, attributeFilter: ['class'] });
      flujo.addEventListener('change', revisar);
      revisar();
    });

    /* Teclas propias de la experiencia activa: se atienden antes que el motor */
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const v = vivas.find((x) => x.activa);
      if (!v || !v.def.tecla) return;
      if (v.def.tecla(e, v.el, v.ctx) === true) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }

  /* Videos de lámina (data-video-lamina): corren solo con su lámina a la vista y quietos con movimiento reducido */
  function videos() {
    document.querySelectorAll('.escenario > .slide video[data-video-lamina]').forEach((v) => {
      const slide = v.closest('.slide');
      const revisar = () => {
        const ver = !exportar && slide.classList.contains('activa') && !movReducido.matches;
        if (ver) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
        else v.pause();
      };
      new MutationObserver(revisar).observe(slide, { attributes: true, attributeFilter: ['class'] });
      movReducido.addEventListener('change', revisar);
      revisar();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(() => { iniciar(); videos(); }, 0));
  else setTimeout(() => { iniciar(); videos(); }, 0);
})();
