/* =====================================================================
   EXPERIENCIA · Gancho: el taco que yo quería decir (lámina «¿Qué le pedí a la IA?»)
   La foto del taco mexicano se transforma, con un clic, en el taco vehicular de la
   Alameda de Santiago (img/taco-vehicular.jpg, editada en Flow desde la misma foto: mismo
   encuadre, luz y punto de fuga). Movimiento: la cámara empuja hacia el taco, pasa un
   destello y se abre sobre el taco de autos.
   Después de cerrar «Ver qué le pedí», la foto avisa que se puede hacer clic.
   Teclas en la lámina: C cambia (otra vez vuelve al taco).
   En el PPTX, el PDF y el celular queda solo la foto del taco.
   ===================================================================== */
(function () {
  'use strict';

  const VIAL = 'img/taco-vehicular.jpg';
  const ALT_VIAL = 'Imagen generada por IA: taco vehicular en la Alameda de Santiago a las 6 de la tarde, visto desde el volante, con la Torre Entel y la cordillera al fondo';

  Experiencias.registrar('gancho', {
    montar(fig, ctx) {
      const slide = ctx.slide;
      const base = fig.querySelector('img');
      const vial = new Image();
      vial.className = 'gv-vial';
      vial.decoding = 'async';
      vial.src = VIAL;
      vial.alt = ALT_VIAL;
      vial.setAttribute('aria-hidden', 'true');
      const luz = document.createElement('div');
      luz.className = 'gv-luz';
      const chip = document.createElement('p');
      chip.className = 'gv-chip';
      chip.setAttribute('aria-live', 'polite');
      fig.append(vial, luz, chip);
      fig.classList.add('gancho-fig');
      fig.setAttribute('aria-label', 'Foto: haz clic para ver el taco que yo quería decir');

      const st = { vial: false, revelado: false };
      function pintar() {
        if (st.vial) chip.innerHTML = 'Lo que yo quería decir 🚗';
        else if (st.revelado) chip.innerHTML = 'Clic en la foto <kbd>C</kbd>';
        chip.classList.toggle('visible', st.vial || st.revelado);
        vial.setAttribute('aria-hidden', String(!st.vial));
        base.setAttribute('aria-hidden', String(st.vial));
      }
      function alternar() {
        st.vial = !st.vial;
        fig.classList.remove('a-vial', 'a-taco');
        void fig.offsetWidth;   // reinicia las animaciones
        fig.classList.add(st.vial ? 'a-vial' : 'a-taco');
        pintar();
      }
      fig.addEventListener('click', alternar);

      // «Ver qué le pedí» abre la ventana del motor; al cerrarla, la foto avisa
      const ventana = document.getElementById('popup');
      const boton = slide.querySelector('[data-popup="gancho"]');
      let abierta = false;
      if (boton) boton.addEventListener('click', () => { abierta = true; });
      if (ventana) ventana.addEventListener('close', () => {
        if (!abierta) return;
        abierta = false;
        st.revelado = true;
        pintar();
      });

      ctx.acciones = { alternar };
      pintar();
    },
    tecla(e, el, ctx) {
      if (!ctx.acciones || e.key.toLowerCase() !== 'c') return false;
      ctx.acciones.alternar();
      return true;
    },
  });
})();
