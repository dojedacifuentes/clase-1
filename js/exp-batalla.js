/* =====================================================================
   EXPERIENCIA · Batalla de prompts (tema 2, demostración de la versión 1 a la 2)
   El contenido está en la lámina (se ve igual en el PPTX); aquí solo se tapan las
   respuestas para votar antes y se marcan las diferencias al explicar.
   Teclas en la lámina: 1 y 2 destapan cada respuesta · E explica · R reinicia.
   ===================================================================== */
(function () {
  'use strict';
  Experiencias.registrar('batalla', {
    montar(el, ctx) {
      const cols = Array.from(el.querySelectorAll('.bat-col'));
      const slide = ctx.slide;
      cols.forEach((c, i) => {
        const tapa = document.createElement('button');
        tapa.type = 'button';
        tapa.className = 'bat-tapa';
        tapa.innerHTML = `<span>?</span><small>Ver la respuesta ${i + 1} <kbd>${i + 1}</kbd></small>`;
        tapa.addEventListener('click', () => destapar(i));
        c.querySelector('.bat-resp').appendChild(tapa);
        c.classList.add('tapada');
      });
      function destapar(i) {
        const c = cols[i];
        if (!c.classList.contains('tapada')) return;
        c.classList.remove('tapada');
        if (!ctx.reducido()) { c.classList.add('destapa'); setTimeout(() => c.classList.remove('destapa'), 700); }
      }
      function explicar() {
        cols.forEach((_, i) => destapar(i));
        slide.classList.toggle('bat-explicado');
      }
      function reiniciar() {
        slide.classList.remove('bat-explicado');
        cols.forEach((c) => c.classList.add('tapada'));
      }
      const b = slide.querySelector('.bat-explicar');
      if (b) b.addEventListener('click', explicar);
      ctx.acciones = { destapar, explicar, reiniciar };
    },
    tecla(e, el, ctx) {
      if (!ctx.acciones) return false;
      const k = e.key.toLowerCase();
      if (k === '1' || k === '2') { ctx.acciones.destapar(Number(k) - 1); return true; }
      if (k === 'e') { ctx.acciones.explicar(); return true; }
      if (k === 'r') { ctx.acciones.reiniciar(); return true; }
      return false;
    },
  });
})();
