/* =====================================================================
   EXPERIENCIA · El aula: dónde está cada entrega (apertura)
   Cada paso del recorrido abre una captura real del aula (formacion.empoderatech.com,
   vista de estudiante, 27-11-2026) dentro de una ventana de navegador.
   La nota y el comentario son de una entrega de prueba de la cuenta de prueba.
   Teclas en la lámina: 1 a 5 abren un paso · con la ventana abierta, ← → cambian de
   paso y Esc la cierra (cerrada, las flechas vuelven a ser del motor).
   ===================================================================== */
(function () {
  'use strict';

  const AULA = 'formacion.empoderatech.com';
  const PASOS = [
    { img: 'img/aula-modulo.jpg', ruta: '/course/section.php?id=2', t: 'Módulo 1',
      d: 'Entras al módulo desde el curso: arriba está el reto de Camila y los cuatro temas.' },
    { img: 'img/aula-tema.jpg', ruta: '/course/section.php?id=2#module-10', t: 'El tema',
      d: 'Cada tema dice qué entregas y cómo se evalúa. Debajo vienen su contenido y su quiz.' },
    { img: 'img/aula-practica.jpg', ruta: '/mod/page/view.php?id=247', t: 'Práctica evaluada',
      d: 'La consigna (lo que vas a hacer y lo que entregas) y la rúbrica con sus tres criterios.' },
    { img: 'img/aula-entrega.jpg', ruta: '/mod/assign/view.php?id=321', t: 'Entrega y revisión docente',
      d: 'Aquí subes tu PDF o Word con «Agregar entrega». Debajo ves el estado de la entrega.' },
    { img: 'img/aula-nota.jpg', ruta: '/grade/report/user/index.php?id=2', t: 'Nota y comentario',
      d: 'La nota y el comentario llegan en Calificaciones, en hasta 3 días hábiles.', prueba: true },
  ];
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  Experiencias.registrar('aula', {
    montar(el, ctx) {
      const slide = ctx.slide;
      const tarjetas = Array.from(el.querySelectorAll('.pipe-paso'));
      tarjetas.forEach((t, i) => {
        t.classList.add('aula-paso');
        t.setAttribute('role', 'button');
        t.setAttribute('aria-label', `Ver en el aula: ${PASOS[i] ? PASOS[i].t : ''}`);
        t.insertAdjacentHTML('beforeend', `<span class="aula-ver" aria-hidden="true">Ver en el aula <kbd>${i + 1}</kbd></span>`);
        t.addEventListener('click', () => abrir(i));
      });

      const caja = document.createElement('div');
      caja.className = 'aula-caja';
      caja.hidden = true;
      caja.innerHTML = `
<div class="aula-panel" role="dialog" aria-modal="false" aria-label="Captura real del aula">
  <div class="aula-pestanas" role="tablist">
    ${PASOS.map((p, i) => `<button type="button" role="tab" class="aula-pestana" data-i="${i}"><span class="aula-n">${i + 1}</span>${esc(p.t)}</button>`).join('')}
    <button type="button" class="aula-cerrar" aria-label="Cerrar">✕ <kbd>Esc</kbd></button>
  </div>
  <figure class="aula-ventana">
    <div class="aula-barra"><span class="aula-puntos" aria-hidden="true"><i></i><i></i><i></i></span><span class="aula-url"><b>${AULA}</b><span class="aula-ruta"></span></span></div>
    <img class="aula-img" alt="">
  </figure>
  <p class="aula-pie"><span class="aula-et"></span><span class="aula-desc"></span></p>
</div>`;
      slide.appendChild(caja);
      ctx.aislar(caja);
      const img = caja.querySelector('.aula-img');
      const st = { i: -1 };

      function pintar() {
        const p = PASOS[st.i];
        img.src = p.img;
        img.alt = `Captura real del aula: ${p.t}`;
        caja.querySelector('.aula-ruta').textContent = p.ruta;
        caja.querySelector('.aula-et').textContent = p.prueba ? 'Captura real · entrega de prueba' : 'Captura real · vista de estudiante';
        caja.querySelector('.aula-desc').textContent = p.d;
        caja.querySelectorAll('.aula-pestana').forEach((b, k) => b.setAttribute('aria-selected', String(k === st.i)));
        tarjetas.forEach((t, k) => t.classList.toggle('aula-activa', k === st.i));
      }
      function abrir(i) {
        st.i = Math.max(0, Math.min(PASOS.length - 1, i));
        pintar();
        if (caja.hidden) {
          caja.hidden = false;
          if (!ctx.reducido()) { caja.classList.remove('entra'); void caja.offsetWidth; caja.classList.add('entra'); }
        }
      }
      function cerrar() {
        caja.hidden = true;
        st.i = -1;
        tarjetas.forEach((t) => t.classList.remove('aula-activa'));
      }
      caja.addEventListener('click', (e) => {
        const b = e.target.closest('.aula-pestana');
        if (b) { abrir(Number(b.dataset.i)); return; }
        if (e.target.closest('.aula-cerrar') || e.target === caja) cerrar();
      });
      // precarga discreta, para que el cambio de paso sea instantáneo
      PASOS.forEach((p) => { const im = new Image(); im.decoding = 'async'; im.src = p.img; });
      ctx.acciones = { abrir, cerrar, abierta: () => !caja.hidden, actual: () => st.i };
    },
    salir(el, ctx) { if (ctx.acciones) ctx.acciones.cerrar(); },
    tecla(e, el, ctx) {
      const a = ctx.acciones;
      if (!a) return false;
      if (/^[1-5]$/.test(e.key)) { a.abrir(Number(e.key) - 1); return true; }
      if (!a.abierta()) return false;
      if (e.key === 'Escape') { a.cerrar(); return true; }
      if (e.key === 'ArrowRight') { a.abrir(a.actual() + 1); return true; }
      if (e.key === 'ArrowLeft') { a.abrir(a.actual() - 1); return true; }
      return false;
    },
  });
})();
