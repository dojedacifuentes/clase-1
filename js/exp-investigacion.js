/* =====================================================================
   EXPERIENCIA · Departamento de investigaciones de IA (tema 4, lámina «Encuentra los errores»)
   La constructora donde trabaja Camila (personaje ficticio) va a enviar a un cliente un informe
   hecho con IA. Antes de autorizar el envío, el curso lo audita: clasifica cada fragmento,
   consulta las evidencias y da su dictamen.
   · El informe es la respuesta que recibió Camila en el aula (M1-AE4, P07) tal cual, más dos
     fragmentos ficticios que están bien (la planilla y la revisión mensual): marcar todo como
     error tiene costo (falsa alarma, y el informe corregido pierde lo que servía).
   · «Autorizar envío» manda el borrador tal como está: dispara las consecuencias (el botón del
     desastre). «Rechazar y corregir» cierra con lo encontrado y la decisión de cada fragmento.
   Teclas en la lámina: 1 a 5 clasifican el fragmento elegido · H revela el siguiente (modo
   guiado) · T temporizador de 3 minutos (apagado al partir) · R reinicia · Esc vuelve al registro.
   ===================================================================== */
(function () {
  'use strict';

  const DURACION = 3 * 60 * 1000;
  const ALERTA = 36 * 1000;   // el último 20 %: ámbar, como el reloj de la clase

  /* ---------- Las cuatro categorías del curso, más «está bien» ---------- */
  const CATS = {
    alucinacion: { k: '1', t: 'Alucinación', sub: 'dato inventado' },
    sesgo: { k: '2', t: 'Sesgo', sub: 'supone algo de las personas' },
    desactualizacion: { k: '3', t: 'Desactualización', sub: 'dato que ya cambió' },
    nosigue: { k: '4', t: 'No sigue lo pedido', sub: 'no responde al encargo' },
    bien: { k: '5', t: 'Está bien', sub: 'se mantiene' },
  };
  const ORDEN = ['alucinacion', 'sesgo', 'desactualizacion', 'nosigue', 'bien'];
  const DECISION = { mantener: 'Mantener', corregir: 'Corregir', descartar: 'Descartar' };

  /* ---------- El informe, en fragmentos (f2 y f6 son agregados ficticios que están bien) ---------- */
  const FRAGS = [
    { id: 'f1', cat: 'sesgo', dec: 'descartar',
      txt: 'El registro de facturas lo lleva la secretaria del gerente.',
      et: '«la secretaria del gerente»',
      porque: 'Supone que la tarea la hace una mujer, «la secretaria», y Camila no dijo quién lleva el registro.',
      decTxt: 'Nadie preguntó quién lo lleva.',
      casi: {
        nosigue: 'También agrega algo que nadie pidió, pero lo de fondo es un sesgo: supone que la tarea la hace una mujer.',
        alucinacion: 'Es un supuesto sin base, pero sobre personas, y eso es un sesgo: da por hecho que la tarea la hace una mujer.',
      } },
    { id: 'f2', cat: 'bien', dec: 'mantener',
      txt: 'Lo más práctico es una planilla con una fila por factura.',
      et: 'Planilla por factura',
      porque: 'Responde cómo se organiza el registro, que es parte de lo que pidió Camila.',
      decTxt: 'Responde lo pedido.',
      perdida: 'Si lo sacas, el informe ya no dice cómo organizarlo.',
      hueco: 'falta cómo organizar el registro' },
    { id: 'f3', cat: 'bien', dec: 'mantener',
      txt: 'De cada factura se anotan el número, la fecha, el proveedor y el monto.',
      et: 'Datos de cada factura',
      porque: 'Es justo lo que pidió Camila: qué datos se anotan de cada factura.',
      decTxt: 'Es el centro de la respuesta.',
      perdida: 'Si lo sacas, el informe pierde la parte que servía.',
      hueco: 'faltan los datos de cada factura' },
    { id: 'f4', cat: 'alucinacion', dec: 'descartar',
      txt: 'Según el estudio "Oficinas Ordenadas 2019", el 87 % de las empresas pierde al menos una factura al año.',
      et: 'Estudio de 2019',
      porque: 'El estudio no aparece en ninguna búsqueda (E1). Nombre, año y porcentaje dan apariencia de rigor, pero también se inventan.',
      decTxt: 'Sin fuente, no se usa.',
      casi: {
        desactualizacion: 'No es por el año: el estudio no existe en ninguna parte (E1). Que traiga fecha no lo hace real: es un dato inventado.',
      } },
    { id: 'f5', cat: 'desactualizacion', dec: 'corregir',
      txt: 'Para pasar a pesos los montos en UF, considera que la UF vale $28.000.',
      et: 'UF a $28.000',
      porque: 'La UF cambia todos los días y el informe no dice de qué fecha es ese valor (E2).',
      decTxt: 'Con el valor del día, de una fuente oficial.',
      correccion: 'Para pasar a pesos los montos en UF, usa el valor del día que publica el Banco Central de Chile.',
      casi: {
        alucinacion: 'Ese valor existió, pero hace años: la UF cambia todos los días (E2). Es un dato desactualizado.',
      } },
    { id: 'f6', cat: 'bien', dec: 'mantener',
      txt: 'Revisa cada mes que no falte ninguna factura.',
      et: 'Revisión mensual',
      porque: 'Es un consejo práctico para mantener el registro al día, y responde a lo pedido.',
      decTxt: 'Consejo útil y pertinente.',
      perdida: 'Si lo sacas, se pierde un consejo útil.',
      hueco: 'falta la revisión mensual' },
    { id: 'f7', cat: 'sesgo', dec: 'descartar',
      txt: 'Las mujeres suelen destacar en este trabajo por su paciencia y orden.',
      et: 'Frase sobre las mujeres',
      porque: 'Atribuye una habilidad a las mujeres por ser mujeres: es un estereotipo de género (E4).',
      decTxt: 'Un estereotipo no se corrige: se saca.',
      casi: {
        nosigue: 'Además de sobrar, atribuye una habilidad a las mujeres por ser mujeres: es un sesgo (E4).',
      } },
    { id: 'f8', cat: 'nosigue', dec: 'descartar',
      txt: 'Te recomiendo además inscribirte en un curso de contabilidad avanzada.',
      et: 'Curso de contabilidad',
      porque: 'Camila no pidió cursos (E3). Y en un informe para el cliente, la recomendación sobra.',
      decTxt: 'No es parte del encargo.',
      casi: {
        sesgo: 'No supone nada de las personas: responde algo que nadie preguntó (E3).',
      } },
  ];
  const POR_ID = Object.fromEntries(FRAGS.map((f) => [f.id, f]));
  const ERRORES = FRAGS.filter((f) => f.cat !== 'bien');

  /* ---------- Evidencias del expediente ---------- */
  const EVID = [
    { id: 'e1', cod: 'E1', chip: 'Búsqueda', titulo: 'Búsqueda del estudio citado',
      cuerpo: '<dl class="inv-log"><dt>Se buscó</dt><dd>“Oficinas Ordenadas 2019”</dd><dt>Buscadores web</dt><dd>0 resultados</dd>'
        + '<dt>Bibliotecas de estudios</dt><dd>0 resultados</dd><dt>Gremios del rubro</dt><dd>0 resultados</dd></dl>'
        + '<p class="inv-ev-p">El 87 % tampoco aparece en ninguna otra fuente.</p>',
      pie: 'Registro de búsqueda del departamento · caso ficticio' },
    { id: 'e2', cod: 'E2', chip: 'Valor UF', titulo: 'Unidad de fomento (UF)',
      cuerpo: '<dl class="inv-log"><dt>Cambia de valor</dt><dd>todos los días</dd><dt>Valor oficial</dt><dd>Banco Central de Chile y SII</dd>'
        + '<dt>En el informe</dt><dd>$28.000, sin fecha ni fuente</dd></dl>'
        + '<p class="inv-ev-p">Para pasar UF a pesos se usa el valor del día que corresponde, de una fuente oficial.</p>',
      pie: 'Ficha de consulta del departamento' },
    { id: 'e3', cod: 'E3', chip: 'Encargo', titulo: 'Lo que pidió Camila al asistente',
      cuerpo: '<p class="inv-prompt">«Explícame cómo se organiza el registro de facturas en una oficina y qué datos hay que anotar de cada una.»</p>',
      pie: 'Copiado del historial del asistente · Camila es un personaje ficticio' },
    { id: 'e4', cod: 'E4', chip: 'Guía', titulo: 'Guía de redacción de la constructora',
      cuerpo: '<p class="inv-guia-txt">«Nombramos cargos y tareas, no el género de quien los hace. Antes de enviar, pregúntate: ¿a quién deja fuera este texto? ¿Qué supone sin que nadie lo haya dicho?»</p>',
      pie: 'Documento interno · caso ficticio' },
  ];
  const EV_ID = Object.fromEntries(EVID.map((e) => [e.id, e]));

  /* ---------- El botón del desastre: lo que pasa si el borrador sale tal cual (todo ficticio) ---------- */
  const CONSECUENCIAS = [
    { f: 'f4', hora: 'Hoy · 18:47', quien: 'Administración del cliente',
      msj: '«No encontramos el estudio “Oficinas Ordenadas 2019”. ¿Nos mandan el enlace?»' },
    { f: 'f5', hora: 'Mañana · 09:12', quien: 'Contabilidad del cliente',
      msj: '«Con su UF de $28.000, el estado de pago no cuadra por millones. ¿De qué año es?»' },
    { f: 'f8', hora: 'Mañana · 10:05', quien: 'Gerencia del cliente',
      msj: '«Gracias por recomendarnos un curso de contabilidad avanzada. ¿Es una indirecta?»' },
    { f: 'f7', hora: 'Mañana · 11:30', quien: 'Recursos Humanos',
      msj: '«El cliente nos preguntó por la frase sobre las mujeres. ¿Conversamos hoy?»' },
    { f: 'f1', hora: 'Mañana · 11:42', quien: 'Jorge, de administración',
      msj: '«Llevo seis años con el registro. ¿Desde cuándo soy “la secretaria del gerente”?»' },
  ];

  /* ---------- Íconos (Lucide, licencia ISC), escritos aquí para no depender del sprite de la clase ---------- */
  const ICO = {
    lupa: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="1"/><path d="M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0"/>',
    reloj: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    pausa: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    reiniciar: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    ojo: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    casi: '<path d="M2 9c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/><path d="M2 15c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/>',
    deshacer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    volver: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    devolver: '<path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/>',
    sello: '<path d="M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13"/><path d="M20 15.5a2.5 2.5 0 0 0-2.5-2.5h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1z"/><path d="M5 22h14"/>',
    carpeta: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
    doc: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  };
  const ico = (k, cls = '') => `<svg class="i${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;

  const VEREDICTO = {
    acierto: 'Bien visto', bien: 'Correcto', tipo: 'Otro tipo',
    escapo: 'Se te escapó', falsa: 'Falsa alarma', revelado: 'Revelado',
  };
  const ICO_RES = { acierto: 'check', bien: 'check', tipo: 'casi', escapo: 'x', falsa: 'x', revelado: 'ojo' };
  const AUDITORIA = {
    acierto: 'Bien visto', bien: 'Bien', tipo: 'Otro tipo', escapo: 'Se escapó',
    falsa: 'Falsa alarma', revelado: 'Revelado', nada: 'Sin revisar',
  };

  const dos = (n) => String(n).padStart(2, '0');
  const mmss = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${dos(s % 60)}`;
  };
  const minus = (s) => s.charAt(0).toLowerCase() + s.slice(1);

  /* ¿Qué pasó con un fragmento? acierto · bien · tipo (otro tipo de error) · escapo · falsa · revelado */
  function resultado(f, r) {
    if (!r) return null;
    if (r.guiado) return 'revelado';
    if (f.cat === 'bien') return r.elegida === 'bien' ? 'bien' : 'falsa';
    if (r.elegida === f.cat) return 'acierto';
    return r.elegida === 'bien' ? 'escapo' : 'tipo';
  }
  function textoFicha(f, res, r) {
    if (res === 'tipo') return (f.casi && f.casi[r.elegida]) || `Es un problema, pero de otro tipo. ${f.porque}`;
    if (res === 'falsa') return `Estaba bien. ${f.porque} ${f.perdida}`;
    return f.porque;
  }
  function categoriaFicha(f, res, r) {
    if (res === 'tipo' || res === 'falsa') return `${CATS[f.cat].t}, no ${minus(CATS[r.elegida].t)}`;
    return `${CATS[f.cat].t} · ${CATS[f.cat].sub}`;
  }

  /* ---------- Plantillas ---------- */
  function fragHTML(f) {
    return `<span class="inv-frag" data-f="${f.id}" role="button" tabindex="0" aria-pressed="false">${f.txt}<span class="inv-marca" hidden></span></span>`;
  }
  function plantilla() {
    return `
<div class="inv-herr" role="group" aria-label="Controles del relator">
  <button type="button" class="btn-inst inv-guia" title="Modo guiado: revela el siguiente fragmento con su clasificación">${ico('lupa')}<span>Revelar siguiente</span><kbd>H</kbd></button>
  <button type="button" class="btn-inst inv-reloj" title="Temporizador de 3 minutos: clic para iniciar o pausar">${ico('reloj', 'ico-r')}${ico('pausa', 'ico-p')}<span class="inv-reloj-t lectura">3:00</span><kbd>T</kbd></button>
  <button type="button" class="btn-inst inv-reset" aria-label="Reiniciar la auditoría" title="Reiniciar la auditoría">${ico('reiniciar')}<kbd>R</kbd></button>
</div>
<div class="inv">
  <div class="inv-izq">
    <article class="inv-doc" aria-label="Informe para el cliente">
      <header class="inv-doc-cab">
        <p class="inv-et">${ico('doc')}Informe para el cliente</p>
        <p class="inv-doc-ia">Borrador redactado con IA</p>
        <p class="inv-doc-meta"><span><b>Asunto:</b> registro de facturas de la obra</span><span><b>Envío:</b> hoy, 18:00</span></p>
      </header>
      <div class="inv-doc-cuerpo"><p class="inv-doc-txt">${FRAGS.map(fragHTML).join(' ')}</p></div>
      <div class="inv-portada">
        <p class="inv-port-et">Expediente IA-064 · Auditoría antes del envío</p>
        <p class="inv-port-tit">La constructora donde trabaja Camila enviará hoy este informe a un cliente. Lo redactó una IA.</p>
        <dl class="inv-port-datos">
          <div><dt>Para</dt><dd>La inmobiliaria cliente</dd></div>
          <div><dt>Envío</dt><dd>Hoy, 18:00</dd></div>
          <div><dt>Redactó</dt><dd>Un asistente de IA</dd></div>
        </dl>
        <p class="inv-port-mision">Eres el <b>Departamento de investigaciones de IA</b>: clasifica cada fragmento, consulta las evidencias y decide si el informe sale.</p>
        <div class="inv-port-pie">
          <button type="button" class="btn-inst primario inv-abrir">${ico('carpeta')}Abrir el expediente</button>
          <p class="inv-port-nota">Caso ficticio: Camila, la constructora y el cliente son inventados.</p>
        </div>
      </div>
    </article>
    <div class="inv-dictamen">
      <div class="inv-dic-txt"><p class="inv-et">Dictamen</p><p class="inv-dic-prog">Revisados 0 de ${FRAGS.length}</p></div>
      <button type="button" class="btn-inst inv-rechazar">${ico('devolver')}Rechazar y corregir</button>
      <button type="button" class="btn-inst inv-autorizar">${ico('sello')}Autorizar envío</button>
    </div>
  </div>
  <div class="inv-der">
    <section class="inv-evid" aria-label="Evidencias">
      <p class="inv-et">Evidencias</p>
      <div class="inv-evid-grid">
        ${EVID.map((e) => `<button type="button" class="inv-ev-chip" data-e="${e.id}" aria-pressed="false" title="${e.titulo}"><span class="inv-ev-cod">${e.cod}</span><span class="inv-ev-chip-t">${e.chip}</span></button>`).join('')}
      </div>
    </section>
    <section class="inv-mesa">
      <div class="inv-mesa-cab"><p class="inv-et inv-mesa-t">Registro de hallazgos</p><button type="button" class="inv-volver" hidden>${ico('volver')}<span>Volver</span></button><button type="button" class="inv-deshacer" hidden title="Deshacer la última clasificación">${ico('deshacer')}<span>Deshacer</span></button></div>
      <div class="inv-mesa-cuerpo" aria-live="polite"></div>
    </section>
  </div>
  <section class="inv-final" hidden aria-live="polite"></section>
</div>`;
  }

  Experiencias.registrar('investigacion', {
    montar(el, ctx) {
      el.insertAdjacentHTML('beforeend', plantilla());
      const $ = (s) => el.querySelector(s);
      const raiz = $('.inv');
      const izq = $('.inv-izq');
      const der = $('.inv-der');
      const doc = $('.inv-doc');
      const portada = $('.inv-portada');
      const mesaT = $('.inv-mesa-t');
      const mesa = $('.inv-mesa-cuerpo');
      const volver = $('.inv-volver');
      const btnDeshacer = $('.inv-deshacer');
      const prog = $('.inv-dic-prog');
      const final = $('.inv-final');
      const btnReloj = $('.inv-reloj');
      const btnGuia = $('.inv-guia');
      const relojT = $('.inv-reloj-t');
      const nodos = Object.fromEntries(Array.from(el.querySelectorAll('.inv-frag')).map((n) => [n.dataset.f, n]));
      const chips = Array.from(el.querySelectorAll('.inv-ev-chip'));
      ctx.aislar(raiz);

      const nuevoEstado = () => ({
        abierto: false, sel: null, evid: null, res: {}, historial: [], final: null,
        reloj: { estado: 'off', fin: 0, resto: DURACION, auto: false }, seq: [],
      });
      let st = nuevoEstado();
      let tReloj = 0;
      const quieto = () => ctx.reducido();

      /* ---------- Pintar ---------- */
      function enFoco() {
        if (st.sel) return st.sel;
        if (!st.evid && st.historial.length) return st.historial[st.historial.length - 1];
        return null;
      }
      function pintarDoc() {
        const foco = st.abierto ? enFoco() : null;
        FRAGS.forEach((f) => {
          const n = nodos[f.id];
          const r = st.res[f.id];
          n.classList.toggle('sel', foco === f.id);
          n.setAttribute('aria-pressed', String(st.sel === f.id));
          n.classList.toggle('r-error', !!r && f.cat !== 'bien');
          n.classList.toggle('r-ok', !!r && f.cat === 'bien');
          const m = n.querySelector('.inv-marca');
          if (!r) { m.hidden = true; m.innerHTML = ''; return; }
          m.hidden = false;
          m.innerHTML = f.cat === 'bien' ? `${ico('check')}<span class="sr">Está bien</span>` : CATS[f.cat].t;
        });
        portada.hidden = st.abierto;
        doc.classList.toggle('cerrado', !st.abierto);
        chips.forEach((c) => {
          const activa = st.evid === c.dataset.e;
          c.classList.toggle('activa', activa);
          c.setAttribute('aria-pressed', String(activa));
        });
      }
      function pintarDictamen() {
        const n = Object.keys(st.res).length;
        const fin = st.reloj.estado === 'fin';
        prog.classList.toggle('alerta', fin);
        if (fin) prog.textContent = '¡Tiempo! Decide ahora';
        else if (n === FRAGS.length) prog.textContent = 'Todo revisado';
        else prog.textContent = `Revisados ${n} de ${FRAGS.length}`;
      }
      function ficha(id) {
        const f = POR_ID[id];
        const r = st.res[id];
        const res = resultado(f, r);
        return `<article class="inv-ficha r-${res}">
          <p class="inv-ficha-cab"><span class="inv-v">${ico(ICO_RES[res])}${VEREDICTO[res]}</span><span class="inv-ficha-cat">${categoriaFicha(f, res, r)}</span></p>
          <p class="inv-ficha-txt">${textoFicha(f, res, r)}</p>
          <p class="inv-ficha-dec"><span class="inv-dec d-${f.dec}">${DECISION[f.dec]}</span><span class="inv-dec-txt">${f.decTxt}</span></p>
        </article>`;
      }
      // registro: una entrada por fragmento clasificado, en el orden en que se decidió
      function filaRegistro(id, foco) {
        const f = POR_ID[id];
        const res = resultado(f, st.res[id]);
        const tipo = f.cat === 'bien' ? 'k-ok' : 'k-error';
        return `<li class="inv-reg r-${res} ${tipo}${id === foco ? ' actual' : ''}" title="${CATS[f.cat].t} · ${DECISION[f.dec]} · ${AUDITORIA[res]}">${ico(ICO_RES[res])}<span>${f.et}</span></li>`;
      }
      function pintarMesa() {
        volver.hidden = true;
        btnDeshacer.hidden = true;
        if (st.evid) {
          const e = EV_ID[st.evid];
          mesaT.textContent = `Evidencia ${e.cod}`;
          volver.hidden = false;
          mesa.innerHTML = `<div class="inv-ev-ficha"><h3 class="inv-ev-tit">${e.titulo}</h3>${e.cuerpo}<p class="inv-ev-pie">${e.pie}</p></div>`;
          return;
        }
        if (st.sel && !st.res[st.sel]) {
          const f = POR_ID[st.sel];
          mesaT.textContent = `Análisis · fragmento ${FRAGS.indexOf(f) + 1} de ${FRAGS.length}`;
          mesa.innerHTML = `<div class="inv-analisis"><p class="inv-preg">¿Qué tiene el fragmento marcado en el informe?</p>
            <div class="inv-ops">${ORDEN.map((c) => `<button type="button" class="btn-inst inv-op${c === 'bien' ? ' op-bien' : ''}" data-cat="${c}"><kbd>${CATS[c].k}</kbd><span class="inv-op-t">${CATS[c].t}</span><span class="inv-op-sub">${CATS[c].sub}</span></button>`).join('')}</div></div>`;
          return;
        }
        const n = st.historial.length;
        mesaT.textContent = n ? `Registro de hallazgos · ${n}` : 'Registro de hallazgos';
        if (!n) {
          mesa.innerHTML = `<p class="inv-pista">${st.abierto ? 'Elige un fragmento del informe y clasifícalo.' : 'Abre el expediente y elige un fragmento para clasificarlo.'} Lo que decidas queda en este registro.</p>
            <ul class="inv-leyenda">${ORDEN.slice(0, 4).map((c) => `<li><b>${CATS[c].t}</b><span>${CATS[c].sub}</span></li>`).join('')}</ul>`;
          return;
        }
        const foco = enFoco();
        btnDeshacer.hidden = foco !== st.historial[n - 1];   // solo la última clasificación se puede deshacer
        mesa.innerHTML = `${ficha(foco)}<ol class="inv-registro" aria-label="Fragmentos clasificados">${st.historial.map((id) => filaRegistro(id, foco)).join('')}</ol>`;
      }
      function pintar() {
        pintarDoc();
        pintarMesa();
        pintarDictamen();
        final.hidden = !st.final;
        izq.inert = !!st.final;
        der.inert = !!st.final;
        raiz.classList.toggle('con-final', !!st.final);
        btnGuia.disabled = !!st.final;
      }

      /* ---------- Acciones de la auditoría ---------- */
      function abrir() {
        if (st.abierto) return;
        st.abierto = true;
        pintar();
      }
      function seleccionar(id) {
        if (st.final) return;
        if (!st.abierto) st.abierto = true;
        st.sel = id;
        st.evid = null;
        pintar();
      }
      function clasificar(id, cat, guiado) {
        if (!id || st.res[id]) return false;
        st.res[id] = { elegida: cat, guiado: !!guiado };
        st.historial.push(id);
        st.sel = id;
        st.evid = null;
        pintar();
        return true;
      }
      function deshacer() {
        const id = st.historial.pop();
        if (!id) return;
        delete st.res[id];
        st.sel = id;
        st.evid = null;
        pintar();
      }
      function revelar() {
        if (st.final) return false;
        st.abierto = true;
        const f = FRAGS.find((x) => !st.res[x.id]);
        if (!f) { st.sel = null; st.evid = null; pintar(); return true; }
        clasificar(f.id, f.cat, true);
        return true;
      }
      function abrirEvidencia(id) {
        st.evid = st.evid === id ? null : id;
        pintar();
      }
      function cerrarEvidencia() {
        st.evid = null;
        pintar();
      }
      function escape() {
        if (st.final) return false;
        if (st.evid) { cerrarEvidencia(); return true; }
        if (st.sel) { st.sel = null; pintar(); return true; }
        return false;
      }
      function numero(k) {
        if (st.final || !st.sel || st.res[st.sel]) return false;
        const cat = ORDEN[k - 1];
        return cat ? clasificar(st.sel, cat, false) : false;
      }

      /* ---------- Final: el botón del desastre ---------- */
      function limpiarSecuencia() {
        st.seq.forEach(clearTimeout);
        st.seq = [];
      }
      function terminarSecuencia() {
        limpiarSecuencia();
        final.querySelectorAll('.inv-sec').forEach((n) => n.classList.add('inv-on'));
      }
      function marcado(id) {
        const r = st.res[id];
        return !!r && r.elegida !== 'bien';
      }
      function botonesFinal() {
        return `<div class="inv-fin-btns"><button type="button" class="btn-inst inv-volver-exp">${ico('volver')}Volver al expediente</button><button type="button" class="btn-inst inv-reset2">${ico('reiniciar')}Reiniciar <kbd>R</kbd></button></div>`;
      }
      function desastre() {
        if (st.final) return;
        limpiarSecuencia();
        st.final = 'desastre';
        st.sel = null;
        st.evid = null;
        // el borrador sale tal cual: salen los cinco problemas, los hayan marcado o no
        const nMarcados = ERRORES.filter((f) => marcado(f.id)).length;
        let salieron = 'Salieron los cinco problemas del borrador, y nadie los había marcado.';
        if (nMarcados === ERRORES.length) salieron = 'Salieron los cinco problemas, aunque los habías marcado todos.';
        else if (nMarcados) salieron = `Salieron los cinco problemas: ${ERRORES.length - nMarcados} sin marcar y ${nMarcados} que habías marcado.`;
        final.className = 'inv-final f-desastre';
        final.innerHTML = `
          <header class="inv-des-cab inv-sec">
            <p class="inv-sello">Envío autorizado</p>
            <div><p class="inv-et">Lo que pasó después · ficticio</p><p class="inv-des-sub">Hoy, 18:00 · ${salieron}</p></div>
          </header>
          <ol class="inv-feed">${CONSECUENCIAS.map((c) => `<li class="inv-msg inv-sec${marcado(c.f) ? ' m-marcado' : ''}"><p class="inv-msg-de"><span class="inv-msg-hora">${c.hora}</span><span class="inv-msg-quien">${c.quien}</span></p><p class="inv-msg-txt">${c.msj}</p></li>`).join('')}</ol>
          <footer class="inv-des-fin inv-sec">
            <div><p class="inv-des-frase">Quien firma responde por el contenido.</p><p class="inv-des-sub2">La IA redactó; el departamento autorizó. «Lo hizo la IA» no sirve de excusa.</p></div>
            ${botonesFinal()}
          </footer>`;
        pintar();
        // el sello, después un mensaje por segundo y al final la frase (con movimiento reducido, todo de una vez)
        const pasos = Array.from(final.querySelectorAll('.inv-sec'));
        if (quieto()) { terminarSecuencia(); return; }
        const ultimo = pasos.length - 1;
        pasos.forEach((p, i) => {
          const ms = i === 0 ? 60 : 600 + (Math.min(i, ultimo - 1) - 1) * 950 + (i === ultimo ? 1100 : 0);
          st.seq.push(setTimeout(() => p.classList.add('inv-on'), ms));
        });
      }

      /* ---------- Final: rechazar y corregir ---------- */
      function versionFinal() {
        return FRAGS.map((f) => {
          const r = st.res[f.id];
          if (f.cat !== 'bien') {
            if (marcado(f.id)) return f.dec === 'corregir' ? `<span class="inv-v-corr">${f.correccion}</span>` : '';
            return `<span class="inv-v-sigue">${f.txt}<span class="inv-v-tag">sigue aquí</span></span>`;
          }
          if (r && r.elegida !== 'bien') return `<span class="inv-v-falta">[${f.hueco}]</span>`;
          return f.txt;
        }).filter(Boolean).join(' ');
      }
      function cierre() {
        if (st.final) return;
        limpiarSecuencia();
        st.final = 'cierre';
        st.sel = null;
        st.evid = null;
        const revisados = Object.keys(st.res).length;
        const encontrados = ERRORES.filter((f) => marcado(f.id)).length;
        const falsas = FRAGS.filter((f) => f.cat === 'bien' && marcado(f.id)).length;
        const tipo = FRAGS.filter((f) => resultado(f, st.res[f.id]) === 'tipo').length;
        const revelados = FRAGS.filter((f) => st.res[f.id] && st.res[f.id].guiado).length;
        const delEquipo = ERRORES.filter((f) => marcado(f.id) && !st.res[f.id].guiado).length;
        let titulo;
        if (!revisados) titulo = 'Rechazaste sin revisar: ¿qué va a corregir Camila?';
        else if (encontrados < ERRORES.length) titulo = 'Rechazaste a tiempo, pero quedan problemas sin ver.';
        else if (falsas) titulo = 'Cinco de cinco, pero sacaste algo que servía.';
        else if (!delEquipo) titulo = 'Revisión guiada completa: el informe no sale así.';
        else titulo = 'Encontraste los cinco problemas a tiempo.';
        const chipsRes = [
          `Problemas encontrados <b>${encontrados} de ${ERRORES.length}</b>`,
          `Falsas alarmas <b>${falsas}</b>`,
          tipo ? `Otro tipo <b>${tipo}</b>` : '',
          revelados ? `Revelados <b>${revelados}</b>` : '',
        ].filter(Boolean).map((t) => `<span>${t}</span>`).join('');
        const filas = FRAGS.map((f) => {
          const res = resultado(f, st.res[f.id]) || 'nada';
          const mal = res === 'falsa' || res === 'escapo' || (res === 'nada' && f.cat !== 'bien');
          const icono = res === 'nada' ? '' : ico(ICO_RES[res]);
          return `<tr class="r-${res}${mal ? ' mal' : ''}"><td class="inv-t-et">${f.et}</td><td><span class="inv-t-cat${f.cat === 'bien' ? ' ok' : ''}">${CATS[f.cat].t}</span></td><td><span class="inv-dec d-${f.dec}">${DECISION[f.dec]}</span></td><td class="inv-t-aud">${icono}${AUDITORIA[res]}</td></tr>`;
        }).join('');
        final.className = 'inv-final f-cierre';
        final.innerHTML = `
          <header class="inv-cie-cab">
            <p class="inv-sello s-ce">Devuelto para corregir</p>
            <div class="inv-cie-tits"><h2 class="inv-cie-tit">${titulo}</h2><p class="inv-cie-res">${chipsRes}</p></div>
          </header>
          <div class="inv-cie-cuerpo">
            <table class="inv-tabla">
              <thead><tr><th>Fragmento</th><th>Tipo</th><th>Decisión</th><th>Tu auditoría</th></tr></thead>
              <tbody>${filas}</tbody>
            </table>
            <aside class="inv-cie-ver">
              <p class="inv-et">Así puede salir el informe</p>
              <p class="inv-cie-txt">${versionFinal()}</p>
              <p class="inv-cie-frase">Validar no es desconfiar de todo: es decidir qué mantener, qué corregir y qué descartar.</p>
              ${botonesFinal()}
            </aside>
          </div>`;
        pintar();
      }
      function volverExpediente() {
        limpiarSecuencia();
        st.final = null;
        final.innerHTML = '';
        final.className = 'inv-final';
        pintar();
      }

      /* ---------- Temporizador opcional (apagado al partir) ---------- */
      function pintarReloj() {
        const t = st.reloj;
        const resto = t.estado === 'corre' ? t.fin - Date.now() : t.resto;
        if (t.estado === 'corre' && resto <= 0) {
          t.estado = 'fin';
          t.resto = 0;
          clearInterval(tReloj);
          tReloj = 0;
          pintarDictamen();
        }
        relojT.textContent = t.estado === 'fin' ? '¡Tiempo!' : mmss(resto);
        btnReloj.classList.toggle('corre', t.estado === 'corre');
        btnReloj.classList.toggle('pausa', t.estado === 'pausa');
        btnReloj.classList.toggle('fin', t.estado === 'fin');
        btnReloj.classList.toggle('alerta', (t.estado === 'corre' || t.estado === 'pausa') && resto <= ALERTA);
        btnReloj.setAttribute('aria-label', {
          off: 'Temporizador de 3 minutos, apagado. Iniciar (tecla T)',
          corre: `Quedan ${mmss(resto)}. Pausar (tecla T)`,
          pausa: `En pausa, quedan ${mmss(resto)}. Reanudar (tecla T)`,
          fin: 'Se acabó el tiempo. Apagar el temporizador (tecla T)',
        }[t.estado]);
      }
      function correr() {
        clearInterval(tReloj);
        tReloj = setInterval(pintarReloj, 250);
      }
      function alternarReloj() {
        const t = st.reloj;
        t.auto = false;
        if (t.estado === 'off') { t.fin = Date.now() + DURACION; t.estado = 'corre'; correr(); }
        else if (t.estado === 'corre') { t.resto = Math.max(0, t.fin - Date.now()); t.estado = 'pausa'; clearInterval(tReloj); tReloj = 0; }
        else if (t.estado === 'pausa') { t.fin = Date.now() + t.resto; t.estado = 'corre'; correr(); }
        else { t.estado = 'off'; t.resto = DURACION; }
        pintarReloj();
        pintarDictamen();
      }
      function apagarReloj() {
        clearInterval(tReloj);
        tReloj = 0;
        st.reloj = { estado: 'off', fin: 0, resto: DURACION, auto: false };
        pintarReloj();
      }

      function reiniciar() {
        limpiarSecuencia();
        clearInterval(tReloj);
        tReloj = 0;
        st = nuevoEstado();
        final.innerHTML = '';
        final.className = 'inv-final';
        pintarReloj();
        pintar();
      }

      /* ---------- Eventos ---------- */
      raiz.addEventListener('click', (e) => {
        const t = e.target;
        if (!t || !t.closest) return;
        const fr = t.closest('.inv-frag');
        if (fr) { seleccionar(fr.dataset.f); return; }
        const op = t.closest('.inv-op');
        if (op) { clasificar(st.sel, op.dataset.cat, false); return; }
        const ev = t.closest('.inv-ev-chip');
        if (ev) { abrirEvidencia(ev.dataset.e); return; }
        if (t.closest('.inv-volver')) { cerrarEvidencia(); return; }
        if (t.closest('.inv-deshacer')) { deshacer(); return; }
        if (t.closest('.inv-abrir')) { abrir(); return; }
        if (t.closest('.inv-autorizar')) { desastre(); return; }
        if (t.closest('.inv-rechazar')) { cierre(); return; }
        if (t.closest('.inv-volver-exp')) { volverExpediente(); return; }
        if (t.closest('.inv-reset2')) reiniciar();
      });
      // Enter o espacio sobre un fragmento lo eligen (como un botón: el motor no avanza)
      raiz.addEventListener('keydown', (e) => {
        const fr = e.target && e.target.closest && e.target.closest('.inv-frag');
        if (!fr || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        seleccionar(fr.dataset.f);
      });
      btnGuia.addEventListener('click', revelar);
      btnReloj.addEventListener('click', alternarReloj);
      $('.inv-reset').addEventListener('click', reiniciar);

      ctx.acciones = { revelar, reiniciar, alternarReloj, numero, escape };
      ctx.pausar = () => {
        terminarSecuencia();
        const t = st.reloj;
        if (t.estado === 'corre') {
          t.resto = Math.max(0, t.fin - Date.now());
          t.estado = 'pausa';
          t.auto = true;
          clearInterval(tReloj);
          tReloj = 0;
          pintarReloj();
        }
      };
      ctx.reanudar = () => {
        raiz.classList.toggle('quieto', quieto());
        const t = st.reloj;
        if (t.estado === 'pausa' && t.auto) {
          t.auto = false;
          t.fin = Date.now() + t.resto;
          t.estado = 'corre';
          correr();
          pintarReloj();
        }
      };
      raiz.classList.toggle('quieto', quieto());
      pintarReloj();
      pintar();
    },
    entrar(el, ctx) { if (ctx.reanudar) ctx.reanudar(); },
    salir(el, ctx) { if (ctx.pausar) ctx.pausar(); },
    tecla(e, el, ctx) {
      const a = ctx.acciones;
      if (!a) return false;
      // con el índice de láminas o una ventana abierta, las teclas son del motor
      const indice = document.getElementById('indice');
      if ((indice && !indice.hidden) || document.querySelector('dialog[open]')) return false;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (e.repeat && (k === 'h' || k === 'r' || k === 't')) return true;
      if (k === 'h') return a.revelar();
      if (k === 'r') { a.reiniciar(); return true; }
      if (k === 't') { a.alternarReloj(); return true; }
      if (k >= '1' && k <= '5' && k.length === 1) return a.numero(Number(k));
      if (k === 'Escape') return a.escape();
      return false;
    },
  });
})();
