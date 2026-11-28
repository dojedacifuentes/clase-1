/* =====================================================================
   EXPERIENCIA · El multiverso de las respuestas (tema 3, lámina «Iteración»)
   El mismo pedido, tres conversaciones nuevas, tres respuestas reales de Gemini.
   Después, el pedido ajustado y su respuesta: regenerar no es lo mismo que iterar.
   Teclas en la lámina: G regenera (muestra el universo siguiente) · D diferencias ·
   A ajusta el pedido · R reinicia.
   ===================================================================== */
(function () {
  'use strict';

  const CLAVES = ['aviso-a', 'aviso-b', 'aviso-c'];
  const AGREGADO = 'Pon el día y la hora en la primera línea y termina diciendo que las dudas se las hagan a Andrés.';
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');
  const palabras = (t) => t.trim().split(/\s+/).length;

  /* Marca las palabras que no aparecen en las otras respuestas */
  function conDiferencias(texto, otros) {
    const comunes = new Set();
    otros.forEach((o) => o.split(/\s+/).forEach((w) => comunes.add(norm(w))));
    return texto.split(/(\n\n)/).map((tramo) => (tramo === '\n\n' ? '<br><br>' : tramo.split(/(\s+)/).map((w) => {
      if (/^\s+$/.test(w) || !norm(w)) return esc(w);
      return comunes.has(norm(w)) ? esc(w) : `<mark>${esc(w)}</mark>`;
    }).join(''))).join('');
  }
  const simple = (t) => esc(t).replace(/\n\n/g, '<br><br>');

  Experiencias.registrar('multiverso', {
    montar(el, ctx) {
      const R = window.DATOS_GEMINI && window.DATOS_GEMINI.respuestas;
      if (!R) return;
      const prompt = R['aviso-a'].prompt;
      const textos = CLAVES.map((k) => R[k].texto);
      el.insertAdjacentHTML('beforeend', `
<div class="mv-pedido inst">
  <p class="inst-et">El mismo pedido</p>
  <p class="mv-prompt">${esc(prompt)}<span class="mv-agregado" hidden> ${esc(AGREGADO)}</span></p>
  <p class="nota-ej">Gemini · 4 Hydrogen · 27-11-2026 · cada respuesta en una conversación nueva</p>
</div>
<div class="mv-universos">
  ${CLAVES.map((k, i) => `<article class="mv-u inst${i ? ' oculto' : ''}" data-i="${i}">
    <header><span class="mv-letra">${'ABC'[i]}</span><span class="inst-et">Universo ${'ABC'[i]}</span><span class="lectura mv-n">${palabras(textos[i])} palabras</span></header>
    <p class="mv-texto">${simple(textos[i])}</p>
    <button type="button" class="mv-elegir" aria-pressed="false">Elegir esta</button>
  </article>`).join('')}
  <article class="mv-ajuste inst" hidden>
    <header><span class="mv-letra">✎</span><span class="inst-et">Iterar con ajuste · el pedido cambió</span><span class="lectura mv-n">${palabras(R['aviso-ajustado'].texto)} palabras</span></header>
    <p class="mv-texto">${simple(R['aviso-ajustado'].texto)}</p>
  </article>
</div>
<div class="mv-acciones">
  <button type="button" class="btn-inst primario mv-regen">Regenerar <kbd>G</kbd></button>
  <button type="button" class="btn-inst mv-dif" aria-pressed="false">Ver diferencias <kbd>D</kbd></button>
  <button type="button" class="btn-inst mv-ajustar">Ajustar el pedido <kbd>A</kbd></button>
  <button type="button" class="btn-inst mv-reset" aria-label="Reiniciar">↺ <kbd>R</kbd></button>
  <p class="mv-leyenda"><b>Regenerar:</b> mismo pedido, otra versión. <b>Iterar:</b> cambias una parte del pedido.</p>
</div>`);
      const $ = (s) => el.querySelector(s);
      const us = Array.from(el.querySelectorAll('.mv-u'));
      ctx.aislar($('.mv-universos'));
      const st = { visibles: 1, dif: false, ajuste: false };

      function pintarTextos() {
        us.forEach((u, i) => {
          const otros = textos.filter((_, k) => k !== i && k < st.visibles);
          u.querySelector('.mv-texto').innerHTML = st.dif && otros.length ? conDiferencias(textos[i], otros) : simple(textos[i]);
        });
      }
      function regenerar() {
        if (st.ajuste) quitarAjuste();
        if (st.visibles >= us.length) return;
        const u = us[st.visibles];
        u.classList.remove('oculto');
        if (!ctx.reducido()) { u.classList.remove('llega'); void u.offsetWidth; u.classList.add('llega'); }
        st.visibles += 1;
        $('.mv-regen').disabled = st.visibles >= us.length;
        pintarTextos();
      }
      function diferencias() {
        st.dif = !st.dif;
        $('.mv-dif').setAttribute('aria-pressed', String(st.dif));
        pintarTextos();
      }
      function ajustar() {
        st.ajuste = !st.ajuste;
        $('.mv-agregado').hidden = !st.ajuste;
        $('.mv-ajuste').hidden = !st.ajuste;
        el.querySelector('.mv-universos').classList.toggle('con-ajuste', st.ajuste);
        $('.mv-ajustar').textContent = st.ajuste ? 'Volver a los universos' : 'Ajustar el pedido';
      }
      function quitarAjuste() { if (st.ajuste) ajustar(); }
      function reiniciar() {
        quitarAjuste();
        st.visibles = 1; st.dif = false;
        us.forEach((u, i) => { u.classList.toggle('oculto', i > 0); u.classList.remove('elegida'); u.querySelector('.mv-elegir').setAttribute('aria-pressed', 'false'); });
        $('.mv-regen').disabled = false;
        $('.mv-dif').setAttribute('aria-pressed', 'false');
        pintarTextos();
      }
      us.forEach((u) => u.querySelector('.mv-elegir').addEventListener('click', () => {
        us.forEach((x) => { x.classList.toggle('elegida', x === u); x.querySelector('.mv-elegir').setAttribute('aria-pressed', String(x === u)); });
      }));
      $('.mv-regen').addEventListener('click', regenerar);
      $('.mv-dif').addEventListener('click', diferencias);
      $('.mv-ajustar').addEventListener('click', ajustar);
      $('.mv-reset').addEventListener('click', reiniciar);
      ctx.acciones = { regenerar, diferencias, ajustar, reiniciar };
    },
    tecla(e, el, ctx) {
      if (!ctx.acciones) return false;
      const k = e.key.toLowerCase();
      if (k === 'g') { ctx.acciones.regenerar(); return true; }
      if (k === 'd') { ctx.acciones.diferencias(); return true; }
      if (k === 'a') { ctx.acciones.ajustar(); return true; }
      if (k === 'r') { ctx.acciones.reiniciar(); return true; }
      return false;
    },
  });
})();
