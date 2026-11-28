/* =====================================================================
   EXPERIENCIA · La guillotina (tema 3, lámina «Longitud: el tope corta…»)
   A: una respuesta real de Gemini cortada por un tope de salida en tokens.
   B: la respuesta real al mismo pedido con «en máximo 50 palabras».
   Los tokens se aproximan (1 token ≈ 4 caracteres) y se dice en la lámina.
   Teclas en la lámina: ← → no (son del motor) · Q y W mueven el tope · R reinicia.
   ===================================================================== */
(function () {
  'use strict';

  const ETIQUETAS = ['Saludo', '«6 reglas clave»', 'Más de $50.000', 'Boleta o factura', 'Lo que no se devuelve',
    'Plazo de 5 días', 'F-12 a Contabilidad', 'Si se atrasan', 'Resumen', 'Pregunta final'];
  const ES_REGLA = [false, false, true, true, true, true, true, true, false, false];
  const REGLAS = [
    { t: 'Plazo de 5 días', re: /5 días hábiles/i },
    { t: 'Boleta o factura original', re: /original/i },
    { t: 'Aprobación sobre $50.000', re: /50\.000/ },
    { t: 'F-12 a Contabilidad', re: /F-12/ },
    { t: 'Atraso: mes siguiente', re: /mes siguiente/i },
    { t: 'Sin propinas ni multas', re: /propinas/i },
  ];
  const CAR_POR_TOKEN = 4;
  const miles = (n) => n.toLocaleString('es-CL');
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  function plantilla(largo, corto, totalTok, palabrasCorto) {
    return `
<div class="gui">
  <div class="inst gui-a">
    <div class="gui-cab"><p class="inst-et">A · Tope de salida (API o AI Studio)</p><p class="lectura gui-tope-n">150 tokens</p></div>
    <input class="gui-slider" type="range" min="40" max="${Math.ceil(totalTok / 10) * 10}" step="10" value="150" aria-label="Tope de salida en tokens">
    <ol class="gui-parrafos">
      ${largo.map((p, i) => `<li class="gui-p${ES_REGLA[i] ? ' regla' : ''}" data-i="${i}"><span class="gui-et">${ETIQUETAS[i] || 'Párrafo ' + (i + 1)}</span><span class="gui-pista"><i></i></span></li>`).join('')}
    </ol>
    <p class="inst-et">Así termina lo que alcanza a salir</p>
    <p class="gui-final"></p>
    <p class="gui-cuenta">Reglas que alcanzan a salir: <b class="gui-reglas-a">0</b> de 6</p>
  </div>
  <div class="gui-tijera" aria-hidden="true">✂</div>
  <div class="inst gui-b">
    <div class="gui-cab"><p class="inst-et">B · Instrucción en el prompt</p><p class="lectura">«en máximo 50 palabras»</p></div>
    <p class="gui-corto">${esc(corto)}</p>
    <p class="gui-cuenta"><b>${palabrasCorto}</b> palabras · <b class="gui-reglas-b">0</b> de 6 reglas</p>
    <ul class="gui-chips">${REGLAS.map((r) => `<li data-r="${r.t}">${r.t}</li>`).join('')}</ul>
  </div>
</div>
<p class="gui-pie"><b>El tope corta</b> donde se acaban los tokens, aunque sea a mitad de frase. <b>La instrucción resume</b>: conserva las ideas, pero igual se revisa.</p>
<p class="nota-ej gui-nota">Respuestas reales de Gemini (4 Hydrogen, 27-11-2026) al mismo pedido sobre un instructivo ficticio de 6 reglas (${miles(totalTok * CAR_POR_TOKEN)} caracteres ≈ ${totalTok} tokens). Tokens aproximados: 1 token ≈ 4 caracteres.</p>`;
  }

  Experiencias.registrar('guillotina', {
    montar(el, ctx) {
      const datos = window.DATOS_GEMINI && window.DATOS_GEMINI.respuestas;
      if (!datos) return;
      const textoLargo = datos['gastos-largo'].texto;
      const textoCorto = datos['gastos-50'].texto;
      const parrafos = textoLargo.split(/\n\n+/);
      const totalCar = textoLargo.length;
      const totalTok = Math.ceil(totalCar / CAR_POR_TOKEN);
      const palabrasCorto = textoCorto.trim().split(/\s+/).length;
      el.insertAdjacentHTML('beforeend', plantilla(parrafos, textoCorto, totalTok, palabrasCorto));
      const $ = (s) => el.querySelector(s);
      ctx.aislar($('.gui'));
      const slider = $('.gui-slider');
      const filas = Array.from(el.querySelectorAll('.gui-p'));
      // inicio y fin (en caracteres) de cada párrafo dentro del texto completo
      const tramos = [];
      let pos = 0;
      parrafos.forEach((p) => { const ini = textoLargo.indexOf(p, pos); tramos.push([ini, ini + p.length]); pos = ini + p.length; });

      // B: las reglas que conserva la versión corta
      const okB = REGLAS.filter((r) => r.re.test(textoCorto)).length;
      $('.gui-reglas-b').textContent = String(okB);
      el.querySelectorAll('.gui-chips li').forEach((li, k) => li.classList.toggle('ok', REGLAS[k].re.test(textoCorto)));

      let anterior = Infinity;
      function pintar() {
        const tope = Number(slider.value);
        const corte = Math.min(totalCar, tope * CAR_POR_TOKEN);
        $('.gui-tope-n').textContent = `${tope} tokens`;
        filas.forEach((f, i) => {
          const [a, b] = tramos[i];
          const parte = Math.max(0, Math.min(1, (corte - a) / (b - a)));
          const antes = f.classList.contains('cortado');
          f.style.setProperty('--w', `${parte * 100}%`);
          f.classList.toggle('entero', parte >= 1);
          f.classList.toggle('medio', parte > 0 && parte < 1);
          f.classList.toggle('cortado', parte <= 0);
          if (!antes && parte <= 0 && corte < anterior && !ctx.reducido()) {
            f.classList.remove('cae'); void f.offsetWidth; f.classList.add('cae');
          }
        });
        anterior = corte;
        const salida = textoLargo.slice(0, corte);
        const okA = REGLAS.filter((r) => r.re.test(salida)).length;
        $('.gui-reglas-a').textContent = String(okA);
        const cola = salida.replace(/\s+/g, ' ').slice(-96);
        $('.gui-final').textContent = (salida.length > 96 ? '…' : '') + cola;
        $('.gui-final').classList.toggle('completo', corte >= totalCar);
      }
      function mover(d) { slider.value = String(Number(slider.value) + d); pintar(); }
      slider.addEventListener('input', pintar);
      ctx.acciones = { mover, reiniciar: () => { slider.value = '150'; anterior = Infinity; pintar(); } };
      pintar();
    },
    tecla(e, el, ctx) {
      if (!ctx.acciones) return false;
      const k = e.key.toLowerCase();
      if (k === 'q') { ctx.acciones.mover(-20); return true; }
      if (k === 'w') { ctx.acciones.mover(20); return true; }
      if (k === 'r') { ctx.acciones.reiniciar(); return true; }
      return false;
    },
  });
})();
