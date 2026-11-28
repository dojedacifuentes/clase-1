/* =====================================================================
   EXPERIENCIA · Del caos al significado (tema 2, portadilla «Prompts efectivos»)
   Apertura de unos 13 segundos. La cámara avanza entre cientos de letras, signos y
   fragmentos de palabras suspendidos en el espacio; el cursor los atrae y los
   endereza. Con un clic (o Enter) se ordenan: las letras se juntan en palabras, las
   palabras se alinean en cinco bloques (rol, contexto, tarea, formato y
   restricciones), los bloques se ensamblan en un prompt real del curso, un pulso de
   luz lo recorre como quien lo lee y, con un cambio de foco, emerge el título.
   Si nadie toca nada, se ordena sola a los 3 s; la portadilla queda armada y quieta
   a los ~13 s.
   Teclas en la lámina: Enter ordena (ya armada, el pulso vuelve a leer el prompt) ·
   S salta al final · A repite. Las flechas y el espacio siguen siendo del motor.

   El prompt sale de la lista oculta .p02-prompt de la lámina (data-pieza = nombre de
   la pieza) y lleva los colores de las etiquetas del curso (.tag c-ceo, c-fr, c-bl,
   c-en y c-gr). Las letras son de la marca (Montserrat y Varela Round): se dibujan en
   un canvas y se convierten en un atlas de distancias (SDF), así se ven nítidas a
   cualquier tamaño y se desenfocan sin costo. Three.js se carga con import dinámico,
   como en la portadilla 01, y todo se dibuja en una sola llamada con instancias.
   El canvas va a 1280 × 720 (todo el escenario) y es transparente.
   ===================================================================== */
