/* =====================================================================
   EXPERIENCIA · Portada: el logo se enciende
   Usa dos piezas del kit «Logo animado Empoderatech», en su versión una tinta blanco (datos/logo-blanco.py):
   «latido» en reposo y «encendido» para el interruptor. El manual describe el isotipo
   como un interruptor encendido; aquí se apaga y se vuelve a encender.
     · Al entrar a la portada, el logo parte apagado y se enciende.
     · Un clic en el logo de arriba o en el logo 3D del video (o la tecla E): el logo se
       recoge, el interruptor se apaga y se enciende, y el video se apaga y se enciende con él.
   El SVG del encendido es un loop de 6,4 s; para pasarlo una sola vez desde el punto que
   corresponde se copia con otro retraso (animation-delay negativo) en un blob.
   En el PPTX, el PDF y el celular queda el logo fijo. Con movimiento reducido, también.
   ===================================================================== */
(function () {
  'use strict';

  const LATIDO = 'img/etech-logo-latido-blanco.svg';
  const ENCENDIDO = 'img/etech-logo-encendido-blanco.svg';
  const CICLO = 6400;          // ms del loop «encendido»
  const LLENO = 0.77;          // desde aquí hasta el final el logo está completo
  const DESDE_APAGADO = 0.44;  // interruptor apagado y letras escondidas
  const DESDE_LLENO = 0.23;    // el logo completo empieza a recogerse

  Experiencias.registrar('portada', {
    montar(el, ctx) {
      const slide = ctx.slide;
      const video = slide.querySelector('.video-portada');
      const st = { texto: null, url: null, t: 0 };
      st.listo = fetch(ENCENDIDO)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
        .then((t) => { st.texto = t; })
        .catch(() => {});   // sin el SVG (por ejemplo, abierta con doble clic) queda el latido

      // zona sobre el logo 3D del video
      const zona = document.createElement('button');
      zona.type = 'button';
      zona.className = 'portada-zona solo-web';
      zona.tabIndex = -1;
      zona.setAttribute('aria-label', 'Encender el logo');
      if (video) video.before(zona); else slide.appendChild(zona);

      function reposo() {
        clearTimeout(st.t);
        slide.classList.remove('logo-enciende', 'logo-interruptor');
        if (ctx.reducido()) { el.classList.remove('vivo'); el.src = el.dataset.fijo; }
        else { el.classList.add('vivo'); el.src = LATIDO; }
        if (st.url) { URL.revokeObjectURL(st.url); st.url = null; }
      }

      function encender(desde, clase) {
        if (ctx.reducido()) { reposo(); return; }
        clearTimeout(st.t);
        slide.classList.remove('logo-enciende', 'logo-interruptor');
        void slide.offsetWidth;   // reinicia la animación del video
        slide.classList.add(clase);
        el.classList.add('vivo');
        if (st.texto) {
          const svg = st.texto.replace(/(\d+)ms linear infinite both/g,
            (m, d) => `${d}ms linear -${Math.round(CICLO * desde)}ms 1 both`);
          const anterior = st.url;
          st.url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
          el.src = st.url;
          if (anterior) URL.revokeObjectURL(anterior);
        }
        st.t = setTimeout(reposo, Math.round(CICLO * (LLENO - desde)) + 300);
      }

      el.dataset.fijo = el.getAttribute('src');
      el.addEventListener('click', () => encender(DESDE_LLENO, 'logo-interruptor'));
      zona.addEventListener('click', () => { zona.blur(); encender(DESDE_LLENO, 'logo-interruptor'); });
      ctx.acciones = {
        entrada: () => st.listo.then(() => { if (slide.classList.contains('activa')) encender(DESDE_APAGADO, 'logo-enciende'); }),
        interruptor: () => encender(DESDE_LLENO, 'logo-interruptor'),
        reposo,
      };
      reposo();
    },
    entrar(el, ctx) { if (ctx.acciones) ctx.acciones.entrada(); },
    salir(el, ctx) { if (ctx.acciones) ctx.acciones.reposo(); },
    tecla(e, el, ctx) {
      if (!ctx.acciones || e.key.toLowerCase() !== 'e') return false;
      ctx.acciones.interruptor();
      return true;
    },
  });
})();
