/* =====================================================================
   EXPERIENCIA · El curso en un vistazo (lámina 3 «¿Dónde estamos?»)
   Los seis módulos del curso. Un clic en un módulo abre sus aprendizajes esperados,
   cada uno unido a su entrega en el aula (la práctica evaluada de su tema, que se
   sube en «Entrega y revisión docente»): 22 aprendizajes esperados, 22 entregas.
   Un clic en un aprendizaje esperado muestra su enunciado completo.
   Datos tal como están en el aula del curso (formacion.empoderatech.com, 06-11-2026),
   del repositorio curso-ia-generativa-laboral: entregables/moodle/aula.json (módulos,
   temas y prácticas evaluadas), data/curso.json (enunciados) y data/retos.json (el
   personaje y la pregunta del reto de cada módulo). Las fotos son los banners de cada
   módulo en el aula (img/banner-modulo-N.jpg).
   Teclas en la lámina: 1 a 6 abren un módulo · Enter pasa al siguiente.
   ===================================================================== */
(function () {
  'use strict';

  // Cada aprendizaje esperado: [su tema, el nombre de su entrega en el aula, su enunciado]
  const MODULOS = [
    {
      nombre: 'Introducción a la IA generativa y prompt básico', quien: 'Camila', hoy: true, foco: '50% 20%',
      pregunta: '¿Cómo se le pide bien a la IA y cómo se revisa lo que entrega?',
      ae: [
        ['Fundamentos de IA generativa', 'Tres usos y dos límites en tu cargo',
          'Explicar el funcionamiento general, los tipos y los límites de la IA generativa, ejemplificando sus usos en tareas laborales cotidianas.'],
        ['Prompts efectivos', 'Una plantilla para la tarea que más repites',
          'Formular prompts efectivos con rol, contexto, tarea y formato para obtener respuestas útiles en tareas laborales simples.'],
        ['Parámetros de generación', 'La configuración de una tarea de tu cargo',
          'Ajustar parámetros de generación (temperatura, longitud o iteración) para adecuar las respuestas a distintos objetivos de una tarea.'],
        ['Validación de resultados', 'Valida antes de usarlo en tu trabajo',
          'Validar resultados generados por IA, contrastándolos con fuentes confiables, para detectar alucinaciones, errores y sesgos.'],
      ],
    },
    {
      nombre: 'Comunicación y redacción profesional', quien: 'Andrés', foco: '50% 16%',
      pregunta: '¿Puede la IA ayudarle a escribir mejor, y no solo más rápido?',
      ae: [
        ['Redacción y comunicación con IA', 'Un texto de tu semana, revisado antes de enviarlo',
          'Redactar correos, minutas o informes con apoyo de IA, ajustando tono, registro y audiencia.'],
        ['Prompting avanzado para textos', 'Tu plantilla, versión 1 y versión 2',
          'Aplicar técnicas de prompting avanzado (ejemplos, restricciones, encadenamiento) para mejorar la calidad y consistencia de textos profesionales.'],
        ['Presentaciones con IA', 'Depura una presentación de tu trabajo',
          'Estructurar presentaciones con apoyo de IA a partir de un mensaje clave y una audiencia definida.'],
        ['Planillas de cálculo con IA', 'Una fórmula para tu planilla, comprobada',
          'Resolver análisis en planillas de cálculo con fórmulas generadas por IA, verificando su exactitud.'],
      ],
    },
    {
      nombre: 'Investigación y análisis de información', quien: 'Rosa', foco: '50% 24%',
      pregunta: '¿Cómo se investiga con IA y cómo se sabe qué fuente creerle?',
      ae: [
        ['Herramientas de IA para investigar', 'Una pregunta real de tu cargo',
          'Utilizar herramientas de IA para investigar (buscadores con citas, asistentes sobre fuentes propias) y levantar información sobre un problema de su sector.'],
        ['Recopilar, validar y sintetizar', 'Contrasta lo que levantaste en tu trabajo',
          'Contrastar y sintetizar información de múltiples fuentes aplicando criterios de confiabilidad.'],
        ['Organizar y presentar información', 'Un informe breve para tu jefatura',
          'Organizar y presentar hallazgos en un informe breve con fuentes citadas y mensajes clave.'],
        ['Análisis crítico y privacidad', 'El mapa de la información de tu cargo',
          'Evaluar críticamente los resultados de la IA y los riesgos de privacidad al usar información laboral, proponiendo prácticas de uso seguro.'],
      ],
    },
    {
      nombre: 'Contenido visual, sonoro y audiovisual', quien: 'Camila', foco: '50% 32%',
      pregunta: '¿De quién son la voz, la música y las imágenes que genera, y qué puede publicar?',
      ae: [
        ['Ecosistema multimedia con IA', 'La ficha de una pieza de tu cargo',
          'Seleccionar herramientas de IA para contenido multimedia según el tipo de pieza, sus licencias y sus riesgos de uso.'],
        ['Imágenes y gráficos', 'Una pieza para una campaña de tu área',
          'Producir imágenes y gráficos con IA para una campaña interna, aplicando criterios de diseño y uso ético.'],
        ['Audio y música', 'La locución de un aviso de tu trabajo',
          'Generar audio, voz y música con IA para una pieza de comunicación, cuidando derechos de voz y atribución.'],
        ['Clips y video breve', 'Un clip de 60 segundos para tu equipo',
          'Elaborar un clip de 60 segundos que integre guion, voz, música e imagen generados con IA.'],
      ],
    },
    {
      nombre: 'Automatización de tareas repetitivas', quien: 'Andrés', foco: '50% 36%',
      pregunta: '¿Qué conviene automatizar y en qué paso tiene que revisar una persona?',
      ae: [
        ['Potencial de automatización', 'La matriz de tu propio cargo',
          'Identificar tareas repetitivas con potencial de automatización, priorizándolas según impacto y riesgo.'],
        ['Flujos simples con IA', 'Un flujo para una tarea de tu cargo',
          'Construir un flujo simple con una herramienta no-code que conecte IA con correo, planillas o calendario.'],
        ['Supervisión humana y riesgos', 'Supervisión y contingencia para tu flujo',
          'Incorporar puntos de supervisión humana y controles de riesgo en un flujo automatizado, evaluando su efecto.'],
      ],
    },
    {
      nombre: 'Taller de IA generativa para entornos laborales', quien: 'Camila', foco: '50% 26%',
      pregunta: '¿Cómo se mide una mejora y cómo se cuenta en tres minutos?',
      ae: [
        ['Oportunidad de mejora con IA', 'El diagnóstico y la meta de tu proyecto',
          'Diagnosticar una oportunidad de mejora en un contexto laboral real (su cargo actual) que pueda abordarse con IA, definiendo situación inicial y metas.'],
        ['Implementar el flujo', 'Implementa y documenta tu propio flujo',
          'Implementar un flujo de trabajo con IA para la oportunidad priorizada, con supervisión humana y registro de decisiones.'],
        ['Resultados y aprendizajes', 'El cierre de tu proyecto: resultados, pitch y portafolio',
          'Evaluar los resultados del proyecto y comunicarlos mediante un pitch y un portafolio, proponiendo mejoras.'],
      ],
    },
  ];
  const TOTAL = MODULOS.reduce((n, m) => n + m.ae.length, 0);   // 22
  const PASO_ONDA = 45;   // ms entre un cuadrito y el siguiente (igual que en el css)
  const INICIO_ONDA = 260;
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  Experiencias.registrar('curso', {
    montar(el, ctx) {
      el.insertAdjacentHTML('beforeend', `
<p class="cur-regla">
  <span class="cur-regla-p"><svg class="i"><use href="#i-graduation-cap"/></svg><span><b>1</b> aprendizaje esperado</span></span>
  <span class="cur-igual" aria-hidden="true">=</span>
  <span class="cur-regla-p cur-r-ent"><svg class="i"><use href="#i-upload"/></svg><span><b>1</b> entrega en el aula</span></span>
</p>
<div class="cur">
  <div class="cur-izq">
    <p class="inst-et cur-et">El curso · ${MODULOS.length} módulos</p>
    <ol class="cur-mods">
      ${MODULOS.map((m, k) => `<li><button type="button" class="cur-mod" data-k="${k}" aria-pressed="false" style="--i:${k}">
        <span class="cur-n">${k + 1}</span>
        <span class="cur-nom">${esc(m.nombre)}</span>
        <span class="cur-pips" aria-hidden="true">${m.ae.map((_, j) => `<i style="--j:${j}"></i>`).join('')}</span>
        ${m.hoy ? '<span class="cur-aqui">Estás aquí</span>' : ''}
      </button></li>`).join('')}
    </ol>
    <div class="inst cur-totales">
      <p><b>${MODULOS.length}</b><span>módulos</span></p>
      <p class="cur-t-ae"><b class="cur-cuenta">${TOTAL}</b><span>aprendizajes esperados</span></p>
      <p class="cur-t-ent"><b class="cur-cuenta">${TOTAL}</b><span>entregas en el aula</span></p>
    </div>
  </div>
  <div class="cur-panel">
    <div class="cur-hero"><span class="cur-reto"></span><span class="cur-hoy" hidden>Hoy</span></div>
    <div class="cur-cuerpo">
      <h2 class="cur-tit"><span class="cur-modn"></span><span class="cur-nombre"></span></h2>
      <p class="cur-preg"></p>
      <ol class="cur-aes" aria-label="Aprendizajes esperados del módulo y su entrega en el aula"></ol>
      <p class="cur-pie"><svg class="i"><use href="#i-folder-open"/></svg><span>Cada entrega se sube en el aula, en su tema: <b>«Entrega y revisión docente»</b>.</span></p>
    </div>
    <p class="sr cur-aviso" aria-live="polite"></p>
  </div>
</div>`);
      const $ = (s) => el.querySelector(s);
      const izq = $('.cur-izq');
      const botones = Array.from(el.querySelectorAll('.cur-mod'));
      const panel = $('.cur-panel');
      const hero = $('.cur-hero');
      const reto = $('.cur-reto');
      const hoy = $('.cur-hoy');
      const lista = $('.cur-aes');
      const cuentas = Array.from(el.querySelectorAll('.cur-cuenta'));
      el.querySelectorAll('.cur-pips i').forEach((p, i) => p.style.setProperty('--o', i));
      ctx.aislar($('.cur'));
      const st = { k: 0, gen: 0, raf: 0 };

      function foto(k) {
        const gen = ++st.gen;
        const img = new Image();
        img.className = 'cur-foto';
        img.alt = '';
        img.decoding = 'async';
        img.style.objectPosition = MODULOS[k].foco;
        img.addEventListener('load', () => {
          img.classList.add('lista');
          // las fotos anteriores se van cuando la nueva ya las tapa
          setTimeout(() => {
            if (gen !== st.gen) return;
            hero.querySelectorAll('.cur-foto').forEach((f) => { if (f !== img) f.remove(); });
          }, 700);
        });
        img.src = `img/banner-modulo-${k + 1}.jpg`;
        hero.insertBefore(img, reto);
      }

      function abrir(k, animar = true) {
        k = (k + MODULOS.length) % MODULOS.length;
        const m = MODULOS[k];
        st.k = k;
        botones.forEach((b, i) => {
          b.setAttribute('aria-pressed', String(i === k));
          b.classList.toggle('lleno', i === k);
        });
        foto(k);
        reto.textContent = `El reto de ${m.quien}`;
        hoy.hidden = !m.hoy;
        $('.cur-modn').textContent = `Módulo ${k + 1}`;
        $('.cur-nombre').textContent = m.nombre;
        $('.cur-preg').textContent = m.pregunta;
        lista.innerHTML = m.ae.map(([t, e, tx], j) => `<li style="--j:${j}"><button type="button" class="cur-ae" aria-expanded="false">
          <span class="cur-ae-n">${j + 1}</span>
          <span class="cur-ae-t">${esc(t)}</span>
          <span class="cur-flecha" aria-hidden="true"><i></i></span>
          <span class="cur-ent"><svg class="i"><use href="#i-upload"/></svg><span><span class="sr">Su entrega: </span>${esc(e)}</span></span>
          <span class="cur-ae-tx"><span>${esc(tx)}</span></span>
        </button></li>`).join('');
        panel.classList.remove('anima');
        if (animar && !ctx.reducido()) { void panel.offsetWidth; panel.classList.add('anima'); }
        $('.cur-aviso').textContent = `Módulo ${k + 1}: ${m.nombre}. ${m.ae.length} aprendizajes esperados y ${m.ae.length} entregas en el aula.`;
      }

      // al llegar a la lámina: entran los módulos, la onda recorre las 22 entregas y los totales cuentan
      function llegar() {
        cancelAnimationFrame(st.raf);
        izq.classList.remove('onda');
        el.classList.remove('cur-llega');
        if (ctx.reducido()) { cuentas.forEach((c) => { c.textContent = TOTAL; }); return; }
        void izq.offsetWidth;
        izq.classList.add('onda');
        el.classList.add('cur-llega');
        const t0 = performance.now();
        const paso = (t) => {
          const n = Math.max(0, Math.min(TOTAL, Math.floor((t - t0 - INICIO_ONDA) / PASO_ONDA) + 1));
          cuentas.forEach((c) => { c.textContent = n; });
          if (n < TOTAL) st.raf = requestAnimationFrame(paso);
        };
        cuentas.forEach((c) => { c.textContent = 0; });
        st.raf = requestAnimationFrame(paso);
      }

      izq.addEventListener('click', (e) => {
        const b = e.target.closest('.cur-mod');
        if (b) abrir(Number(b.dataset.k));
      });
      lista.addEventListener('click', (e) => {
        const b = e.target.closest('.cur-ae');
        if (!b) return;
        const estaba = b.getAttribute('aria-expanded') === 'true';
        lista.querySelectorAll('.cur-ae').forEach((x) => x.setAttribute('aria-expanded', 'false'));
        if (!estaba) b.setAttribute('aria-expanded', 'true');
      });
      // las fotos de los otros módulos quedan listas para el clic
      MODULOS.forEach((_, k) => { const im = new Image(); im.decoding = 'async'; im.src = `img/banner-modulo-${k + 1}.jpg`; });

      abrir(0, false);
      ctx.acciones = {
        abrir,
        actual: () => st.k,
        llegar,
        parar: () => cancelAnimationFrame(st.raf),
      };
    },
    entrar(el, ctx) {
      if (!ctx.acciones) return;
      ctx.acciones.llegar();
      ctx.acciones.abrir(ctx.acciones.actual());
    },
    salir(el, ctx) {
      if (!ctx.acciones) return;
      ctx.acciones.parar();
      el.querySelectorAll('.cur-cuenta').forEach((c) => { c.textContent = TOTAL; });
    },
    tecla(e, el, ctx) {
      const a = ctx.acciones;
      if (!a) return false;
      if (/^[1-6]$/.test(e.key)) { a.abrir(Number(e.key) - 1); return true; }
      if (e.key === 'Enter') { a.abrir(a.actual() + 1); return true; }
      return false;
    },
  });
})();