(function () {
  'use strict';

  if (!window.Experiencias) return;

  /* ---------- Escenario y cámara ---------- */
  const ANCHO = 1280;
  const ALTO = 720;
  const ASPECTO = ANCHO / ALTO;
  const FOV = 30;                                   // grados, vertical
  const TAN = Math.tan((FOV * Math.PI) / 360);
  const SEMILLA = 2802;

  /* ---------- Letras ---------- */
  const PX = 64;                                    // tamaño de letra en el atlas
  const SDF_R = 12;                                 // alcance del campo de distancias (px del atlas)
  const SDF_CORTE = 0.3;                            // el borde de la letra queda en 1 − 0,3 = 0,7
  const F_TEXTO = '500 64px Montserrat';
  const F_ETIQ = '700 64px Montserrat';
  const F_FINA = '400 64px Montserrat';
  const F_RED = '400 64px "Varela Round"';
  const EM = 0.23;                                  // cuerpo del prompt (unidades del mundo: ~22 px del escenario)
  const EM_ETIQ = EM * 0.64;                        // letra de las etiquetas (ROL, CONTEXTO…)
  const ANCHO_BLOQUE = 3.25;                        // columna de texto de cada bloque suelto
  const ANCHO_FILA = 6.6;                           // columna de texto de la instrucción completa
  const INTERLINEA_B = 1.5;
  const INTERLINEA_P = 1.5;
  const SEPARA_FILAS = 0.62;                        // aire entre una pieza y la siguiente (en em)

  /* ---------- El prompt (si la lámina no trae su lista) ---------- */
  const PIEZAS_PREDET = [
    ['Rol', 'Actúa como asistente administrativo de una constructora.'],
    ['Contexto', 'Debo avisar al equipo que el viernes no habrá agua en la oficina de 9:00 a 13:00 por mantención.'],
    ['Tarea', 'Redacta el aviso'],
    ['Formato', 'como correo con asunto, en máximo 80 palabras y con 3 recomendaciones en viñetas.'],
    ['Restricciones', 'Tono cordial; no inventes datos que no te di.'],
  ];
  /* colores de las etiquetas del curso (motor.css: .c-ceo .c-fr .c-bl .c-en .c-gr) y el tinte de sus palabras */
  const PIEZA = {
    rol: { fondo: 'ce-o', tinte: 'ce', letra: 'tx' },
    contexto: { fondo: 'fr', tinte: 'fr-claro', letra: 'tx' },
    tarea: { fondo: 'neutro-claro', tinte: 'tx', letra: 'noche' },
    formato: { fondo: 'en', tinte: 'ce-claro', letra: 'tx' },
    restricciones: { fondo: 'gr', tinte: 'neutro-medio', letra: 'tx', borde: 0.25 },
  };
  const ORDEN_PIEZAS = ['rol', 'contexto', 'tarea', 'formato', 'restricciones'];

  /* ---------- El caos: letras sueltas, signos y lo que uno piensa antes de pedir ---------- */
  const SUELTAS = 'aaaaaeeeeeeoooooiiiisssnnnrrrllddttccuummppbgvyqhfjzxñáéíóú';
  const MAYUSCULAS = 'ACDEFGHILMNOPRSTUV';
  const SIGNOS = '.,;:¿?¡!«»"()[]{}/@#*&%+=…·§¶0123456789';
  const FRAGMENTOS = ['aviso', 'agua', 'viernes', '¿para quién?', '¿cuándo?', 'algo así', 'correo', 'asunto', 'equipo',
    '80 palabras', 'tono', 'cordial', '9:00', '13:00', 'oficina', 'mantención', 'no inventes', 'viñetas', '[rol]',
    '[contexto]', '[tarea]', '[formato]', 'haz un aviso', 'breve', '¿formal?', 'datos', 'por favor', 'urgente',
    'ejemplo', 'resumen'];
  const N_SUELTAS = 400;
  const N_MONOLITOS = 7;

  /* ---------- Utilidades (las curvas de la portadilla 01) ---------- */
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const tramo = (u, a, b) => sat((u - a) / (b - a));
  const suave = (t) => { const x = sat(t); return x * x * (3 - 2 * x); };
  const curva = (t) => { const x = sat(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const frena = (t) => { const x = sat(t); return 1 - Math.pow(1 - x, 3); };
  const mezcla = (a, b, t) => a + (b - a) * t;
  /* llega con un rebote leve (las etiquetas) */
  const rebota = (t) => { const x = sat(t) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };

  /* números al azar repetibles (mulberry32) */
  function generador(semilla) {
    let s = semilla >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* colores de marca.css: «--ce-rgb: 61,155,233» o «--tx: #EEF3FA» → [0.24, 0.61, 0.91] */
  function colorMarca(nombre) {
    const cs = getComputedStyle(document.documentElement);
    const v = cs.getPropertyValue(`--${nombre}-rgb`).trim();
    if (v) {
      const p = v.split(',').map((x) => Number(x.trim()) / 255);
      if (p.length === 3 && p.every((x) => Number.isFinite(x))) return p;
    }
    const m = /^#?([0-9a-f]{6})$/i.exec(cs.getPropertyValue(`--${nombre}`).trim());
    if (m) { const n = parseInt(m[1], 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
    return [1, 1, 1];
  }
  const mezcla3 = (a, b, t) => [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)];
  const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  /* ---------- Cuaterniones en arreglos [x, y, z, w] ---------- */
  function qEuler(x, y, z, o) {   // orden XYZ
    const c1 = Math.cos(x / 2); const c2 = Math.cos(y / 2); const c3 = Math.cos(z / 2);
    const s1 = Math.sin(x / 2); const s2 = Math.sin(y / 2); const s3 = Math.sin(z / 2);
    o[0] = s1 * c2 * c3 + c1 * s2 * s3;
    o[1] = c1 * s2 * c3 - s1 * c2 * s3;
    o[2] = c1 * c2 * s3 + s1 * s2 * c3;
    o[3] = c1 * c2 * c3 - s1 * s2 * s3;
    return o;
  }
  function qEje(ax, ay, az, ang, o) {
    const s = Math.sin(ang / 2);
    o[0] = ax * s; o[1] = ay * s; o[2] = az * s; o[3] = Math.cos(ang / 2);
    return o;
  }
  function qSlerp(a, b, t, o) {
    let bx = b[0]; let by = b[1]; let bz = b[2]; let bw = b[3];
    let c = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
    if (c < 0) { c = -c; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    let k0 = 1 - t;
    let k1 = t;
    if (c < 0.9995) {
      const th = Math.acos(c);
      const s = Math.sin(th);
      k0 = Math.sin((1 - t) * th) / s;
      k1 = Math.sin(t * th) / s;
    }
    const x = a[0] * k0 + bx * k1; const y = a[1] * k0 + by * k1;
    const z = a[2] * k0 + bz * k1; const w = a[3] * k0 + bw * k1;
    const n = 1 / (Math.hypot(x, y, z, w) || 1);
    o[0] = x * n; o[1] = y * n; o[2] = z * n; o[3] = w * n;
    return o;
  }
  /* gira el vector (x, y, z) con q y lo deja en o */
  function rotar(q, x, y, z, o) {
    const tx = 2 * (q[1] * z - q[2] * y);
    const ty = 2 * (q[2] * x - q[0] * z);
    const tz = 2 * (q[0] * y - q[1] * x);
    o[0] = x + q[3] * tx + (q[1] * tz - q[2] * ty);
    o[1] = y + q[3] * ty + (q[2] * tx - q[0] * tz);
    o[2] = z + q[3] * tz + (q[0] * ty - q[1] * tx);
    return o;
  }
  const FRENTE = [0, 0, 0, 1];

  /* =====================================================================
     1 · ATLAS DE LETRAS (campo de distancias con signo)
     ===================================================================== */
  const INF = 1e20;
  /* transformada de distancia en 1D (Felzenszwalb y Huttenlocher), como TinySDF */
  function edt1d(grid, offset, stride, length, f, v, z) {
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    f[0] = grid[offset];
    for (let q = 1, k = 0, s = 0; q < length; q += 1) {
      f[q] = grid[offset + q * stride];
      const q2 = q * q;
      do {
        const r = v[k];
        s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2;
      } while (s <= z[k] && --k > -1);
      k += 1;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    for (let q = 0, k = 0; q < length; q += 1) {
      while (z[k + 1] < q) k += 1;
      const r = v[k];
      const qr = q - r;
      grid[offset + q * stride] = f[r] + qr * qr;
    }
  }

  function campoDistancias(px, anchoA, c, salida, tmp) {
    const { fuera, dentro, f, v, z } = tmp;
    const { x: x0, y: y0, w, h } = c;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const a = px[((y0 + y) * anchoA + x0 + x) * 4 + 3] / 255;
        const i = y * w + x;
        if (a >= 1) { fuera[i] = 0; dentro[i] = INF; }
        else if (a <= 0) { fuera[i] = INF; dentro[i] = 0; }
        else { const d = 0.5 - a; fuera[i] = d > 0 ? d * d : 0; dentro[i] = d < 0 ? d * d : 0; }
      }
    }
    for (let x = 0; x < w; x += 1) { edt1d(fuera, x, w, h, f, v, z); edt1d(dentro, x, w, h, f, v, z); }
    for (let y = 0; y < h; y += 1) { edt1d(fuera, y * w, 1, w, f, v, z); edt1d(dentro, y * w, 1, w, f, v, z); }
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        const d = Math.sqrt(fuera[i]) - Math.sqrt(dentro[i]);
        const val = Math.round(255 - 255 * (d / SDF_R + SDF_CORTE));
        salida[(y0 + y) * anchoA + x0 + x] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
    }
  }

  const pausa = () => new Promise((r) => setTimeout(r, 0));

  /* entradas: Map(clave → { fuente, texto }) · devuelve los datos de la textura y dónde quedó cada letra */
  async function hacerAtlas(entradas) {
    const pad = SDF_R + 2;
    const ANCHO_A = 2048;
    const med = document.createElement('canvas').getContext('2d');
    const celdas = [];
    entradas.forEach((e, clave) => {
      med.font = e.fuente;
      const m = med.measureText(e.texto);
      const ox = Math.ceil(Math.max(0, m.actualBoundingBoxLeft || 0));
      const oy = Math.ceil(Math.max(0, m.actualBoundingBoxAscent || PX * 0.75));
      const der = Math.ceil(Math.max(1, m.actualBoundingBoxRight || m.width));
      const des = Math.ceil(Math.max(0, m.actualBoundingBoxDescent || 0));
      celdas.push({ clave, fuente: e.fuente, texto: e.texto, ox, oy, w: ox + der + 2 * pad, h: oy + des + 2 * pad, x: 0, y: 0 });
    });
    celdas.sort((a, b) => b.h - a.h);
    let x = 0;
    let y = 0;
    let fila = 0;
    celdas.forEach((c) => {
      if (x + c.w > ANCHO_A) { x = 0; y += fila; fila = 0; }
      c.x = x; c.y = y;
      x += c.w;
      fila = Math.max(fila, c.h);
    });
    const ALTO_A = Math.ceil((y + fila) / 4) * 4;
    const lienzo = document.createElement('canvas');
    lienzo.width = ANCHO_A;
    lienzo.height = ALTO_A;
    const cx = lienzo.getContext('2d', { willReadFrequently: true });
    cx.fillStyle = '#fff';
    cx.textBaseline = 'alphabetic';
    celdas.forEach((c) => { cx.font = c.fuente; cx.fillText(c.texto, c.x + pad + c.ox, c.y + pad + c.oy); });
    const px = cx.getImageData(0, 0, ANCHO_A, ALTO_A).data;
    const datos = new Uint8Array(ANCHO_A * ALTO_A);
    const maxW = celdas.reduce((m, c) => Math.max(m, c.w), 0);
    const maxH = celdas.reduce((m, c) => Math.max(m, c.h), 0);
    const tmp = {
      fuera: new Float64Array(maxW * maxH), dentro: new Float64Array(maxW * maxH),
      f: new Float64Array(Math.max(maxW, maxH)), v: new Uint16Array(Math.max(maxW, maxH)), z: new Float64Array(Math.max(maxW, maxH) + 1),
    };
    let t0 = performance.now();
    for (let i = 0; i < celdas.length; i += 1) {
      campoDistancias(px, ANCHO_A, celdas[i], datos, tmp);
      if (performance.now() - t0 > 10) { await pausa(); t0 = performance.now(); }   // sin trabar la entrada de la lámina
    }
    const info = new Map();
    celdas.forEach((c) => {
      info.set(c.clave, {
        u0: c.x / ANCHO_A, v0: c.y / ALTO_A, u1: (c.x + c.w) / ANCHO_A, v1: (c.y + c.h) / ALTO_A,
        w: c.w, h: c.h, cx: c.w / 2 - pad - c.ox, cy: c.h / 2 - pad - c.oy,   // centro de la celda respecto de la pluma (px, y hacia abajo)
      });
    });
    return { datos, ancho: ANCHO_A, alto: ALTO_A, info };
  }

  async function cargarLetras() {
    if (!document.fonts || !document.fonts.load) return;
    const pedidos = [F_TEXTO, F_ETIQ, F_FINA, F_RED].map((f) => document.fonts.load(f, 'AaÁñ¿?09').catch(() => null));
    await Promise.race([Promise.all(pedidos), new Promise((r) => setTimeout(r, 2500))]);
  }

  /* =====================================================================
     2 · EL MODELO: las letras del prompt con sus cuatro lugares
     (el caos, su palabra flotando, su bloque y la instrucción completa)
     ===================================================================== */
  function leerPiezas(el) {
    const lista = Array.from(el.querySelectorAll('.p02-prompt [data-pieza]'))
      .map((li) => [li.dataset.pieza.trim(), li.textContent.replace(/\s+/g, ' ').trim()])
      .filter((p) => p[0] && p[1]);
    return lista.length ? lista : PIEZAS_PREDET;
  }

  function entradasAtlas(piezas) {
    const e = new Map();
    const pon = (pref, fuente, texto) => { const k = `${pref}|${texto}`; if (!e.has(k)) e.set(k, { fuente, texto }); };
    piezas.forEach(([nombre, texto]) => {
      Array.from(nombre.toUpperCase()).forEach((c) => { if (c !== ' ') pon('E', F_ETIQ, c); });
      Array.from(texto).forEach((c) => { if (c !== ' ') pon('T', F_TEXTO, c); });
    });
    Array.from(SUELTAS + MAYUSCULAS + SIGNOS).forEach((c) => { pon('T', F_TEXTO, c); pon('R', F_RED, c); });
    Array.from(MAYUSCULAS).forEach((c) => pon('E', F_ETIQ, c));
    FRAGMENTOS.forEach((w, i) => pon('W', i % 3 === 1 ? F_RED : F_FINA, w));
    return e;
  }

  function crearModelo(piezas, atlas) {
    const az = generador(SEMILLA);
    const med = document.createElement('canvas').getContext('2d');
    const cache = new Map();
    const medir = (fuente, texto) => {
      const k = `${fuente}|${texto}`;
      let v = cache.get(k);
      if (v === undefined) { med.font = fuente; v = med.measureText(texto).width; cache.set(k, v); }
      return v;
    };
    const tx = colorMarca('tx');
    const claro = colorMarca('ce-claro');

    /* ----- palabras, letras y etiquetas de cada bloque ----- */
    const palabras = [];
    const glifos = [];
    const bloques = piezas.map(([nombre, texto], b) => {
      const id = sinTildes(nombre);
      const def = PIEZA[id] || PIEZA[ORDEN_PIEZAS[b % ORDEN_PIEZAS.length]];
      const etiq = nombre.toUpperCase();
      const track = 0.1 * EM_ETIQ;
      const padX = 0.92 * EM_ETIQ;
      const padY = 0.5 * EM_ETIQ;
      const anchoEt = (medir(F_ETIQ, etiq) / PX) * EM_ETIQ + (etiq.length - 1) * track;
      const B = {
        b, id, nombre,
        fondo: colorMarca(def.fondo), tinte: colorMarca(def.tinte), letra: colorMarca(def.letra), borde: def.borde || 0,
        pw: anchoEt + 2 * padX, ph: 1.12 * EM_ETIQ + 2 * padY, padX, palabras: [],
      };
      const nueva = (txt, esEtiq) => {
        const em = esEtiq ? EM_ETIQ : EM;
        const fuente = esEtiq ? F_ETIQ : F_TEXTO;
        const tr = esEtiq ? track : 0;
        const w = {
          i: palabras.length, b, esEtiq, texto: txt, em, glifos: [],
          ancho: (medir(fuente, txt) / PX) * em + (txt.length - 1) * tr,
          bx: 0, by: 0, qx: 0, qy: 0,                 // pluma (inicio, línea base) en el bloque y en la instrucción
        };
        Array.from(txt).forEach((c, k) => {
          const inf = atlas.info.get(`${esEtiq ? 'E' : 'T'}|${c}`);
          if (!inf) return;
          const g = {
            w: w.i, b, c, esEtiq, inf, em,
            x: (medir(fuente, txt.slice(0, k)) / PX) * em + k * tr,   // pluma dentro de la palabra (con interletra real)
            ox: (inf.cx / PX) * em, oy: (-inf.cy / PX) * em,          // centro de la letra respecto de la pluma
          };
          w.glifos.push(glifos.length);
          glifos.push(g);
        });
        palabras.push(w);
        B.palabras.push(w.i);
        return w;
      };
      B.etiqueta = nueva(etiq, true);
      texto.split(' ').filter(Boolean).forEach((p) => nueva(p, false));
      return B;
    });
    const espacio = (medir(F_TEXTO, ' ') / PX) * EM;

    /* ----- 1 · cada bloque: etiqueta arriba y el texto en columna ----- */
    bloques.forEach((B) => {
      const et = palabras[B.etiqueta.i];
      et.bx = B.padX;
      et.by = -B.ph / 2 - 0.36 * EM_ETIQ;
      B.pBx = B.pw / 2; B.pBy = -B.ph / 2;              // centro de la pastilla
      let x = 0;
      let linea = 0;
      const y0 = -(B.ph + 0.42 * EM) - 0.74 * EM;
      let maxX = B.pw;
      B.palabras.slice(1).forEach((i) => {
        const w = palabras[i];
        if (x > 0 && x + w.ancho > ANCHO_BLOQUE) { x = 0; linea += 1; }
        w.bx = x;
        w.by = y0 - linea * INTERLINEA_B * EM;
        x += w.ancho + espacio;
        maxX = Math.max(maxX, w.bx + w.ancho);
      });
      const minY = y0 - linea * INTERLINEA_B * EM - 0.28 * EM;
      B.cx = maxX / 2; B.cy = minY / 2;                  // centro del bloque (para que gire sobre sí mismo)
    });

    /* ----- 2 · la instrucción completa: una fila por pieza, etiqueta a la izquierda y texto a la derecha
       (como el «Ejemplo real de oficina» de la lámina «Los elementos de un prompt efectivo») ----- */
    const { cursor, parrafo } = (() => {
      const colEt = bloques.reduce((m, B) => Math.max(m, B.pw), 0);
      const x0 = colEt + 0.24;
      let y = 0;
      let maxX = 0;
      let lineas = 0;
      bloques.forEach((B) => {
        B.pQx = colEt - B.pw / 2;                     // etiquetas alineadas a la derecha, junto a su texto
        B.pQy = y + 0.36 * EM;
        const et = palabras[B.etiqueta.i];
        et.qx = colEt - B.pw + B.padX;
        et.qy = B.pQy - 0.36 * EM_ETIQ;
        let x = 0;
        let linea = 0;
        B.palabras.slice(1).forEach((i) => {
          const w = palabras[i];
          if (x > 0 && x + w.ancho > ANCHO_FILA) { x = 0; linea += 1; }
          w.qx = x0 + x;
          w.qy = y - linea * INTERLINEA_P * EM;
          x += w.ancho + espacio;
          maxX = Math.max(maxX, w.qx + w.ancho);
        });
        B.filaArriba = y + 0.36 * EM + B.ph / 2;
        B.filaAbajo = y - linea * INTERLINEA_P * EM - 0.28 * EM;
        lineas += linea + 1;
        y -= (linea + 1) * INTERLINEA_P * EM + SEPARA_FILAS * EM;
      });
      const arriba = bloques[0].filaArriba;
      const abajo = bloques[bloques.length - 1].filaAbajo;
      const cxp = maxX / 2;
      const cyp = (arriba + abajo) / 2;
      palabras.forEach((w) => { w.qx -= cxp; w.qy -= cyp; });
      bloques.forEach((B) => {
        B.pQx -= cxp; B.pQy -= cyp;
        B.filaArriba -= cyp; B.filaAbajo -= cyp;
        /* adónde llega el bloque al ensamblarse: el centro de su fila */
        let maxW = 0;
        B.palabras.slice(1).forEach((i) => { const w = palabras[i]; maxW = Math.max(maxW, w.qx + w.ancho); });
        B.pc = [(B.pQx - B.pw / 2 + maxW) / 2, (B.filaArriba + B.filaAbajo) / 2, 0];
      });
      const ult = palabras[palabras.length - 1];
      return {
        cursor: { x: ult.qx + ult.ancho + 0.14 * EM, y: ult.qy + 0.33 * EM, w: 0.075 * EM, h: 1.02 * EM },
        parrafo: { ancho: maxX, alto: arriba - abajo, lineas },
      };
    })();

    /* ----- posiciones locales de cada letra (centro) en el bloque, en el párrafo y en su palabra ----- */
    glifos.forEach((g) => {
      const w = palabras[g.w];
      const B = bloques[g.b];
      g.bx = w.bx + g.x + g.ox - B.cx;
      g.by = w.by + g.oy - B.cy;
      g.qx = w.qx + g.x + g.ox;
      g.qy = w.qy + g.oy;
      g.lx = g.x + g.ox - w.ancho / 2;                 // respecto del centro de su palabra
      g.ly = g.oy - 0.34 * w.em;
    });
    /* orden de lectura: etiqueta y texto de cada bloque, de corrido */
    let r = 0;
    bloques.forEach((B) => B.palabras.forEach((i) => palabras[i].glifos.forEach((gi) => { glifos[gi].r = r; r += 1; })));
    let rw = 0;
    bloques.forEach((B) => B.palabras.forEach((i) => { palabras[i].R = rw; rw += 1; }));

    /* ----- 3 · los cinco bloques en el espacio (centros, giros) ----- */
    const CONSTELACION = [
      { p: [-4.6, 1.95, -0.5], r: [0.05, 0.32, 0.02] },
      { p: [1.5, 2.45, -3.6], r: [0.08, -0.14, -0.015] },
      { p: [-0.55, -0.45, 2.7], r: [0.0, 0.08, 0.0] },
      { p: [-4.3, -2.5, -2.4], r: [-0.06, 0.26, 0.015] },
      { p: [4.15, -1.25, 0.7], r: [0.02, -0.34, -0.02] },
    ];
    bloques.forEach((B, b) => {
      const c = CONSTELACION[b % CONSTELACION.length];
      B.p0 = c.p.slice();
      B.q0 = qEuler(c.r[0], c.r[1], c.r[2], [0, 0, 0, 1]);
      B.fase = az() * 6.28;
      B.a3 = U.unir0 + U.cada * b;                   // cuándo viaja a su fila
    });

    /* ----- palabras flotando: el bloque «despiezado» en profundidad (cada palabra cerca de su lugar, girada) ----- */
    const q = [0, 0, 0, 1];
    const v = [0, 0, 0];
    palabras.forEach((w) => {
      const B = bloques[w.b];
      const cxw = w.bx + w.ancho / 2 - B.cx;
      const cyw = w.by + 0.34 * w.em - B.cy;
      const lejos = 0.7 + az() * 1.5;
      const dx = cxw * 1.18 + (az() - 0.5) * 0.7;
      const dy = cyw * 1.45 + (az() - 0.5) * 0.45;
      const dz = (az() < 0.5 ? -1 : 1) * lejos;
      rotar(B.q0, dx, dy, dz, v);
      w.f = [B.p0[0] + v[0], B.p0[1] + v[1], B.p0[2] + v[2]];
      qEuler((az() - 0.5) * 0.8, (az() - 0.5) * 1.2, (az() - 0.5) * 0.5, q);
      w.fq = [0, 0, 0, 1];
      // fq = q0 del bloque · giro propio
      const a = B.q0;
      w.fq[0] = a[3] * q[0] + a[0] * q[3] + a[1] * q[2] - a[2] * q[1];
      w.fq[1] = a[3] * q[1] - a[0] * q[2] + a[1] * q[3] + a[2] * q[0];
      w.fq[2] = a[3] * q[2] + a[0] * q[1] - a[1] * q[0] + a[2] * q[3];
      w.fq[3] = a[3] * q[3] - a[0] * q[0] - a[1] * q[1] - a[2] * q[2];
      w.fase = az() * 6.28;
      /* tiempos: de palabra a línea, y de bloque a la instrucción (un bloque tras otro, en orden de lectura) */
      const j = B.palabras.indexOf(w.i);
      w.a2 = 1.65 + 0.08 * w.b + 0.03 * j + az() * 0.12;
      w.d2 = 0.9 + az() * 0.2;
      /* al ensamblarse, el bloque viaja entero y, a mitad de camino, su texto se reacomoda en la fila */
      w.a3 = U.unir0 + U.cada * w.b + 0.4 + 0.012 * j + az() * 0.03;
      w.d3 = 0.58 + az() * 0.08;
      w.alza = 0.12 + az() * 0.12;                    // cuánto se acerca a la cámara al reacomodarse
    });
    glifos.forEach((g) => {
      const w = palabras[g.w];
      g.a1 = 0.08 + az() * 0.45 + 0.08 * g.b + (g.esEtiq ? 0.25 : 0);
      g.d1 = 1.1 + az() * 0.4;
      g.curva = [(az() - 0.5) * 2, (az() - 0.5) * 2, (az() - 0.5) * 2];
      g.palabra = w;
    });

    /* ----- 4 · instancias: polvo de letras, fragmentos, pastillas, letras del prompt y el cursor ----- */
    const items = [];
    const nuevoItem = (o) => { items.push(o); return o; };
    const conjuntos = [SUELTAS, SUELTAS, MAYUSCULAS, SIGNOS];
    for (let k = 0; k < N_SUELTAS + N_MONOLITOS; k += 1) {
      const mono = k >= N_SUELTAS;
      const set = mono ? MAYUSCULAS + SUELTAS : conjuntos[Math.floor(az() * conjuntos.length)];
      const c = set[Math.floor(az() * set.length)];
      const pref = mono || az() < 0.45 ? 'R' : (/[A-Z]/.test(c) && az() < 0.5 ? 'E' : 'T');
      const inf = atlas.info.get(`${pref}|${c}`) || atlas.info.get(`T|${c}`);
      if (!inf) continue;
      nuevoItem({ tipo: mono ? 'monolito' : 'suelta', inf, em: EM });
    }
    FRAGMENTOS.forEach((w) => {
      const inf = atlas.info.get(`W|${w}`);
      if (inf) nuevoItem({ tipo: 'fragmento', inf, em: EM });
    });
    /* caos: posición, deriva y giro de cada pieza suelta (en el cono de la cámara) */
    const enCono = (o, dMin, dMax) => {
      const d = dMin + (dMax - dMin) * Math.pow(az(), 0.55);
      const hh = d * TAN * 1.18;
      o.base = [(az() * 2 - 1) * hh * ASPECTO, (az() * 2 - 1) * hh, 15.6 - d];
    };
    const caos = (o, escala) => {
      o.amp = [0.25 + az() * 0.5, 0.18 + az() * 0.35, 0.3 + az() * 0.6];
      o.frec = [0.08 + az() * 0.2, 0.07 + az() * 0.18, 0.06 + az() * 0.16];
      o.fase = [az() * 6.28, az() * 6.28, az() * 6.28];
      const th = az() * 6.28;
      const zz = az() * 2 - 1;
      const rr = Math.sqrt(1 - zz * zz);
      o.eje = [rr * Math.cos(th), rr * Math.sin(th), zz];
      o.rAmp = 0.25 + az() * 0.85;
      o.rFrec = 0.12 + az() * 0.3;
      o.rFase = az() * 6.28;
      o.r0 = (az() - 0.5) * 1.2;
      o.s0 = escala;
      o.c0 = mezcla3(tx, claro, Math.pow(az(), 2));
      o.a0 = 0.22 + Math.pow(az(), 1.6) * 0.6;
      o.ox = 0; o.oy = 0; o.oz = 0; o.of = 0;            // atracción del cursor (se suma al caos)
    };
    items.forEach((o) => {
      if (o.tipo === 'monolito') {
        enCono(o, 27, 32);
        caos(o, 5 + az() * 3);
        o.a0 = 0.09 + az() * 0.06;
        o.rAmp *= 0.3;
      } else if (o.tipo === 'fragmento') {
        enCono(o, 8, 19);
        caos(o, 1.15 + az() * 0.5);
        o.a0 = 0.42 + az() * 0.3;
        o.rAmp *= 0.55;
      } else {
        enCono(o, 5, 30);
        caos(o, 0.7 * Math.pow(2.6 / 0.7, az()));
      }
      /* al ordenar, lo que sobra se aparta hacia afuera y hacia el fondo, y se apaga;
         unas pocas letras lejanas se quedan, tenues, como atmósfera, hasta el cambio de foco */
      const n = Math.hypot(o.base[0], o.base[1]) || 1;
      o.fuga = [(o.base[0] / n) * (2.5 + az() * 3), (o.base[1] / n) * (1.5 + az() * 2), -1.5 - az() * 3];
      o.apaga = 0.25 + az() * 1.05;
      o.queda = o.tipo === 'suelta' && o.base[2] < -5 && az() < 0.2;
    });
    items.sort((a, b) => a.base[2] - b.base[2]);       // de atrás hacia adelante
    const primerasPastillas = items.length;
    bloques.forEach((B) => { B.pastilla = nuevoItem({ tipo: 'pastilla', B }); });
    glifos.forEach((g) => {
      const o = nuevoItem({ tipo: 'glifo', inf: g.inf, em: g.em, g });
      enCono(o, 7, 24);
      caos(o, 0.9 + az() * 1.1);
      g.item = o;
    });
    const itemCursor = nuevoItem({ tipo: 'cursor' });

    return { bloques, palabras, glifos, items, primerasPastillas, cursor, parrafo, itemCursor, nLetras: r };
  }

  /* =====================================================================
     3 · DIBUJO: una malla con instancias y un shader de letras SDF
     ===================================================================== */
  const VERT = `
    uniform float uFoco; uniform float uApertura; uniform vec2 uNiebla; uniform float uNieblaMin;
    uniform vec2 uCerca; uniform float uPR;
    attribute vec3 aCentro; attribute vec4 aRot; attribute vec2 aTam; attribute vec4 aUV; attribute vec4 aCol; attribute vec4 aFx;
    varying vec2 vUv; varying vec2 vLocal; varying vec2 vTam; varying vec4 vCol; varying vec4 vFx; varying vec4 vForma; varying float vBlur;
    vec3 rotar(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
    void main() {
      vec3 local = vec3(position.xy * aTam, 0.0);
      vec3 p = aCentro + rotar(aRot, local);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float z = max(-mv.z, 0.05);
      float coc = uApertura * abs(z - uFoco) / z;              // círculo de confusión (px del escenario)
      float a = aCol.a;
      a *= mix(1.0, uNieblaMin, smoothstep(uNiebla.x, uNiebla.y, z));
      a *= smoothstep(uCerca.x, uCerca.y, z);
      a /= 1.0 + coc * 0.045;
      vCol = vec4(aCol.rgb, a);
      vBlur = coc * uPR;
      vUv = vec2(mix(aUV.x, aUV.z, position.x + 0.5), mix(aUV.w, aUV.y, position.y + 0.5));
      vLocal = local.xy;
      vTam = aTam;
      vForma = aUV;
      vFx = aFx;
    }`;
  const FRAG = `
    uniform sampler2D uAtlas;
    varying vec2 vUv; varying vec2 vLocal; varying vec2 vTam; varying vec4 vCol; varying vec4 vFx; varying vec4 vForma; varying float vBlur;
    void main() {
      float a;
      float halo = 0.0;
      vec3 c = vCol.rgb;
      if (vFx.w < 0.5) {
        /* desenfoque de profundidad: el borde de la letra se ensancha (hasta donde alcanza el campo) */
        float d = texture2D(uAtlas, vUv).r;
        float w = clamp(fwidth(d) * (0.7 + vBlur), 0.0, 0.5);
        a = smoothstep(0.7 - w, 0.7 + w, d);
        halo = smoothstep(0.08, 0.7, d) * vFx.x;
      } else {
        vec2 med = vForma.xy * 0.5;
        float rad = vForma.z;
        vec2 q = abs(vLocal) - med + vec2(rad);
        float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
        float aa = fwidth(dist) * (0.7 + vBlur);
        a = 1.0 - smoothstep(-aa, aa, dist);
        float aro = 1.0 - smoothstep(0.0, aa * 1.6, abs(dist + aa * 1.2) - aa * 0.4);
        c = mix(c, vec3(1.0), aro * vForma.w);
        float margen = 0.5 * min(vTam.x - vForma.x, vTam.y - vForma.y);   // el halo se apaga antes del borde del cuadro
        halo = (1.0 - smoothstep(0.0, margen * 0.9, max(dist, 0.0))) * vFx.x;
      }
      float alfa = a * vCol.a;
      if (alfa + halo <= 0.002) discard;
      vec3 rgb = c * alfa + mix(c, vec3(1.0), 0.35) * halo * 0.5 * vCol.a;
      gl_FragColor = vec4(rgb, alfa * (1.0 - vFx.y));
    }`;

  function crearDibujo(THREE, canvas, atlas, modelo) {
    const { items } = modelo;
    const N = items.length;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'default' });
    renderer.setClearColor(0x000000, 0);
    renderer.sortObjects = false;
    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(FOV, ASPECTO, 0.1, 80);
    camara.position.set(0, 0, 18);

    const tex = new THREE.DataTexture(atlas.datos, atlas.ancho, atlas.alto, THREE.RedFormat, THREE.UnsignedByteType);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.flipY = false;
    tex.unpackAlignment = 1;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;

    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0]), 3));
    geo.setIndex([0, 1, 2, 2, 1, 3]);
    const din = (n) => new THREE.InstancedBufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage);
    const at = { aCentro: din(3), aRot: din(4), aTam: din(2), aUV: new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aCol: din(4), aFx: din(4) };
    Object.keys(at).forEach((k) => geo.setAttribute(k, at[k]));
    geo.instanceCount = N;

    const uni = {
      uAtlas: { value: tex }, uFoco: { value: 15 }, uApertura: { value: 20 }, uNiebla: { value: new THREE.Vector2(18, 34) },
      uNieblaMin: { value: 0.15 }, uCerca: { value: new THREE.Vector2(3, 7) }, uPR: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: uni, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.NormalBlending, premultipliedAlpha: true, side: THREE.DoubleSide,
    });
    const malla = new THREE.Mesh(geo, mat);
    malla.frustumCulled = false;
    escena.add(malla);

    /* lo fijo de cada instancia: tramo del atlas (o la forma de la pastilla y del cursor) */
    const uv = at.aUV.array;
    const m = 0.12;   // margen del cuadro de pastillas y cursor: cabe el halo del pulso
    items.forEach((o, i) => {
      const j = i * 4;
      if (o.inf) {
        uv[j] = o.inf.u0; uv[j + 1] = o.inf.v0; uv[j + 2] = o.inf.u1; uv[j + 3] = o.inf.v1;
        o.tw = (o.inf.w / PX) * o.em; o.th = (o.inf.h / PX) * o.em;
      } else if (o.tipo === 'pastilla') {
        const B = o.B;
        uv[j] = B.pw; uv[j + 1] = B.ph; uv[j + 2] = Math.min(B.ph * 0.31, B.pw / 2); uv[j + 3] = B.borde;
        o.tw = B.pw + 2 * m; o.th = B.ph + 2 * m;
      } else if (o.tipo === 'cursor') {
        const c = modelo.cursor;
        uv[j] = c.w; uv[j + 1] = c.h; uv[j + 2] = c.w / 2; uv[j + 3] = 0;
        o.tw = c.w + 2 * m; o.th = c.h + 2 * m;
      }
    });
    at.aUV.needsUpdate = true;

    let prActual = 0;
    function medir() {
      const caja = (canvas.closest('.escenario') || canvas).getBoundingClientRect();
      const k = caja.width > 0 ? caja.width / ANCHO : 1;
      const pr = Math.min(2, Math.max(0.5, Math.min(2, window.devicePixelRatio || 1) * k));
      if (Math.abs(pr - prActual) > 0.01) {
        prActual = pr;
        renderer.setPixelRatio(pr);
        renderer.setSize(ANCHO, ALTO, false);
      }
      uni.uPR.value = pr;
    }
    medir();
    renderer.compile(escena, camara);

    return {
      renderer, camara, escena, malla, at, uni, tex, medir,
      destruir() { geo.dispose(); mat.dispose(); tex.dispose(); renderer.dispose(); },
    };
  }

  /* =====================================================================
     4 · LA COREOGRAFÍA
     t: segundos desde que la escena está lista · u: segundos desde que se ordenó (null: aún no)
     ===================================================================== */
  const T_LETRAS = 0.1;    // las letras salen de la oscuridad
  const T_PISTA = 1.4;     // aparece la pista «clic o Enter»
  const T_AUTO = 2.8;      // si nadie toca nada, se ordena sola
  const T_QUIETO = 1.6;    // …o 1,6 s después de que el cursor deje de moverse
  const T_MAX = 9;         // y a más tardar a los 9 s
  const U = {
    pastillas: 2.55,       // aparecen las etiquetas de color de los cinco bloques
    unir0: 3.8, cada: 0.33, // los bloques viajan a su fila, uno tras otro (hasta ~6,3)
    cursor0: 6.25,         // el cursor de texto aparece al final de la instrucción
    pulso0: 6.5, pulso1: 7.55, // un pulso la recorre, como quien la lee
    foco0: 7.45, foco1: 9.05,  // cambio de foco: la instrucción se va al fondo y se desenfoca
    fondo: 7.9, num: 8.35, kicker: 8.65, titulo: 8.9, frase: 9.7,
    fin: 10.7,
  };
  const DUR_PULSO = 1.15;  // pulso a pedido, ya armada
  /* la instrucción: en primer plano (al armarse) y al fondo (bajo el título, desenfocada) */
  const HEROE = { p: [0, 0.06, 0], r: [0, 0, 0], escala: 1, alfa: 1 };
  const FONDO = { p: [3.1, -2.7, -6.8], r: [-0.3, 0.46, 0.03], escala: 1.15, alfa: 0.46 };
  /* cámara y foco: [u, posición, a dónde mira, distancia de foco, apertura] */
  const TOMAS = [
    { u: 2.3, pos: [1.15, 0.55, 18.7], mira: [0.35, 0.15, -0.6], foco: 19.2, ap: 18 },
    { u: 4.0, pos: [-0.95, 0.25, 18.3], mira: [-0.1, 0.05, -0.6], foco: 18.9, ap: 24 },
    { u: 6.3, pos: [0, 0.02, 14.3], mira: [0, 0.02, 0], foco: 14.3, ap: 3 },
    { u: 7.55, pos: [0, 0, 13.9], mira: [0, 0, 0], foco: 13.9, ap: 3 },
    { u: 9.1, pos: [0, 0, 14], mira: [0, 0, 0], foco: 9.0, ap: 14 },
  ];
  const ESPERA_AP = 24;

  function camaraEspera(t, o) {
    const k = frena(t / 3.8);
    o.pos[0] = 0.22 * Math.sin(0.21 * t);
    o.pos[1] = 0.1 * Math.sin(0.17 * t + 1);
    o.pos[2] = mezcla(20.5, 15.6, k);
    o.mira[0] = 0.1 * Math.sin(0.21 * t + 0.4);
    o.mira[1] = 0.05 * Math.sin(0.15 * t);
    o.mira[2] = -1.5;
    o.foco = o.pos[2] - 0.2;
    o.ap = ESPERA_AP;
    return o;
  }

  /* curva de Hermite por las tomas (tangentes de Catmull-Rom; quieta en la primera y en la última) */
  function hermite(tomas, u, campo, i3, out) {
    const n = tomas.length;
    if (u <= tomas[0].u) { for (let c = 0; c < i3; c += 1) out[c] = tomas[0][campo][c]; return out; }
    if (u >= tomas[n - 1].u) { for (let c = 0; c < i3; c += 1) out[c] = tomas[n - 1][campo][c]; return out; }
    let i = 0;
    while (i < n - 2 && u > tomas[i + 1].u) i += 1;
    const A = tomas[i];
    const B = tomas[i + 1];
    const h = B.u - A.u;
    const s = (u - A.u) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1; const h10 = s3 - 2 * s2 + s; const h01 = -2 * s3 + 3 * s2; const h11 = s3 - s2;
    for (let c = 0; c < i3; c += 1) {
      const m0 = i === 0 ? 0 : (B[campo][c] - tomas[i - 1][campo][c]) / (B.u - tomas[i - 1].u);
      const m1 = i + 1 === n - 1 ? 0 : (tomas[i + 2][campo][c] - A[campo][c]) / (tomas[i + 2].u - A.u);
      out[c] = h00 * A[campo][c] + h10 * h * m0 + h01 * B[campo][c] + h11 * h * m1;
    }
    return out;
  }

  function crearCoreografia(modelo, dib) {
    const { bloques, palabras, glifos, items, itemCursor } = modelo;
    const N = items.length;
    const { aCentro, aRot, aTam, aCol, aFx } = dib.at;
    const P = aCentro.array; const R = aRot.array; const S = aTam.array; const C = aCol.array; const X = aFx.array;
    const cam = { pos: [0, 0, 18], mira: [0, 0, 0], foco: 15, ap: ESPERA_AP };
    const tomas = TOMAS.map((tm) => ({ u: tm.u, pos: tm.pos.slice(), mira: tm.mira.slice(), fz: [tm.foco, tm.ap] }));
    tomas.unshift({ u: 0, pos: [0, 0, 15.6], mira: [0, 0, -1.5], fz: [15.4, ESPERA_AP] });
    const fz = [0, 0];
    const qa = [0, 0, 0, 1]; const qb = [0, 0, 0, 1];
    const va = [0, 0, 0]; const vb = [0, 0, 0];
    const pPar = [0, 0, 0]; const qPar = [0, 0, 0, 1]; const qFondo = qEuler(FONDO.r[0], FONDO.r[1], FONDO.r[2], [0, 0, 0, 1]);
    const poseB = bloques.map(() => ({ p: [0, 0, 0], q: [0, 0, 0, 1] }));
    const blanco = colorMarca('tx');
    const luz = colorMarca('ce-claro');
    const fr = colorMarca('fr-claro');
    let msCuadro = 0;

    /* base de la cámara (para la atracción del cursor) */
    const der = [1, 0, 0]; const arr = [0, 1, 0]; const fre = [0, 0, -1];
    function ponerCamara() {
      const c = dib.camara;
      c.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
      c.lookAt(cam.mira[0], cam.mira[1], cam.mira[2]);
      c.updateMatrixWorld();
      const e = c.matrixWorld.elements;
      der[0] = e[0]; der[1] = e[1]; der[2] = e[2];
      arr[0] = e[4]; arr[1] = e[5]; arr[2] = e[6];
      fre[0] = -e[8]; fre[1] = -e[9]; fre[2] = -e[10];
      dib.uni.uFoco.value = cam.foco;
      dib.uni.uApertura.value = cam.ap;
    }

    function caosPos(o, t, out) {
      out[0] = o.base[0] + o.amp[0] * Math.sin(o.frec[0] * t + o.fase[0]);
      out[1] = o.base[1] + o.amp[1] * Math.sin(o.frec[1] * t + o.fase[1]);
      out[2] = o.base[2] + o.amp[2] * Math.sin(o.frec[2] * t + o.fase[2]);
      return out;
    }
    function caosRot(o, t, out) {
      return qEje(o.eje[0], o.eje[1], o.eje[2], o.r0 + o.rAmp * Math.sin(o.rFrec * t + o.rFase), out);
    }

    function escribir(i, x, y, z, q, tw, th, cr, cg, cb, a, halo, adit, tipo) {
      const j3 = i * 3; const j4 = i * 4; const j2 = i * 2;
      P[j3] = x; P[j3 + 1] = y; P[j3 + 2] = z;
      R[j4] = q[0]; R[j4 + 1] = q[1]; R[j4 + 2] = q[2]; R[j4 + 3] = q[3];
      S[j2] = tw; S[j2 + 1] = th;
      C[j4] = cr; C[j4 + 1] = cg; C[j4 + 2] = cb; C[j4 + 3] = a;
      X[j4] = halo; X[j4 + 1] = adit; X[j4 + 2] = 0; X[j4 + 3] = tipo;
    }

    /* ---------- cámara y foco en el instante (t, u) ---------- */
    function camaraEn(t, u, foto) {
      if (u === null) { camaraEspera(t, cam); return; }
      tomas[0].pos = foto.pos; tomas[0].mira = foto.mira; tomas[0].fz = foto.fz;
      hermite(tomas, u, 'pos', 3, cam.pos);
      hermite(tomas, u, 'mira', 3, cam.mira);
      hermite(tomas, u, 'fz', 2, fz);
      cam.foco = fz[0];
      cam.ap = Math.max(0, fz[1]);
    }

    /* ---------- pose de la instrucción: en primer plano y, al final, al fondo ---------- */
    function poseParrafo(u) {
      const k = u === null ? 0 : curva(tramo(u, U.foco0, U.foco1));
      for (let c = 0; c < 3; c += 1) pPar[c] = mezcla(HEROE.p[c], FONDO.p[c], k);
      qSlerp(FRENTE, qFondo, k, qPar);
      return { escala: mezcla(HEROE.escala, FONDO.escala, k), alfa: mezcla(HEROE.alfa, FONDO.alfa, k), k };
    }

    /* ---------- pose de cada bloque: flota, y al ensamblarse converge hacia su lugar en la instrucción ---------- */
    function posesBloques(u, par) {
      bloques.forEach((B, b) => {
        const pose = poseB[b];
        const flota = u === null ? 0 : suave(tramo(u, 1.6, 3.2)) * (1 - suave(tramo(u, B.a3 - 0.3, B.a3 + 0.3)));
        const k = u === null ? 0 : curva(tramo(u, B.a3, B.a3 + 0.92));
        rotar(qPar, B.pc[0] * par.escala, B.pc[1] * par.escala, 0, va);
        pose.p[0] = mezcla(B.p0[0], pPar[0] + va[0], k);
        pose.p[1] = mezcla(B.p0[1], pPar[1] + va[1], k) + 0.07 * Math.sin(1.1 * (u || 0) + B.fase) * flota;
        pose.p[2] = mezcla(B.p0[2], pPar[2] + va[2], k) + Math.sin(Math.PI * k) * 0.6;   // se acerca un poco en el viaje
        qSlerp(B.q0, qPar, k, pose.q);
      });
    }

    /* ---------- el cuadro ----------
       pulso: avance del pulso de lectura (0 a 1) o null */
    function pintar(t, u, foto, pulsoExtra) {
      const t0 = performance.now();
      camaraEn(t, u, foto);
      ponerCamara();
      const par = poseParrafo(u);
      posesBloques(u, par);
      const aparece = suave((t - T_LETRAS) / 1.7);
      const fin = u !== null && u >= U.fin;
      const uu = u === null ? -1 : u;

      /* pulso de lectura: en la secuencia o a pedido, ya armada */
      let pulso = -1;
      if (pulsoExtra !== null && pulsoExtra !== undefined) pulso = pulsoExtra;
      else if (u !== null && uu > U.pulso0 - 0.05 && uu < U.pulso1 + 0.6) pulso = tramo(uu, U.pulso0, U.pulso1);
      const cabeza = pulso < 0 ? -1e9 : -24 + pulso * (modelo.nLetras + 48);

      /* --- 1 · polvo de letras, monolitos y fragmentos: el caos --- */
      for (let i = 0; i < modelo.primerasPastillas; i += 1) {
        const o = items[i];
        if (fin) { escribir(i, 0, 0, 0, FRENTE, 0, 0, 0, 0, 0, 0, 0, 0, 0); continue; }
        caosPos(o, t, va);
        caosRot(o, t, qa);
        let alfa = o.a0 * aparece;
        let x = va[0] + o.ox; let y = va[1] + o.oy; let z = va[2] + o.oz;
        let halo = 0;
        if (u === null) {
          if (o.of > 0.001) { qSlerp(qa, FRENTE, o.of * 0.85, qa); alfa = Math.min(1, alfa * (1 + 1.25 * o.of)); halo = 0.3 * o.of; }
        } else {
          const decae = Math.exp(-uu * 1.6);
          x = va[0] + o.ox * decae; y = va[1] + o.oy * decae; z = va[2] + o.oz * decae;
          if (o.of > 0.001) qSlerp(qa, FRENTE, o.of * 0.85 * decae, qa);
          const f = frena(tramo(uu, o.apaga - 0.15, o.apaga + 2.1)) * (o.queda ? 0.25 : 1);
          x += o.fuga[0] * f; y += o.fuga[1] * f; z += o.fuga[2] * f;
          const se = suave(tramo(uu, o.apaga, o.apaga + 1.25));
          alfa *= o.queda ? mezcla(1, 0.4, se) * (1 - suave(tramo(uu, U.foco0 - 0.4, U.foco0 + 0.8))) : 1 - se;
        }
        if (alfa <= 0.003) { escribir(i, 0, 0, 0, FRENTE, 0, 0, 0, 0, 0, 0, 0, 0, 0); continue; }
        escribir(i, x, y, z, qa, o.tw * o.s0, o.th * o.s0, o.c0[0], o.c0[1], o.c0[2], alfa, halo, 0.55, 0);
      }

      /* --- 2 · las letras del prompt: caos → palabra → bloque → instrucción --- */
      for (let n = 0; n < glifos.length; n += 1) {
        const g = glifos[n];
        const o = g.item;
        const w = g.palabra;
        const B = bloques[g.b];
        const i = o.idx;
        caosPos(o, t, va);
        caosRot(o, t, qa);
        let x; let y; let z;
        let sz = o.s0;
        let cr = o.c0[0]; let cg = o.c0[1]; let cb = o.c0[2];
        let alfa = o.a0 * aparece;
        let halo = 0;
        let adit = 0.55;
        if (u === null) {
          x = va[0] + o.ox; y = va[1] + o.oy; z = va[2] + o.oz;
          if (o.of > 0.001) { qSlerp(qa, FRENTE, o.of * 0.85, qa); alfa = Math.min(1, alfa * (1 + 1.25 * o.of)); halo = 0.3 * o.of; }
        } else {
          const decae = Math.exp(-uu * 1.6);
          if (o.of > 0.001) qSlerp(qa, FRENTE, o.of * 0.85 * decae, qa);
          const x0 = va[0] + o.ox * decae; const y0 = va[1] + o.oy * decae; const z0 = va[2] + o.oz * decae;
          /* fase 1: hacia su palabra, flotando cerca de su bloque (camino curvo) */
          const k1 = curva(tramo(uu, g.a1, g.a1 + g.d1));
          const fl = 0.05 * Math.sin(1.3 * uu + w.fase);
          rotar(w.fq, g.lx, g.ly, 0, vb);
          const x1 = w.f[0] + vb[0]; const y1 = w.f[1] + vb[1] + fl; const z1 = w.f[2] + vb[2];
          const dist = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
          const mx = (x0 + x1) / 2 + g.curva[0] * dist * 0.22;
          const my = (y0 + y1) / 2 + g.curva[1] * dist * 0.22;
          const mz = (z0 + z1) / 2 + g.curva[2] * dist * 0.22;
          const e1 = 1 - k1;
          x = e1 * e1 * x0 + 2 * e1 * k1 * mx + k1 * k1 * x1;
          y = e1 * e1 * y0 + 2 * e1 * k1 * my + k1 * k1 * y1;
          z = e1 * e1 * z0 + 2 * e1 * k1 * mz + k1 * k1 * z1;
          qSlerp(qa, w.fq, k1, qb);
          /* fase 2: la palabra entra a su línea en el bloque */
          const k2 = curva(tramo(uu, w.a2, w.a2 + w.d2));
          if (k2 > 0) {
            const pose = poseB[g.b];
            rotar(pose.q, g.bx, g.by, 0, vb);
            const arco = Math.sin(Math.PI * k2) * 0.35;
            x = mezcla(x, pose.p[0] + vb[0], k2);
            y = mezcla(y, pose.p[1] + vb[1], k2);
            z = mezcla(z, pose.p[2] + vb[2], k2) + arco;
            qSlerp(qb, pose.q, k2, qb);
          }
          /* fase 3: la palabra viaja a su lugar en la instrucción completa */
          const k3 = curva(tramo(uu, w.a3, w.a3 + w.d3));
          if (k3 > 0) {
            rotar(qPar, g.qx * par.escala, g.qy * par.escala, 0, vb);
            const arco = Math.sin(Math.PI * k3);
            x = mezcla(x, pPar[0] + vb[0], k3);
            y = mezcla(y, pPar[1] + vb[1], k3);
            z = mezcla(z, pPar[2] + vb[2], k3) + arco * w.alza;
            qSlerp(qb, qPar, k3, qb);
            sz = mezcla(1, par.escala, k3);
          } else {
            sz = mezcla(o.s0, 1, k1);
          }
          qa[0] = qb[0]; qa[1] = qb[1]; qa[2] = qb[2]; qa[3] = qb[3];
          /* color: del polvo al tinte de su pieza (agrupadas) y al blanco (ordenadas) */
          const tin = B.tinte;
          cr = mezcla(mezcla(cr, tin[0], k1), blanco[0], k2);
          cg = mezcla(mezcla(cg, tin[1], k1), blanco[1], k2);
          cb = mezcla(mezcla(cb, tin[2], k1), blanco[2], k2);
          if (g.esEtiq) {
            const kp = tramo(uu, U.pastillas + 0.09 * g.b, U.pastillas + 0.09 * g.b + 0.35);
            cr = mezcla(cr, B.letra[0], kp); cg = mezcla(cg, B.letra[1], kp); cb = mezcla(cb, B.letra[2], kp);
          }
          alfa = mezcla(o.a0 * aparece, 1, k1) * par.alfa;
          adit = mezcla(0.55, 0, k1);
          /* pulso de lectura */
          if (pulso >= 0) {
            const d = (g.r - cabeza) / 16;
            const p = Math.exp(-d * d);
            /* lo ya leído conserva un resto de luz celeste que se apaga despacio */
            const resto = g.r < cabeza ? 0.3 * Math.exp(-(cabeza - g.r) / 45) : 0;
            const tinte = Math.min(1, p * 0.85 + resto);
            if (!g.esEtiq) { cr = mezcla(cr, luz[0], tinte); cg = mezcla(cg, luz[1], tinte); cb = mezcla(cb, luz[2], tinte); }
            halo = p * 0.75 + resto * 0.4;
            alfa = Math.min(1, alfa * (1 + 0.35 * p));
            rotar(qPar, 0, 0, 1, vb);
            x += vb[0] * p * 0.14; y += vb[1] * p * 0.14; z += vb[2] * p * 0.14;
            sz *= 1 + 0.06 * p;
          }
        }
        escribir(i, x, y, z, qa, o.tw * sz, o.th * sz, cr, cg, cb, alfa, halo, adit, 0);
      }

      /* --- 3 · pastillas de color (una por bloque): nacen en el bloque y viajan con su etiqueta --- */
      bloques.forEach((B) => {
        const i = B.pastilla.idx;
        if (u === null) { escribir(i, 0, 0, 0, FRENTE, 0, 0, 0, 0, 0, 0, 0, 0, 1); return; }
        const a0 = U.pastillas + 0.09 * B.b;
        const kp = tramo(uu, a0, a0 + 0.55);
        if (kp <= 0) { escribir(i, 0, 0, 0, FRENTE, 0, 0, 0, 0, 0, 0, 0, 0, 1); return; }
        const w = palabras[B.etiqueta.i];
        const pose = poseB[B.b];
        rotar(pose.q, B.pBx - B.cx, B.pBy - B.cy, -0.004, vb);
        let x = pose.p[0] + vb[0]; let y = pose.p[1] + vb[1]; let z = pose.p[2] + vb[2];
        qa[0] = pose.q[0]; qa[1] = pose.q[1]; qa[2] = pose.q[2]; qa[3] = pose.q[3];
        let sz = rebota(kp);
        const k3 = curva(tramo(uu, w.a3, w.a3 + w.d3));
        if (k3 > 0) {
          rotar(qPar, B.pQx * par.escala, B.pQy * par.escala, -0.004, vb);
          const arco = Math.sin(Math.PI * k3);
          x = mezcla(x, pPar[0] + vb[0], k3);
          y = mezcla(y, pPar[1] + vb[1], k3);
          z = mezcla(z, pPar[2] + vb[2], k3) + arco * w.alza;
          qSlerp(qa, qPar, k3, qa);
          sz *= mezcla(1, par.escala, k3);
        }
        let halo = 0;
        let cr = B.fondo[0]; let cg = B.fondo[1]; let cb = B.fondo[2];
        if (pulso >= 0) {
          const r0 = modelo.glifos[w.glifos[0]].r;
          const d = (r0 + 3 - cabeza) / 14;
          const p = Math.exp(-d * d);
          halo = p * 0.85;
          cr = mezcla(cr, 1, p * 0.22); cg = mezcla(cg, 1, p * 0.22); cb = mezcla(cb, 1, p * 0.22);
        }
        const o = B.pastilla;
        escribir(i, x, y, z, qa, o.tw * sz, o.th * sz, cr, cg, cb, sat(kp * 3) * par.alfa, halo, 0, 1);
      });

      /* --- 4 · el cursor de texto al final de la instrucción: la instrucción está completa --- */
      {
        const i = itemCursor.idx;
        let alfa = 0;
        if (u !== null && uu > U.cursor0 && uu < U.pulso1 + 0.45) {
          const fase = (uu - U.cursor0) / 0.5;
          const parpadeo = Math.floor(fase) % 2 === 0 ? 1 : 0.15;
          alfa = (uu < U.pulso0 ? parpadeo : 1 - tramo(uu, U.pulso1 - 0.1, U.pulso1 + 0.4)) * tramo(uu, U.cursor0, U.cursor0 + 0.12);
        }
        if (alfa > 0) {
          const c = modelo.cursor;
          rotar(qPar, c.x * par.escala, c.y * par.escala, 0, vb);
          const llega = pulso >= 0 ? Math.exp(-Math.pow((modelo.nLetras - cabeza) / 14, 2)) : 0;
          escribir(i, pPar[0] + vb[0], pPar[1] + vb[1], pPar[2] + vb[2], qPar, itemCursor.tw * par.escala, itemCursor.th * par.escala,
            mezcla(luz[0], fr[0], llega), mezcla(luz[1], fr[1], llega), mezcla(luz[2], fr[2], llega), alfa, 0.3 + 0.6 * llega, 0, 2);
        } else escribir(i, 0, 0, 0, FRENTE, 0, 0, 0, 0, 0, 0, 0, 0, 2);
      }

      /* niebla: lejos se apaga; muy cerca de la cámara, también */
      const un = dib.uni;
      if (u === null || uu < U.foco0) { un.uNiebla.value.set(14, 30); un.uNieblaMin.value = 0.08; }
      else { const k = curva(tramo(uu, U.foco0, U.foco1)); un.uNiebla.value.set(mezcla(14, 15, k), mezcla(30, 28, k)); un.uNieblaMin.value = mezcla(0.08, 0.4, k); }
      un.uCerca.value.set(2.2, 6.5);

      [aCentro, aRot, aTam, aCol, aFx].forEach((a) => { a.needsUpdate = true; });
      dib.renderer.render(dib.escena, dib.camara);
      msCuadro = msCuadro * 0.9 + (performance.now() - t0) * 0.1;
    }

    /* ---------- atracción del cursor (antes de ordenar): cerca del cursor las letras se acercan, se enderezan y brillan ---------- */
    const RADIO = 250;
    function atraer(dt, t, cursor) {
      const k = 1 - Math.exp(-dt * 2.6);
      for (let n = 0; n < N; n += 1) {
        const o = items[n];
        if (!o.base) continue;
        caosPos(o, t, va);
        const rx = va[0] - cam.pos[0]; const ry = va[1] - cam.pos[1]; const rz = va[2] - cam.pos[2];
        const prof = rx * fre[0] + ry * fre[1] + rz * fre[2];
        let tx = 0; let ty = 0; let tz = 0; let f = 0;
        if (cursor && prof > 0.5) {
          const sx = (rx * der[0] + ry * der[1] + rz * der[2]) / (prof * TAN * ASPECTO);
          const sy = (rx * arr[0] + ry * arr[1] + rz * arr[2]) / (prof * TAN);
          const px = ((sx + 1) / 2) * ANCHO;
          const py = ((1 - sy) / 2) * ALTO;
          const d = Math.hypot(px - cursor.x, py - cursor.y);
          if (d < RADIO) {
            f = 1 - d / RADIO;
            f = f * f * (3 - 2 * f) * cursor.fuerza;
            /* el punto del cursor a la misma profundidad */
            const cx = ((cursor.x / ANCHO) * 2 - 1) * prof * TAN * ASPECTO;
            const cy = (1 - (cursor.y / ALTO) * 2) * prof * TAN;
            const lx = cx - sx * prof * TAN * ASPECTO;
            const ly = cy - sy * prof * TAN;
            const tira = 0.42 * f;
            tx = (der[0] * lx + arr[0] * ly) * tira;
            ty = (der[1] * lx + arr[1] * ly) * tira;
            tz = (der[2] * lx + arr[2] * ly) * tira;
          }
        }
        o.ox += (tx - o.ox) * k; o.oy += (ty - o.oy) * k; o.oz += (tz - o.oz) * k;
        o.of += (f - o.of) * k;
      }
    }

    function soltar() { items.forEach((o) => { o.ox = 0; o.oy = 0; o.oz = 0; o.of = 0; }); }

    /* la cámara al momento de ordenar: de ahí parte la toma */
    function foto(t) {
      camaraEspera(t, cam);
      return { pos: cam.pos.slice(), mira: cam.mira.slice(), fz: [cam.foco, cam.ap] };
    }

    items.forEach((o, i) => { o.idx = i; });
    return { pintar, atraer, soltar, foto, ms: () => msCuadro };
  }

  /* =====================================================================
     5 · LA APERTURA EN LA LÁMINA
     ===================================================================== */
  const CLASES_FINAL = ['ve-foco', 've-fondo', 've-num', 've-kicker', 've-titulo', 've-frase'];

  function marcar(st, clase) { st.el.classList.add(clase); }

  function medirMando(st) {
    const alt = st.ctx.slide.querySelector(':scope > .alternar-vista');
    const izq = alt && alt.offsetWidth ? alt.offsetLeft + alt.offsetWidth + 10 : 72;
    st.el.style.setProperty('--p02-izq', `${izq}px`);
  }

  function pintarFinal(st) {
    if (!st.listo || st.fallo) return;
    st.pulsoExtra = null;
    st.esc.pintar(st.t, U.fin, st.fotoCam, null);
  }

  function alFinal(st, inmediato) {
    const el = st.el;
    if (inmediato) el.classList.add('p02-rapido');
    CLASES_FINAL.forEach((c) => el.classList.add(c));
    el.classList.remove('ve-pista', 'p02-sin-cursor');
    el.classList.add('p02-final');
    st.final = true;
    if (st.tOrden === null) { st.tOrden = st.t - U.fin; st.fotoCam = st.fotoCam || FOTO_PREDET; }
    if (inmediato) pintarFinal(st);
  }
  const FOTO_PREDET = { pos: [0, 0, 15.6], mira: [0, 0, -1.5], fz: [15.4, ESPERA_AP] };

  function ordenar(st) {
    if (st.tOrden !== null || !st.listo) return;
    st.tOrden = st.t;
    st.fotoCam = st.esc.foto(st.t);
    st.el.classList.remove('ve-pista', 'p02-sin-cursor');
    /* un anillo fino desde el cursor (o desde el centro): el «clic» se ve */
    const a = st.anillo;
    const p = st.conPuntero ? st.objetivo : { x: ANCHO / 2, y: ALTO / 2 };
    a.style.left = `${p.x.toFixed(1)}px`;
    a.style.top = `${p.y.toFixed(1)}px`;
    a.classList.remove('activo');
    void a.offsetWidth;
    a.classList.add('activo');
  }

  /* clic o Enter: ordena; ya armada, el pulso vuelve a leer la instrucción */
  function accion(st) {
    if (!st.listo || st.fallo || st.ctx.reducido()) return;
    if (st.tOrden === null) { ordenar(st); iniciarBucle(st); return; }
    if (!st.final) return;
    if (st.pulsoExtra !== null && st.reloj - st.pulsoExtra < DUR_PULSO * 0.8) return;
    st.pulsoExtra = st.reloj;
    iniciarBucle(st);
  }

  function avanzar(st, dt) {
    st.reloj += dt;
    if (!st.final) st.t += dt;
    const t = st.t;
    if (st.tOrden === null) {
      if (!st.conPuntero) st.cursor = null;
      else st.cursor = { x: st.objetivo.x, y: st.objetivo.y, fuerza: 1 };
      st.esc.atraer(dt, t, st.cursor);
      if (t >= T_PISTA) marcar(st, 've-pista');
      const quieto = !st.conPuntero || t - st.ultimoMov > T_QUIETO;
      if ((t >= T_AUTO && quieto) || t >= T_MAX) ordenar(st);
    }
    if (st.tOrden !== null && !st.final) {
      const u = t - st.tOrden;
      if (u >= U.unir0 + 0.6) marcar(st, 've-luz');      // luz tenue detrás de la instrucción
      if (u >= U.foco0 + 0.15) marcar(st, 've-foco');   // el desenfoque fuerte del final (CSS, sobre el canvas)
      if (u >= U.fondo) marcar(st, 've-fondo');
      if (u >= U.num) marcar(st, 've-num');
      if (u >= U.kicker) marcar(st, 've-kicker');
      if (u >= U.titulo) marcar(st, 've-titulo');
      if (u >= U.frase) marcar(st, 've-frase');
      if (u >= U.fin) alFinal(st, false);
    }
    let pulsoExtra = null;
    if (st.final && st.pulsoExtra !== null) {
      const p = (st.reloj - st.pulsoExtra) / DUR_PULSO;
      if (p <= 1.4) pulsoExtra = p; else st.pulsoExtra = null;
    }
    const u = st.tOrden === null ? null : st.final ? U.fin : t - st.tOrden;
    st.esc.pintar(t, u, st.fotoCam, pulsoExtra);
  }

  function detener(st) {
    if (st.raf) cancelAnimationFrame(st.raf);
    st.raf = 0;
  }

  function iniciarBucle(st) {
    if (st.raf || !st.activa || !st.listo || st.fallo) return;
    st.ultimo = performance.now();
    const cuadro = (ahora) => {
      st.raf = 0;
      if (!st.activa) return;
      const dt = Math.min(0.05, Math.max(0, (ahora - st.ultimo) / 1000));
      st.ultimo = ahora;
      avanzar(st, dt);
      if (st.final && st.pulsoExtra === null) return;   // portadilla quieta: el bucle se detiene
      st.raf = requestAnimationFrame(cuadro);
    };
    st.raf = requestAnimationFrame(cuadro);
  }

  function arrancar(st) {
    if (!st.listo || st.fallo || !st.activa) return;
    st.dib.medir();
    if (st.ctx.reducido()) { alFinal(st, true); return; }
    if (st.final) { pintarFinal(st); return; }
    iniciarBucle(st);
  }

  function saltar(st) {
    if (st.final) return;
    detener(st);
    st.anillo.classList.remove('activo');
    alFinal(st, true);
  }

  function repetir(st) {
    if (st.ctx.reducido() || st.fallo || !st.listo) return;   // sin escena no hay nada que repetir
    detener(st);
    const el = st.el;
    el.classList.add('p02-seco');
    el.classList.remove('p02-rapido', 'p02-final', 've-pista', 've-luz', ...CLASES_FINAL);
    el.classList.add('p02-sin-cursor');
    st.anillo.classList.remove('activo');
    void el.offsetWidth;   // aplica el estado oculto sin transiciones
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('p02-seco')));
    Object.assign(st, { t: 0, tOrden: null, final: false, pulsoExtra: null, fotoCam: null, ultimoMov: -10 });
    if (st.listo && !st.fallo) {
      st.esc.soltar();
      st.esc.pintar(0, null, null, null);
    }
    iniciarBucle(st);
  }

  /* sin WebGL (o si se pierde el contexto): la portadilla final en HTML */
  function sinEscena(st, err) {
    if (err) console.warn('La portadilla 02 se muestra sin la escena 3D:', err);
    st.fallo = true;
    detener(st);
    st.lienzo.hidden = true;
    st.el.classList.add('p02-sin-3d');
    alFinal(st, true);
  }

  let promesaThree = null;

  Experiencias.registrar('portadilla-02', {
    montar(el, ctx) {
      const st = {
        el, ctx, dib: null, esc: null, lienzo: null, listo: false, fallo: false, activa: false, raf: 0, ultimo: 0,
        t: 0, reloj: 0, tOrden: null, final: false, pulsoExtra: null, fotoCam: null,
        conPuntero: false, objetivo: { x: ANCHO / 2, y: ALTO / 2 }, ultimoMov: -10, cursor: null,
      };
      ctx.st = st;
      st.U = U;
      el._portadilla02 = st;   // para revisar en la consola (y para las pruebas: st.esc.pintar(t, u, …))

      el.classList.add('p02', 'p02-sin-cursor');
      const capa = (tag, clase) => { const n = document.createElement(tag); n.className = clase; n.setAttribute('aria-hidden', 'true'); return n; };
      const fondo = capa('div', 'p02-fondo');
      const luz = capa('div', 'p02-luz');
      const lienzo = capa('canvas', 'p02-lienzo');
      const vineta = capa('div', 'p02-vineta');
      const velo = capa('div', 'p02-velo');
      const anillo = capa('span', 'p02-anillo');
      el.prepend(fondo, luz, lienzo, vineta, velo, anillo);
      st.lienzo = lienzo;
      st.anillo = anillo;
      el.insertAdjacentHTML('beforeend', `
        <p class="p02-pista" aria-hidden="true">Haz clic o presiona <kbd>Enter</kbd> para ordenar las palabras</p>
        <div class="p02-mando solo-web" role="group" aria-label="Apertura">
          <button type="button" class="p02-btn p02-repetir" title="Repetir la apertura (A)"><span aria-hidden="true">↺</span> Repetir <kbd>A</kbd></button>
          <button type="button" class="p02-btn p02-saltar" title="Saltar al final (S)">Saltar <span aria-hidden="true">»</span> <kbd>S</kbd></button>
        </div>`);

      /* el título aparece palabra por palabra (sigue siendo texto real) */
      const h1 = el.querySelector('.p02-titulo');
      if (h1 && !h1.querySelector('.p02-pal')) {
        const pals = h1.textContent.trim().split(/\s+/);
        h1.textContent = '';
        pals.forEach((p, i) => {
          if (i) h1.append(' ');
          const s = document.createElement('span');
          s.className = 'p02-pal';
          s.style.setProperty('--i', String(i));
          s.textContent = p;
          h1.append(s);
        });
      }

      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        st.objetivo = { x: ((e.clientX - r.left) / r.width) * ANCHO, y: ((e.clientY - r.top) / r.height) * ALTO };
        st.conPuntero = true;
        st.ultimoMov = st.t;
      });
      el.addEventListener('pointerleave', () => { st.conPuntero = false; });
      el.addEventListener('click', (e) => { if (!e.target.closest('button, a')) accion(st); });
      const boton = (sel, fn) => el.querySelector(sel).addEventListener('click', (e) => {
        fn(st);
        if (e.detail > 0) e.currentTarget.blur();   // con el mouse, el foco vuelve a la lámina (espacio y Enter)
      });
      boton('.p02-saltar', saltar);
      boton('.p02-repetir', repetir);
      window.addEventListener('resize', () => {
        if (!st.activa || !st.listo || st.fallo) return;
        st.dib.medir();
        if (!st.raf) {
          const u = st.tOrden === null ? null : st.final ? U.fin : st.t - st.tOrden;
          st.esc.pintar(st.t, u, st.fotoCam, null);
        }
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => medirMando(st));

      if (ctx.reducido()) alFinal(st, true);

      const piezas = leerPiezas(el);
      promesaThree = promesaThree || import('./vendor/three.module.js');
      Promise.all([promesaThree, cargarLetras().then(() => hacerAtlas(entradasAtlas(piezas)))])
        .then(([THREE, atlas]) => {
          const modelo = crearModelo(piezas, atlas);
          st.dib = crearDibujo(THREE, lienzo, atlas, modelo);
          st.esc = crearCoreografia(modelo, st.dib);
          st.modelo = modelo;
          lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sinEscena(st, 'se perdió el contexto WebGL'); });
          st.listo = true;
          if (st.final) pintarFinal(st); else st.esc.pintar(0, null, null, null);
          arrancar(st);
        })
        .catch((err) => sinEscena(st, err));
    },

    entrar(el, ctx) {
      const st = ctx.st;
      if (!st) return;
      st.activa = true;
      /* si se volvió con «Ver la experiencia», ese botón suelta el foco: Enter y espacio vuelven a la lámina */
      const alt = ctx.slide.querySelector(':scope > .alternar-vista');
      if (alt && document.activeElement === alt) alt.blur();
      medirMando(st);
      arrancar(st);
    },

    salir(el, ctx) {
      const st = ctx.st;
      if (!st) return;
      st.activa = false;
      detener(st);
    },

    tecla(e, el, ctx) {
      const st = ctx.st;
      if (!st || e.repeat) return false;
      const indice = document.getElementById('indice');
      if ((indice && !indice.hidden) || document.querySelector('dialog[open]')) return false;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'Enter') {
        if (e.target && e.target.closest && e.target.closest('button, a, [role="button"]')) return false;
        accion(st);
        return true;
      }
      if (k === 's') { saltar(st); return true; }
      if (k === 'a') { repetir(st); return true; }
      return false;
    },
  });
})();
