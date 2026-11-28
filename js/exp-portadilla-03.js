/* =====================================================================
   EXPERIENCIA · La obra (portadilla 03 · «Salas 1 · Entregas 1 y 2»)
   De las ideas a la acción: unos 9 segundos desde el clic (12 si arranca sola). Un
   piso cuadriculado y vacío, en penumbra, y un punto frambuesa: la idea. Con un clic
   (o Enter) la idea traza en el piso los planos de dos estaciones de trabajo; sus
   piezas emergen del piso o se materializan desde su contorno y se ensamblan; en la
   primera se ordena la ficha de la entrega 1 (tres usos y dos límites) y en la
   segunda encajan las partes del prompt de la entrega 2 ([rol], [contexto], [tarea]
   y [formato]). Dos pulsos de luz salen de la idea y encienden las estaciones de
   abajo hacia arriba, la cámara se abre (como un objetivo descentrable de fotografía
   de arquitectura) y aparece la portadilla. Si nadie toca nada, empieza sola a los
   3 s. Al final la escena queda quieta: no se dibuja ningún cuadro mientras nadie
   la toque.
   Ya armada, cada estación se mira de cerca con el cursor encima y un clic, o con
   las teclas 1 y 2 (los textos de cada una están en la lámina, en .p03-detalle).
   Teclas en la lámina: Enter empieza (ya armada, recorre las estaciones) · 1 y 2
   acercan cada estación · Esc vuelve · S salta al final · A repite. Las flechas, el
   espacio y las demás teclas siguen siendo del motor.
   Three.js r187 (js/vendor) se carga con import dinámico la primera vez. Sin WebGL
   queda la portadilla final en HTML sobre la foto de la lámina original.
   ===================================================================== */
(function () {
  'use strict';

  if (!window.Experiencias) return;

  const ANCHO = 1280;
  const ALTO = 720;

  /* ---------- Utilidades (las de la portadilla 01 y dos curvas más) ---------- */
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const tramo = (u, a, b) => sat((u - a) / (b - a));
  const suave = (t) => { const x = sat(t); return x * x * (3 - 2 * x); };
  const curva = (t) => { const x = sat(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const frena = (t) => { const x = sat(t); return 1 - Math.pow(1 - x, 3); };
  const asienta = (t) => { const x = sat(t); return 1 - Math.pow(1 - x, 5); };            // llega rápido y se posa
  const lento = (t) => { const x = sat(t); return x * x * x * (x * (x * 6 - 15) + 10); };   // cámara: sin tirones
  const mezcla = (a, b, t) => a + (b - a) * t;

  /* colores de marca.css: «--ce-rgb: 61,155,233» → [61, 155, 233] */
  const MARCA = {};
  function leerMarca() {
    const raiz = getComputedStyle(document.documentElement);
    const rgb = (n, d) => {
      const p = raiz.getPropertyValue(`--${n}-rgb`).split(',').map((x) => Number(x.trim()));
      return p.length === 3 && p.every((x) => Number.isFinite(x)) ? p : d;
    };
    const hex = (n, d) => raiz.getPropertyValue(`--${n}`).trim() || d;
    Object.assign(MARCA, {
      noche: rgb('noche', [0, 6, 15]), noche2: rgb('noche-2', [7, 19, 40]), noche3: rgb('noche-3', [12, 28, 56]),
      ce: rgb('ce', [61, 155, 233]), ceo: rgb('ce-o', [31, 111, 178]), claro: rgb('ce-claro', [159, 208, 250]),
      fr: rgb('fr', [190, 52, 85]), frClaro: rgb('fr-claro', [242, 85, 122]), fu: rgb('fu', [237, 21, 102]),
      en: rgb('en', [11, 86, 201]),
      tx: hex('tx', '#EEF3FA'), tx2: hex('tx-2', '#B9C5D5'), tx3: hex('tx-3', '#8291A8'), ceTx: hex('ce-tx', '#DDEEFF'),
      neutro: hex('neutro-claro', '#F3F4F6'),
    });
  }
  const css = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a === undefined ? 1 : a})`;

  /* =====================================================================
     1 · EL GUION
     t: segundos en la lámina · u: segundos desde que empezó la obra
     ===================================================================== */
  const T_PISTA = 1.3;      // aparece la pista «clic o Enter»
  const T_AUTO = 2.8;       // si nadie toca nada, la obra empieza sola
  const U = {
    planos: [0.1, 0.35],    // la idea traza el camino y la planta de cada estación
    obra: [0.6, 1.55],      // emergen las piezas de cada estación
    pulso: [4.15, 4.35],    // sale cada pulso desde la idea
    vel: 5.4,               // velocidad media del pulso (m/s)
    subida: 0.75,           // lo que tarda la luz en subir por una estación
    cam1: 8.9,              // la cámara llega a la composición final
    fondo: 6.0, num: 6.35, kicker: 6.7, titulo: 6.95, frase: 7.85,
    fin: 9.2,
  };
  const CLASES_FINAL = ['ve-fondo', 've-num', 've-kicker', 've-titulo', 've-frase'];

  /* El lugar (metros; el piso es y = 0): la idea y dos estaciones escalonadas en profundidad.
     Cada estación: una base en el piso, su mueble (piezas relativas al centro de la base) y una pantalla. */
  const IDEA = { x: 0.0, z: 1.5 };
  const ESTACIONES = [
    { // 1 · la ficha: un atril alto y angosto, adelante a la izquierda
      x: -1.5, z: 0.5, base: [2.0, 1.5],
      piezas: [
        { tam: [0.5, 0.84, 0.46], pos: [0, 0.48, -0.02], modo: 'emerge', t: 0.18, oscura: true },
        { tam: [1.56, 0.06, 0.74], pos: [0, 0.93, 0.04], modo: 'vuela', t: 0.5, de: { dy: 0.7, rz: -0.05 } },
      ],
      panel: { ancho: 1.42, y: 1.98, z: -0.18 },
      camino: [[IDEA.x, IDEA.z], [-1.5, IDEA.z], [-1.5, 1.36]],
      planta: [-2.62, -0.32, -0.38, 1.32],
    },
    { // 2 · la plantilla de prompt: una mesa ancha, atrás a la derecha, con la versión 1 detrás
      x: 2.0, z: -1.0, base: [3.0, 1.6],
      piezas: [
        { tam: [0.06, 0.84, 0.72], pos: [-1.17, 0.48, 0.04], modo: 'emerge', t: 0.18, oscura: true },
        { tam: [0.62, 0.84, 0.6], pos: [0.86, 0.48, -0.02], modo: 'emerge', t: 0.26, oscura: true },
        { tam: [2.42, 0.06, 0.76], pos: [-0.04, 0.93, 0.04], modo: 'vuela', t: 0.5, de: { dy: 0.7, rz: 0.05 } },
      ],
      panel: { ancho: 2.5, y: 1.74, z: -0.18 },
      camino: [[IDEA.x, IDEA.z], [2.0, IDEA.z], [2.0, -0.08]],
      planta: [0.43, -1.87, 3.57, -0.13],
    },
  ];
  ESTACIONES.forEach((E) => {
    E.largo = 0;
    for (let k = 1; k < E.camino.length; k += 1) {
      E.largo += Math.hypot(E.camino[k][0] - E.camino[k - 1][0], E.camino[k][1] - E.camino[k - 1][1]);
    }
  });
  const llegada = (i) => U.pulso[i] + 0.2 + ESTACIONES[i].largo / U.vel;

  /* Cámara: un punto de mira, distancia, giro, inclinación, lente y desplazamiento de lente
     (sx, sy en fracciones del cuadro: como un objetivo descentrable de fotografía de arquitectura,
     corre la imagen sin torcer las verticales). */
  const CLAVES_CAM = ['tx', 'ty', 'tz', 'dist', 'yaw', 'pitch', 'fov', 'sx', 'sy'];
  const cam = (o) => Object.assign({ fov: 27, sx: 0, sy: 0 }, o);
  const CAM = {
    espera: cam({ tx: 0.1, ty: 0.55, tz: 0.4, dist: 13.0, yaw: 0.0, pitch: 0.09, sy: -0.02 }),
    /* la final se buscó midiendo: las dos estaciones a la derecha del título, lejos del pie y de los arcos */
    final: cam({ tx: 0.25, ty: 1.1, tz: -0.2, dist: 18.2, yaw: -0.8, pitch: 0.45, sx: 0.343, sy: 0.09 }),
  };
  /* el recorrido mientras se arma: pasa cerca de cada estación cuando se llena su pantalla */
  const RECORRIDO = [
    { u: 1.5, cam: cam({ tx: -1.15, ty: 1.15, tz: 0.6, dist: 9.4, yaw: 0.16, pitch: 0.12 }) },
    { u: 2.75, cam: cam({ tx: -1.35, ty: 1.6, tz: 0.4, dist: 7.9, yaw: 0.22, pitch: 0.08 }) },
    { u: 3.9, cam: cam({ tx: 1.75, ty: 1.4, tz: -0.9, dist: 7.4, yaw: -0.18, pitch: 0.1 }) },
    { u: 4.75, cam: cam({ tx: 0.2, ty: 0.85, tz: 0.3, dist: 11.6, yaw: -0.1, pitch: 0.3 }) },
  ];
  /* casi en el final antes de que aparezca el título: así nada cruza por detrás del texto */
  RECORRIDO.push({ u: 7.3, cam: (() => {
    const a = RECORRIDO[RECORRIDO.length - 1].cam;
    const p = {};
    CLAVES_CAM.forEach((k) => { p[k] = a[k] + (CAM.final[k] - a[k]) * 0.9; });
    return p;
  })() });
  const mezclaCam = (a, b, t) => {
    const p = {};
    CLAVES_CAM.forEach((k) => { p[k] = mezcla(a[k], b[k], t); });
    return p;
  };
  const camEspera = (t) => Object.assign({}, CAM.espera, { dist: CAM.espera.dist - 0.1 * t, yaw: 0.035 * Math.sin(t * 0.33) });
  /* curva de Hermite por las claves: parte quieta, no se detiene en el camino y se posa en el final */
  function camEn(u, cam0) {
    if (u >= U.cam1) return Object.assign({}, CAM.final);
    const claves = [{ u: 0, cam: cam0 }].concat(RECORRIDO, [{ u: U.cam1, cam: CAM.final }]);
    let i = 0;
    while (i < claves.length - 2 && u > claves[i + 1].u) i += 1;
    const a = claves[i];
    const b = claves[i + 1];
    const d = b.u - a.u;
    const s = sat((Math.max(u, 0) - a.u) / d);
    const pend = (k, c) => (k === 0 || k === claves.length - 1 ? 0
      : (claves[k + 1].cam[c] - claves[k - 1].cam[c]) / (claves[k + 1].u - claves[k - 1].u));
    const s2 = s * s;
    const s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1;
    const h10 = s3 - 2 * s2 + s;
    const h01 = -2 * s3 + 3 * s2;
    const h11 = s3 - s2;
    const p = {};
    CLAVES_CAM.forEach((c) => { p[c] = h00 * a.cam[c] + h10 * d * pend(i, c) + h01 * b.cam[c] + h11 * d * pend(i + 1, c); });
    return p;
  }

  /* =====================================================================
     2 · LOS DOCUMENTOS DE LAS ESTACIONES (texturas dibujadas en un canvas)
     Cada documento es una imagen; cada bloque (encabezado, fila de la tabla, parte
     del prompt…) se arma después como una pieza aparte que encaja en su lugar.
     ===================================================================== */
  function pizarra(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return { c, g: c.getContext('2d') };
  }
  function caja2d(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
  }
  function escribir(g, s, x, y, fuente, color, esp, alinear) {
    g.font = fuente;
    g.fillStyle = color;
    g.textAlign = alinear || 'left';
    g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = `${esp || 0}px`;
    g.fillText(s, x, y);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
  }
  function barra(g, x, y, w, h, color) {
    if (w <= 0) return;
    caja2d(g, x, y, w, h, h / 2);
    g.fillStyle = color;
    g.fill();
  }
  function rotulo(g, s, x, y, w, h, fondo, tinta) {
    caja2d(g, x, y, w, h, 12);
    g.fillStyle = fondo;
    g.fill();
    escribir(g, s, x + w / 2 + 1, y + h / 2 + 8, '700 22px Montserrat', tinta, 2.2, 'center');
  }

  /* Entrega 1 · la ficha (como plantillas/entrega-1.docx) */
  function dibujarFicha() {
    const W = 1024;
    const H = 1320;
    const P = 72;
    const { c, g } = pizarra(W, H);
    const bloques = [];
    const marcar = (nombre, x, y, w, h) => bloques.push({ nombre, x, y, w, h });
    const linea = css(MARCA.claro, 0.25);
    const linea2 = css(MARCA.claro, 0.14);

    escribir(g, 'ENTREGA 1 · FICHA', P, 104, '700 25px Montserrat', css(MARCA.claro), 4);
    escribir(g, 'Tres usos y dos límites', P, 182, '400 60px "Varela Round"', '#ffffff');
    escribir(g, 'en tu cargo', P, 250, '400 60px "Varela Round"', '#ffffff');
    g.fillStyle = css(MARCA.claro, 0.2);
    g.fillRect(P, 286, W - 2 * P, 2);
    marcar('cab', 40, 52, W - 80, 246);

    escribir(g, '1 · Cómo genera sus respuestas', P, 350, '600 30px Montserrat', MARCA.tx2);
    [870, 820, 540].forEach((w, k) => barra(g, P, 378 + k * 36, w, 16, linea));
    marcar('uno', 40, 312, W - 80, 196);

    escribir(g, '2 · Tipos de IA generativa', P, 556, '600 30px Montserrat', MARCA.tx2);
    let x = P;
    g.font = '600 25px Montserrat';
    ['Lenguaje', 'Imagen', 'Audio', 'Multimodal'].forEach((s) => {
      g.font = '600 25px Montserrat';
      const w = g.measureText(s).width + 46;
      caja2d(g, x, 582, w, 60, 30);
      g.fillStyle = css(MARCA.ce, 0.12);
      g.fill();
      g.strokeStyle = css(MARCA.claro, 0.55);
      g.lineWidth = 2;
      g.stroke();
      escribir(g, s, x + 23, 621, '600 25px Montserrat', MARCA.ceTx);
      x += w + 14;
    });
    marcar('dos', 40, 516, W - 80, 144);

    escribir(g, '3 · Usos y límites en tu cargo', P, 724, '600 30px Montserrat', MARCA.tx2);
    marcar('tres', 40, 684, W - 80, 56);
    const filas = [['USO 1', MARCA.ceo], ['USO 2', MARCA.ceo], ['USO 3', MARCA.ceo], ['LÍMITE 1', MARCA.fr], ['LÍMITE 2', MARCA.fr]];
    filas.forEach(([s, color], i) => {
      const y = 752 + i * 110;
      caja2d(g, P, y, W - 2 * P, 94, 16);
      g.fillStyle = 'rgba(255,255,255,0.045)';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.08)';
      g.lineWidth = 1.5;
      g.stroke();
      rotulo(g, s, P + 18, y + 21, 186, 52, css(color), '#ffffff');
      barra(g, P + 234, y + 30, [300, 270, 320, 290, 250][i], 15, linea);
      barra(g, P + 234, y + 56, [190, 220, 160, 230, 200][i], 15, linea2);
      barra(g, P + 574, y + 30, [270, 300, 240, 280, 300][i], 15, linea);
      barra(g, P + 574, y + 56, [200, 150, 210, 170, 230][i], 15, linea2);
      marcar(`f${i}`, P - 8, y - 8, W - 2 * P + 16, 110);
    });
    return { lienzo: c, W, H, bloques };
  }

  /* Entrega 2 · la plantilla de prompt (como plantillas/entrega-2.docx), versión 2 */
  const PARTES = [['ROL', 'ceo', '#ffffff'], ['CONTEXTO', 'fr', '#ffffff'], ['TAREA', 'neutro', null], ['FORMATO', 'en', '#ffffff']];
  function dibujarPlantilla() {
    const W = 1600;
    const H = 920;
    const P = 72;
    const { c, g } = pizarra(W, H);
    const bloques = [];
    const marcar = (nombre, x, y, w, h) => bloques.push({ nombre, x, y, w, h });
    const linea = css(MARCA.claro, 0.25);
    const linea2 = css(MARCA.claro, 0.14);

    escribir(g, 'ENTREGA 2 · PLANTILLA DE PROMPT', P, 102, '700 25px Montserrat', css(MARCA.claro), 4);
    escribir(g, 'Una plantilla para la tarea que más repites', P, 176, '400 54px "Varela Round"', '#ffffff');
    g.fillStyle = css(MARCA.claro, 0.2);
    g.fillRect(P, 212, W - 2 * P, 2);
    marcar('cab', 40, 52, W - 80, 172);

    escribir(g, 'TU PROMPT · VERSIÓN 2', P, 270, '700 21px Montserrat', MARCA.tx3, 3.4);
    marcar('v2', 40, 238, 620, 44);
    PARTES.forEach(([s, color, tinta], i) => {
      const y = 292 + i * 112;
      const fondo = color === 'neutro' ? MARCA.neutro : css(MARCA[color]);
      rotulo(g, s, P, y + 16, 236, 58, fondo, tinta || css(MARCA.noche));
      barra(g, P + 266, y + 26, [560, 600, 430, 520][i], 16, linea);
      barra(g, P + 266, y + 56, [380, 330, 250, 400][i], 16, linea2);
      marcar(`p${i}`, P - 8, y + 4, 880, 86);
    });

    escribir(g, 'RESPUESTA FINAL', 1010, 270, '700 21px Montserrat', MARCA.tx3, 3.4);
    caja2d(g, 1010, 292, 518, 424, 20);
    g.fillStyle = css(MARCA.ce, 0.08);
    g.fill();
    g.strokeStyle = css(MARCA.claro, 0.4);
    g.lineWidth = 2;
    g.stroke();
    [430, 460, 400, 450, 330, 420, 260].forEach((w, k) => barra(g, 1046, 330 + k * 52, w, 15, k % 3 === 2 ? linea2 : linea));
    marcar('resp', 998, 238, 544, 490);

    escribir(g, 'QUÉ FALLÓ Y QUÉ CAMBIASTE', P, 790, '700 21px Montserrat', MARCA.tx3, 3.4);
    barra(g, P, 814, 1160, 16, linea);
    barra(g, P, 848, 760, 16, linea2);
    marcar('cambio', 40, 756, W - 80, 124);
    return { lienzo: c, W, H, bloques };
  }

  /* La versión 1, detrás: solo la tarea; las otras partes son huecos por llenar */
  function dibujarVersion1() {
    const W = 1600;
    const H = 920;
    const P = 72;
    const { c, g } = pizarra(W, H);
    escribir(g, 'VERSIÓN 1', 64, 74, '700 26px Montserrat', MARCA.tx3, 4.2);
    g.setLineDash([12, 9]);
    PARTES.forEach(([s], i) => {
      const y = 292 + i * 112;
      if (s === 'TAREA') {
        rotulo(g, s, P, y + 16, 236, 58, css(MARCA.claro, 0.32), css(MARCA.noche));
        barra(g, P + 266, y + 26, 300, 16, css(MARCA.claro, 0.18));
      } else {
        caja2d(g, P, y + 16, 236, 58, 12);
        g.strokeStyle = css(MARCA.claro, 0.32);
        g.lineWidth = 2;
        g.stroke();
      }
    });
    g.setLineDash([]);
    return { lienzo: c, W, H, bloques: [] };
  }

  /* =====================================================================
     3 · LA ESCENA 3D
     ===================================================================== */
  /* Piezas: caras oscuras con luz de arriba, aristas con luz propia y el frente de luz
     que sube cuando llega el pulso. El reflejo en el piso es la misma pieza invertida. */
  const VS_PIEZA = `
    uniform float uEspejo;
    varying vec3 vW; varying vec3 vN; varying vec3 vL;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * viewMatrix * w;
      vec3 n = normalize(mat3(modelMatrix) * normal);
      if (uEspejo > 0.5) { w.y = -w.y; n.y = -n.y; }
      vW = w.xyz; vN = n; vL = position;
    }`;
  const FS_PIEZA = `
    uniform vec3 uBase; uniform vec3 uCe; uniform vec3 uClaro; uniform vec3 uCam; uniform vec3 uMedio;
    uniform vec3 uPantalla; uniform float uLuz;
    uniform float uOpac; uniform float uSubida; uniform float uBanda; uniform float uHover;
    uniform float uCorteBrillo; uniform float uBorde; uniform float uEspejo;
    varying vec3 vW; varying vec3 vN; varying vec3 vL;
    void main() {
      if (vW.y < -0.0005) discard;                        // lo que aún está bajo el piso no se ve
      vec3 n = normalize(vN);
      vec3 v = normalize(uCam - vW);
      float luz = max(dot(n, normalize(vec3(-0.45, 0.82, 0.5))), 0.0);
      float contra = max(dot(n, normalize(vec3(0.55, 0.3, -0.78))), 0.0);
      float fres = pow(1.0 - abs(dot(n, v)), 3.0);
      vec3 c = uBase * (0.32 + 0.72 * luz) + uCe * 0.07 * contra;
      c *= mix(0.5, 1.0, smoothstep(0.0, 0.9, vW.y));      // sombra de contacto junto al piso
      vec3 dP = uPantalla - vW;                            // la pantalla encendida ilumina lo que tiene cerca
      float lP = max(length(dP), 1e-3);
      c += uCe * uLuz * 0.55 * max(dot(n, dP / lP), 0.0) * exp(-lP * lP * 0.5);
      vec3 q = uMedio - abs(vL);
      float mn = min(q.x, min(q.y, q.z));
      float mx = max(q.x, max(q.y, q.z));
      float d = q.x + q.y + q.z - mn - mx;                // distancia a la arista más cercana de la cara
      float aa = max(fwidth(d), 1e-5);
      float ancho = max(uBorde, aa * 0.8);
      float arista = 1.0 - smoothstep(ancho, ancho + aa * 1.3, d);
      float caras = smoothstep(0.3, 1.0, uOpac);          // primero el contorno, después la materia
      float lineas = smoothstep(0.0, 0.3, uOpac);
      float obra = max(uCorteBrillo, (1.0 - smoothstep(0.55, 1.0, uOpac)) * lineas);
      float act = 1.0 - smoothstep(uSubida - 0.22, uSubida + 0.02, vW.y);
      float zb = (vW.y - uSubida) / 0.075;
      float banda = exp(-zb * zb) * uBanda;
      vec3 col = c * caras;
      col += mix(uCe, uClaro, 0.5) * arista * lineas * (0.1 + 0.06 * act + 0.32 * uHover + 0.7 * obra + 1.2 * banda);
      col += uCe * fres * caras * (0.04 + 0.05 * act + 0.08 * uHover);
      col += uClaro * banda * 0.14 * caras;
      col += uClaro * exp(-vW.y * 48.0) * uCorteBrillo * 0.6;    // la línea donde la pieza cruza el piso
      float a = max(caras, arista * lineas * 0.85);
      if (a < 0.01) discard;
      if (uEspejo > 0.5) { float f = 0.24 * exp(-vW.y * 1.05); col *= f; a *= f; }
      gl_FragColor = vec4(col, a);
    }`;
  const VS_PLANO = `
    uniform float uEspejo;
    varying vec2 vUv; varying vec3 vW;
    void main() {
      vUv = uv;
      vec4 w = modelMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * viewMatrix * w;
      if (uEspejo > 0.5) w.y = -w.y;
      vW = w.xyz;
    }`;
  /* Vidrio de las pantallas: esquinas redondeadas, borde de luz y el mismo frente que sube */
  const FS_VIDRIO = `
    uniform vec3 uNoche2; uniform vec3 uNoche3; uniform vec3 uCe; uniform vec3 uClaro;
    uniform vec2 uTam; uniform float uOpac; uniform float uSubida; uniform float uBanda; uniform float uHover;
    uniform float uEspejo; uniform float uFuerza;
    varying vec2 vUv; varying vec3 vW;
    float caja(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
    void main() {
      vec2 p = (vUv - 0.5) * uTam;
      float d = caja(p, uTam * 0.5, 0.05);
      float aa = max(fwidth(d), 1e-5);
      float dentro = 1.0 - smoothstep(-aa, aa * 0.5, d);
      if (dentro <= 0.001) discard;
      float ancho = max(0.0055, aa * 0.8);
      float borde = 1.0 - smoothstep(ancho, ancho + aa * 1.3, -d);
      float caras = smoothstep(0.3, 1.0, uOpac);
      float lineas = smoothstep(0.0, 0.3, uOpac);
      float obra = (1.0 - smoothstep(0.55, 1.0, uOpac)) * lineas;
      float act = 1.0 - smoothstep(uSubida - 0.22, uSubida + 0.02, vW.y);
      float zb = (vW.y - uSubida) / 0.075;
      float banda = exp(-zb * zb) * uBanda;
      vec3 c = (mix(uNoche2 * 0.95, uNoche3 * 1.2, vUv.y) + uCe * (0.025 + 0.05 * act)) * caras;
      c += uClaro * smoothstep(0.55, 1.0, vUv.y) * 0.022 * caras;
      c += uClaro * borde * lineas * uFuerza * (0.26 + 0.5 * act + 0.75 * uHover + 0.9 * obra + 1.4 * banda);
      c += uClaro * banda * 0.1 * uFuerza * caras;
      float a = dentro * max(caras * mix(0.9, 1.0, borde), borde * lineas);
      if (a < 0.01) discard;
      if (uEspejo > 0.5) { float f = 0.24 * exp(-vW.y * 1.05); c *= f; a *= f; }
      gl_FragColor = vec4(c, a);
    }`;
  const FS_CONTENIDO = `
    uniform sampler2D uMapa; uniform vec4 uRect; uniform float uOpac; uniform float uBrillo; uniform float uEspejo;
    varying vec2 vUv; varying vec3 vW;
    void main() {
      vec4 t = texture2D(uMapa, uRect.xy + vUv * uRect.zw);
      float k = uOpac;
      if (uEspejo > 0.5) k *= 0.24 * exp(-vW.y * 1.05);
      gl_FragColor = vec4(t.rgb * uBrillo * k, t.a * k);
    }`;
  /* Resplandor detrás de cada pantalla encendida (mezcla aditiva) */
  const FS_HALO = `
    uniform vec3 uColor; uniform float uOpac;
    varying vec2 vUv; varying vec3 vW;
    void main() {
      vec2 p = vUv * 2.0 - 1.0;
      float k = exp(-dot(p, p) * 3.4) * uOpac;
      gl_FragColor = vec4(uColor * k, k);
    }`;
  /* El piso: cuadrícula nítida a cualquier distancia, pozos de luz y ondas */
  const VS_PISO = `
    varying vec3 vW;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const FS_PISO = `
    uniform vec3 uCe; uniform vec3 uClaro; uniform vec3 uNoche3;
    uniform float uMalla; uniform vec2 uCentro;
    uniform vec4 uPozo[4]; uniform vec3 uPozoCol[4];
    uniform vec4 uOnda[3];
    varying vec3 vW;
    float malla(vec2 p, float paso, float px) {
      vec2 c = p / paso;
      vec2 d = max(fwidth(c), vec2(1e-4));
      vec2 g = abs(fract(c - 0.5) - 0.5) / d;
      float linea = 1.0 - min(min(g.x, g.y) / px, 1.0);
      return linea * (1.0 - smoothstep(0.1, 0.42, max(d.x, d.y)));   // celdas muy chicas en pantalla: se apagan
    }
    void main() {
      vec2 p = vW.xz;
      float r = length(p - uCentro);
      float alcance = 1.0 - smoothstep(4.5, 17.0, r);
      float suelo = exp(-r * r / 60.0);
      float luz = 0.0; vec3 cLuz = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        vec2 d = p - uPozo[i].xy;
        float k = exp(-dot(d, d) / max(uPozo[i].z * uPozo[i].z, 1e-4)) * uPozo[i].w;
        luz += k; cLuz += uPozoCol[i] * k;
      }
      float g = max(malla(p, 0.5, 1.0) * 0.5, malla(p, 2.0, 1.35)) * (0.12 + 0.6 * luz) * alcance * uMalla;
      float onda = 0.0;
      for (int i = 0; i < 3; i++) {
        float dr = length(p - uOnda[i].xy) - uOnda[i].z;
        onda += (exp(-dr * dr / 0.0035) + 0.3 * exp(-dr * dr / 0.09)) * uOnda[i].w;
      }
      float bruma = smoothstep(7.0, 15.0, r) * (1.0 - smoothstep(15.0, 24.0, r)) * 0.05;   // el horizonte, apenas
      vec3 col = uNoche3 * suelo * 0.5 + uCe * (g + bruma) + cLuz * 0.2 + uClaro * onda * 0.55;
      float a = min(1.0, suelo * 0.45 + g + bruma + luz * 0.2 + onda * 0.55);
      gl_FragColor = vec4(col, a);
    }`;
  /* Trazos con grosor real y puntos de luz, como en la portadilla 01 */
  const VS_TRAZOS = `
    uniform vec2 uRes; uniform float uPR;
    attribute vec3 aFin; attribute float aLado; attribute float aExt; attribute float aAlfa; attribute vec3 aColor; attribute float aAncho;
    varying float vAlfa; varying vec3 vColor; varying float vDist; varying float vMedio;
    void main() {
      vec4 cA = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      vec4 cB = projectionMatrix * modelViewMatrix * vec4(aFin, 1.0);
      vec2 d = cB.xy / cB.w * uRes - cA.xy / cA.w * uRes;
      float l = length(d);
      d = l > 0.0001 ? d / l : vec2(1.0, 0.0);
      float medio = max(aAncho * uPR * 0.5, 0.5);
      float borde = medio + 1.0;
      vec4 c = aExt < 0.5 ? cA : cB;
      c.xy += vec2(-d.y, d.x) * aLado * borde / (uRes * 0.5) * c.w;
      gl_Position = c;
      vAlfa = aAlfa; vColor = aColor; vDist = aLado * borde; vMedio = medio;
    }`;
  const FS_TRAZOS = `
    varying float vAlfa; varying vec3 vColor; varying float vDist; varying float vMedio;
    void main() {
      float a = clamp(vMedio + 0.5 - abs(vDist), 0.0, 1.0) * min(1.0, vMedio * 2.0) * vAlfa;
      if (a <= 0.001) discard;
      gl_FragColor = vec4(vColor * a, a);
    }`;
  const VS_PUNTOS = `
    uniform float uPR; uniform float uRef; uniform float uMaxPx;
    attribute float aTam; attribute float aAlfa; attribute vec3 aColor; attribute float aNucleo;
    varying float vAlfa; varying vec3 vColor; varying float vNucleo;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      float z = max(-mv.z, 0.5);
      vAlfa = aAlfa; vColor = aColor; vNucleo = aNucleo;
      gl_PointSize = aAlfa > 0.003 ? min(uMaxPx, aTam * uPR * (uRef / z)) : 0.0;
    }`;
  const FS_PUNTOS = `
    varying float vAlfa; varying vec3 vColor; varying float vNucleo;
    void main() {
      vec2 c = gl_PointCoord * 2.0 - 1.0;
      float d2 = dot(c, c);
      if (d2 > 1.0) discard;
      float halo = max(exp(-d2 * 5.0) - 0.0067, 0.0);
      float nucleo = exp(-d2 * 46.0) * vNucleo;
      float a = min(1.0, (halo * 0.5 + nucleo) * vAlfa);
      vec3 color = mix(vColor, vec3(1.0), clamp(nucleo * 0.6, 0.0, 1.0));
      gl_FragColor = vec4(color * a, a);
    }`;

  function armarObra(THREE, canvas, docs) {
    const u3 = (c) => new THREE.Vector3(c[0] / 255, c[1] / 255, c[2] / 255);
    /* se pide el contexto antes: sin WebGL 2 la apertura pasa al respaldo sin que Three.js llene la consola de errores */
    const gl0 = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: 'default' });
    if (!gl0) throw new Error('el navegador no ofrece WebGL 2');
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl0, alpha: true, antialias: true, premultipliedAlpha: true });
    renderer.setClearColor(0x000000, 0);
    const gl = renderer.getContext();
    const rango = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
    const maxPx = rango && rango[1] ? rango[1] : 64;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(27, ANCHO / ALTO, 0.1, 120);
    const real = new THREE.Group();
    const reflejo = new THREE.Group();   // el reflejo en el piso brillante: todo invertido bajo y = 0
    reflejo.scale.set(1, -1, 1);
    escena.add(reflejo, real);
    const raiz = [real, reflejo];

    const geos = [];
    const mats = [];
    const texs = [];
    const comun = { uPR: { value: 1 }, uRes: { value: new THREE.Vector2(ANCHO, ALTO) }, uMaxPx: { value: maxPx }, uRef: { value: 12 } };
    const colU = { uCe: { value: u3(MARCA.ce) }, uClaro: { value: u3(MARCA.claro) }, uNoche2: { value: u3(MARCA.noche2) }, uNoche3: { value: u3(MARCA.noche3) } };
    const uCam = { value: camara.position };

    /* el mismo material dos veces: la pieza y su reflejo comparten los valores, salvo uEspejo */
    function parDeMateriales(vs, fs, uniforms, opciones) {
      const base = Object.assign({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: true, depthTest: true, premultipliedAlpha: true }, opciones || {});
      const a = new THREE.ShaderMaterial(Object.assign({}, base, { uniforms: Object.assign({}, uniforms, { uEspejo: { value: 0 } }) }));
      const b = new THREE.ShaderMaterial(Object.assign({}, base, { uniforms: Object.assign({}, uniforms, { uEspejo: { value: 1 } }), side: THREE.DoubleSide }));
      mats.push(a, b);
      return [a, b];
    }
    function parDeGrupos(padre) {
      const a = new THREE.Group();
      const b = new THREE.Group();
      padre[0].add(a);
      padre[1].add(b);
      return [a, b];
    }
    function parDeMallas(padre, geo, materiales, orden) {
      const a = new THREE.Mesh(geo, materiales[0]);
      const b = new THREE.Mesh(geo, materiales[1]);
      a.renderOrder = orden;
      b.renderOrder = orden * 0.1;   // los reflejos, antes que el piso
      padre[0].add(a);
      padre[1].add(b);
      return [a, b];
    }

    /* ---------- El piso ---------- */
    const pozos = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 1, 0));
    const pozosCol = [u3(MARCA.fr), u3(MARCA.ce), u3(MARCA.ce), u3(MARCA.claro)];
    const ondas = Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 0, 0));
    const geoPiso = new THREE.PlaneGeometry(70, 70);
    geoPiso.rotateX(-Math.PI / 2);
    geos.push(geoPiso);
    const matPiso = new THREE.ShaderMaterial({
      uniforms: Object.assign({}, colU, {
        uMalla: { value: 1 }, uCentro: { value: new THREE.Vector2(0.4, -0.2) },
        uPozo: { value: pozos }, uPozoCol: { value: pozosCol }, uOnda: { value: ondas },
      }),
      vertexShader: VS_PISO, fragmentShader: FS_PISO, transparent: true, depthWrite: false, depthTest: true, premultipliedAlpha: true,
    });
    mats.push(matPiso);
    const piso = new THREE.Mesh(geoPiso, matPiso);
    piso.position.set(0.4, 0, -6);
    piso.renderOrder = 1;
    escena.add(piso);

    /* ---------- Las estaciones ---------- */
    const piezas = [];       // todo lo que se mueve para armarse
    const contenidos = [];   // bloques de los documentos (para encenderlos con el frente de luz)
    const halos = [];
    const BASE = [17, 34, 66];
    const BASE_OSCURA = [12, 25, 50];

    function pieza(padre, tam, pos, color, E, anim) {
      const geo = new THREE.BoxGeometry(tam[0], tam[1], tam[2]);
      geos.push(geo);
      const u = Object.assign({}, colU, E.u, {
        uBase: { value: u3(color) }, uMedio: { value: new THREE.Vector3(tam[0] / 2, tam[1] / 2, tam[2] / 2) },
        uOpac: { value: 0 }, uCorteBrillo: { value: 0 }, uBorde: { value: 0.0045 }, uCam,
      });
      const par = parDeMallas(padre, geo, parDeMateriales(VS_PIEZA, FS_PIEZA, u), 3);
      return registrar(par, pos, anim, [u.uOpac], u.uCorteBrillo, tam[1]);
    }
    function registrar(par, pos, anim, opac, corte, alto) {
      const de = Object.assign({ dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0, s: 1 }, anim.de || {});
      if (anim.modo === 'emerge') de.dy = -(pos[1] + alto / 2 + 0.02);   // parte justo bajo el piso
      const p = {
        par, x: pos[0], y: pos[1], z: pos[2], rx: pos[3] || 0, ry: pos[4] || 0, rz: pos[5] || 0,
        modo: anim.modo, t0: anim.t0, dur: anim.dur, de, opac, corte,
      };
      piezas.push(p);
      return p;
    }

    function pantalla(E, padre, doc, ancho, fuerza, anim, conHalo) {
      const alto = ancho * (doc.H / doc.W);
      const grupo = parDeGrupos(padre);
      const opac = [];
      /* marco: una placa apenas más grande que el vidrio */
      const tamMarco = [ancho + 0.06, alto + 0.06, 0.035];
      const geoM = new THREE.BoxGeometry(tamMarco[0], tamMarco[1], tamMarco[2]);
      geos.push(geoM);
      const uM = Object.assign({}, colU, E.u, {
        uBase: { value: u3(BASE_OSCURA) }, uMedio: { value: new THREE.Vector3(tamMarco[0] / 2, tamMarco[1] / 2, tamMarco[2] / 2) },
        uOpac: { value: 0 }, uCorteBrillo: { value: 0 }, uBorde: { value: 0.0045 }, uCam,
      });
      const marco = parDeMallas(grupo, geoM, parDeMateriales(VS_PIEZA, FS_PIEZA, uM), 3);
      marco.forEach((m) => m.position.set(0, 0, -0.024));
      opac.push(uM.uOpac);
      /* vidrio */
      const geoV = new THREE.PlaneGeometry(ancho, alto);
      geos.push(geoV);
      const uV = Object.assign({}, colU, E.u, { uTam: { value: new THREE.Vector2(ancho, alto) }, uOpac: { value: 0 }, uFuerza: { value: fuerza } });
      parDeMallas(grupo, geoV, parDeMateriales(VS_PLANO, FS_VIDRIO, uV), 4);
      opac.push(uV.uOpac);
      /* resplandor detrás (solo arriba del piso) */
      if (conHalo) {
        const geoH = new THREE.PlaneGeometry(ancho * 1.9, alto * 1.9);
        geos.push(geoH);
        const uH = { uColor: { value: u3(MARCA.ce) }, uOpac: { value: 0 } };
        const matH = new THREE.ShaderMaterial({ uniforms: uH, vertexShader: VS_PLANO.replace('uniform float uEspejo;', 'const float uEspejo = 0.0;'),
          fragmentShader: FS_HALO, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, premultipliedAlpha: true });
        mats.push(matH);
        const h = new THREE.Mesh(geoH, matH);
        h.position.set(0, 0, -0.08);
        h.renderOrder = 2;
        grupo[0].add(h);
        halos.push({ E, u: uH });
      }
      /* textura del documento */
      const tex = new THREE.CanvasTexture(doc.lienzo);
      tex.anisotropy = aniso;
      tex.premultiplyAlpha = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      texs.push(tex);
      const p = registrar(grupo, [E.x + (anim.x || 0), anim.y, E.z + E.panel.z + (anim.z || 0), -0.07], anim, opac, null, alto);
      return { grupo, tex, ancho, alto, p };
    }

    /* un bloque del documento, que llega flotando y encaja en su lugar */
    function bloque(E, pan, doc, b, anim) {
      const k = pan.ancho / doc.W;
      const w = b.w * k;
      const h = b.h * k;
      const geo = new THREE.PlaneGeometry(w, h);
      geos.push(geo);
      const u = {
        uMapa: { value: pan.tex },
        uRect: { value: new THREE.Vector4(b.x / doc.W, 1 - (b.y + b.h) / doc.H, b.w / doc.W, b.h / doc.H) },
        uOpac: { value: 0 }, uBrillo: { value: 1 },
      };
      const par = parDeMallas(pan.grupo, geo, parDeMateriales(VS_PLANO, FS_CONTENIDO, u, { depthWrite: false }), 5);
      const x = (b.x + b.w / 2) * k - pan.ancho / 2;
      const y = pan.alto / 2 - (b.y + b.h / 2) * k;
      const p = registrar(par, [x, y, 0.006], anim, [u.uOpac], null, h);
      contenidos.push({ E, u, yMundo: pan.p.y + y });
      return p;
    }

    const docs2 = [docs.ficha, docs.plantilla];
    ESTACIONES.forEach((E, i) => {
      E.u = {
        uSubida: { value: -1 }, uBanda: { value: 0 }, uHover: { value: 0 }, uLuz: { value: 0 },
        uPantalla: { value: new THREE.Vector3(E.x, E.panel.y - 0.25, E.z + E.panel.z) },
      };
      const b = U.obra[i];
      const [bx, bz] = E.base;
      /* la base en el piso y el mueble */
      pieza(raiz, [bx, 0.06, bz], [E.x, 0.03, E.z], BASE, E, { modo: 'vuela', t0: b, dur: 0.55 });
      E.led = [];
      const y0 = 0.062;
      const [x0, x1, z0, z1] = [E.x - bx / 2 - 0.004, E.x + bx / 2 + 0.004, E.z - bz / 2 - 0.004, E.z + bz / 2 + 0.004];
      E.led.push([x0, y0, z1, x1, y0, z1], [x1, y0, z1, x1, y0, z0], [x1, y0, z0, x0, y0, z0], [x0, y0, z0, x0, y0, z1]);
      E.piezas.forEach((pz) => {
        const pos = [E.x + pz.pos[0], pz.pos[1], E.z + pz.pos[2]];
        pieza(raiz, pz.tam, pos, pz.oscura ? BASE_OSCURA : BASE, E,
          { modo: pz.modo, t0: b + pz.t, dur: pz.modo === 'emerge' ? 0.62 : 0.66, de: pz.de });
        if (pz.modo === 'vuela') {   // la luz lineal bajo el canto de la cubierta
          const yc = pos[1] - pz.tam[1] / 2 - 0.003;
          const zc = pos[2] + pz.tam[2] / 2 + 0.005;
          E.led.push([pos[0] - pz.tam[0] / 2 + 0.03, yc, zc, pos[0] + pz.tam[0] / 2 - 0.03, yc, zc]);
        }
      });
      /* la pantalla con su documento */
      const doc = docs2[i];
      if (i === 1) {
        const v1 = pantalla(E, raiz, docs.version1, E.panel.ancho - 0.16, 0.45,
          { modo: 'vuela', t0: b + 1.1, dur: 0.85, x: -0.24, y: E.panel.y + 0.15, z: -0.3, de: { dz: -0.6, dy: 0.25, s: 0.95 } }, false);
        bloque(E, v1, docs.version1, { x: 0, y: 0, w: docs.version1.W, h: docs.version1.H }, { modo: 'encaja', t0: b + 1.45, dur: 0.6, de: { dz: 0.05 } });
      }
      const pan = pantalla(E, raiz, doc, E.panel.ancho, 1,
        { modo: 'vuela', t0: b + 0.85, dur: 0.85, y: E.panel.y, de: { dy: -0.55, dz: -0.25, rx: 0.65, s: 0.9 } }, true);
      E.pantalla = pan;
      const t0 = b + 1.45;
      doc.bloques.forEach((bl, k) => {
        let de;
        if (bl.nombre === 'cab') de = { dz: 0.3, dy: 0.06, s: 1.04 };
        else if (bl.nombre === 'resp') de = { dz: 0.35, dx: 0.5, s: 1.04 };
        else if (bl.nombre === 'cambio') de = { dz: 0.3, dy: -0.22, s: 1.03 };
        else if (/^p\d$/.test(bl.nombre)) de = { dz: 0.55, dx: -0.7 + Number(bl.nombre[1]) * 0.18, dy: 0.12, s: 1.12, rz: 0.05 };
        else de = { dz: 0.3, dx: -0.32, s: 1.03 };
        bloque(E, pan, doc, bl, { modo: 'encaja', t0: t0 + k * (i === 0 ? 0.08 : 0.09), dur: /^p\d$/.test(bl.nombre) ? 0.62 : 0.55, de });
      });
      E.alto = pan.p.y + pan.alto / 2 + 0.1;
      E.caja = new THREE.Box3(new THREE.Vector3(E.x - bx / 2, 0, E.z - bz / 2), new THREE.Vector3(E.x + bx / 2, E.alto, E.z + bz / 2));
      E.led.forEach((l) => { l.y = Math.min(l[1], l[4]); });
    });

    /* ---------- Trazos: planos, caminos y estelas en el piso; luces lineales de las estaciones ---------- */
    function crearTrazos(MAX_T, orden) {
      const nv = MAX_T * 4;
      const geo = new THREE.BufferGeometry();
      const ini = new Float32Array(nv * 3);
      const fin = new Float32Array(nv * 3);
      const ladoA = new Float32Array(nv);
      const ext = new Float32Array(nv);
      const alfa = new Float32Array(nv);
      const color = new Float32Array(nv * 3);
      const ancho = new Float32Array(nv);
      const idx = new Uint16Array(MAX_T * 6);
      for (let s = 0; s < MAX_T; s += 1) {
        const v = s * 4;
        ladoA[v] = -1; ladoA[v + 1] = 1; ladoA[v + 2] = -1; ladoA[v + 3] = 1;
        ext[v + 2] = 1; ext[v + 3] = 1;
        idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], s * 6);
      }
      const din = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.setAttribute('position', din(ini, 3));
      geo.setAttribute('aFin', din(fin, 3));
      geo.setAttribute('aLado', new THREE.BufferAttribute(ladoA, 1));
      geo.setAttribute('aExt', new THREE.BufferAttribute(ext, 1));
      geo.setAttribute('aAlfa', din(alfa, 1));
      geo.setAttribute('aColor', din(color, 3));
      geo.setAttribute('aAncho', din(ancho, 1));
      geo.setDrawRange(0, 0);
      geos.push(geo);
      const mat = new THREE.ShaderMaterial({ uniforms: comun, vertexShader: VS_TRAZOS, fragmentShader: FS_TRAZOS, transparent: true,
        depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, premultipliedAlpha: true, side: THREE.DoubleSide });
      mats.push(mat);
      const malla = new THREE.Mesh(geo, mat);
      malla.frustumCulled = false;
      malla.renderOrder = orden;
      escena.add(malla);
      let n = 0;
      return {
        empezar() { n = 0; },
        poner(ax, ay, az, bx, by, bz, alfaA, alfaB, c, w) {
          if (n >= MAX_T || (alfaA < 0.002 && alfaB < 0.002)) return;
          const v = n * 4;
          for (let k = 0; k < 4; k += 1) {
            const j = (v + k) * 3;
            ini[j] = ax; ini[j + 1] = ay; ini[j + 2] = az;
            fin[j] = bx; fin[j + 1] = by; fin[j + 2] = bz;
            color[j] = c[0]; color[j + 1] = c[1]; color[j + 2] = c[2];
            alfa[v + k] = k < 2 ? alfaA : alfaB;
            ancho[v + k] = w;
          }
          n += 1;
        },
        listo() {
          geo.setDrawRange(0, n * 6);
          ['position', 'aFin', 'aAlfa', 'aColor', 'aAncho'].forEach((k) => { geo.attributes[k].needsUpdate = true; });
        },
      };
    }
    const tr = crearTrazos(96, 2);
    const luces = crearTrazos(40, 5.5);

    /* ---------- Puntos de luz: la idea, las cabezas de los pulsos y sus destellos ---------- */
    const MAX_P = 12;
    const pt = (() => {
      const pos = new Float32Array(MAX_P * 3);
      const tam = new Float32Array(MAX_P);
      const alfa = new Float32Array(MAX_P);
      const color = new Float32Array(MAX_P * 3);
      const nuc = new Float32Array(MAX_P);
      const geo = new THREE.BufferGeometry();
      const din = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', din(pos, 3));
      geo.setAttribute('aTam', din(tam, 1));
      geo.setAttribute('aAlfa', din(alfa, 1));
      geo.setAttribute('aColor', din(color, 3));
      geo.setAttribute('aNucleo', din(nuc, 1));
      geos.push(geo);
      const mat = new THREE.ShaderMaterial({ uniforms: comun, vertexShader: VS_PUNTOS, fragmentShader: FS_PUNTOS, transparent: true,
        depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, premultipliedAlpha: true });
      mats.push(mat);
      const puntos = new THREE.Points(geo, mat);
      puntos.frustumCulled = false;
      puntos.renderOrder = 6;
      escena.add(puntos);
      let n = 0;
      return {
        empezar() { n = 0; },
        poner(x, y, z, t, a, c, nucleo) {
          if (n >= MAX_P || a < 0.003) return;
          pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z;
          tam[n] = t; alfa[n] = a; nuc[n] = nucleo;
          color[n * 3] = c[0]; color[n * 3 + 1] = c[1]; color[n * 3 + 2] = c[2];
          n += 1;
        },
        listo() {
          for (let k = n; k < MAX_P; k += 1) alfa[k] = 0;
          ['position', 'aTam', 'aAlfa', 'aColor', 'aNucleo'].forEach((k) => { geo.attributes[k].needsUpdate = true; });
        },
      };
    })();

    const C = {
      ce: MARCA.ce.map((x) => x / 255), claro: MARCA.claro.map((x) => x / 255),
      fr: MARCA.fr.map((x) => x / 255), frClaro: MARCA.frClaro.map((x) => x / 255), fu: MARCA.fu.map((x) => x / 255),
    };

    /* un punto del camino a cierta distancia de la idea */
    function enCamino(E, s) {
      let resto = Math.max(0, s);
      for (let k = 1; k < E.camino.length; k += 1) {
        const [ax, az] = E.camino[k - 1];
        const [bx, bz] = E.camino[k];
        const l = Math.hypot(bx - ax, bz - az);
        if (resto <= l || k === E.camino.length - 1) {
          const f = l > 0 ? Math.min(1, resto / l) : 0;
          return [mezcla(ax, bx, f), mezcla(az, bz, f)];
        }
        resto -= l;
      }
      return E.camino[E.camino.length - 1];
    }
    const Y_LINEA = 0.004;
    function trazarCamino(E, desde, hasta, alfaA, alfaB, c, w, partes) {
      const n = partes || 1;
      for (let k = 0; k < n; k += 1) {
        const s0 = mezcla(desde, hasta, k / n);
        const s1 = mezcla(desde, hasta, (k + 1) / n);
        if (s1 - s0 < 1e-4) continue;
        /* parte el tramo en las esquinas para que la línea doble con el camino */
        const cortes = [s0];
        let acum = 0;
        for (let q = 1; q < E.camino.length - 1; q += 1) {
          acum += Math.hypot(E.camino[q][0] - E.camino[q - 1][0], E.camino[q][1] - E.camino[q - 1][1]);
          if (acum > s0 && acum < s1) cortes.push(acum);
        }
        cortes.push(s1);
        for (let q = 1; q < cortes.length; q += 1) {
          const a = enCamino(E, cortes[q - 1]);
          const b = enCamino(E, cortes[q]);
          const fa = mezcla(alfaA, alfaB, (k + (cortes[q - 1] - s0) / (s1 - s0)) / n);
          const fb = mezcla(alfaA, alfaB, (k + (cortes[q] - s0) / (s1 - s0)) / n);
          tr.poner(a[0], Y_LINEA, a[1], b[0], Y_LINEA, b[1], fa, fb, c, w);
        }
      }
    }
    function trazarPlanta(E, k, alfa) {
      const [x0, z0, x1, z1] = E.planta;
      const sobra = 0.22;
      const lados = [
        [[x0 - sobra, z1], [x1 + sobra, z1]], [[x1, z1 + sobra], [x1, z0 - sobra]],
        [[x1 + sobra, z0], [x0 - sobra, z0]], [[x0, z0 - sobra], [x0, z1 + sobra]],
      ];
      lados.forEach(([a, b], j) => {
        const f = lento(tramo(k, j * 0.1, j * 0.1 + 0.62));
        if (f <= 0) return;
        tr.poner(a[0], Y_LINEA, a[1], mezcla(a[0], b[0], f), Y_LINEA, mezcla(a[1], b[1], f), alfa, alfa, C.claro, 1.2);
      });
    }

    /* ---------- Estado que fija la experiencia en cada cuadro ---------- */
    const est = { u: null, t: 0, cam: Object.assign({}, CAM.espera), cursor: null, cursorNivel: 0, hover: [0, 0] };
    let prActual = 0;
    let msCuadro = 0;

    function ponerCamara(p) {
      const cp = Math.cos(p.pitch);
      camara.position.set(p.tx + p.dist * Math.sin(p.yaw) * cp, p.ty + p.dist * Math.sin(p.pitch), p.tz + p.dist * Math.cos(p.yaw) * cp);
      camara.lookAt(p.tx, p.ty, p.tz);
      camara.fov = p.fov;
      camara.setViewOffset(ANCHO, ALTO, -p.sx * ANCHO, -p.sy * ALTO, ANCHO, ALTO);
      camara.updateMatrixWorld();
    }

    function actualizar() {
      const u = est.u;
      const hay = typeof u === 'number';
      ponerCamara(est.cam);

      /* piezas que emergen del piso o llegan flotando y encajan */
      for (const p of piezas) {
        const k = hay ? tramo(u, p.t0, p.t0 + p.dur) : 0;
        const e = p.modo === 'emerge' ? curva(k) : asienta(k);
        const r = 1 - e;
        const d = p.de;
        for (const o of p.par) {
          o.position.set(p.x + d.dx * r, p.y + d.dy * r, p.z + d.dz * r);
          o.rotation.set(p.rx + d.rx * r, p.ry + d.ry * r, p.rz + d.rz * r);
          o.scale.setScalar(mezcla(d.s, 1, e));
        }
        const op = p.modo === 'emerge' ? (k > 0 ? 1 : 0) : suave(k / 0.55);
        for (const o of p.opac) o.value = op;
        if (p.corte) p.corte.value = k > 0 && k < 1 ? 1 - suave(tramo(k, 0.7, 1)) : 0;
      }

      /* estaciones: el frente de luz sube cuando llega el pulso */
      const act = [0, 0];
      ESTACIONES.forEach((E, i) => {
        const ll = llegada(i);
        const k = hay ? tramo(u, ll, ll + U.subida) : 0;
        act[i] = hay ? suave(tramo(u, ll, ll + U.subida + 0.2)) : 0;
        E.u.uSubida.value = hay && u >= ll ? mezcla(-0.1, E.alto + 0.35, curva(k)) : -1;
        E.u.uBanda.value = hay && u >= ll ? 1 - suave(tramo(u, ll + U.subida * 0.85, ll + U.subida + 0.4)) : 0;
        E.u.uHover.value = est.hover[i];
        E.u.uLuz.value = act[i] * (1 + 0.25 * est.hover[i]);
      });
      contenidos.forEach((c) => {
        const s = c.E.u.uSubida.value;
        const a = 1 - suave((c.yMundo - (s - 0.2)) / 0.22);
        c.u.uBrillo.value = mezcla(0.62, 1.0, a) + 0.08 * est.hover[ESTACIONES.indexOf(c.E)];
      });
      halos.forEach((h) => {
        const i = ESTACIONES.indexOf(h.E);
        h.u.uOpac.value = 0.3 * act[i] + 0.2 * est.hover[i];
      });

      /* piso: la idea, las estaciones encendidas y el cursor */
      const respira = 0.5 + 0.5 * Math.sin(est.t * 1.7);
      const flash = hay ? 1 - suave(tramo(u, 0.0, 1.1)) : 0;
      pozos[0].set(IDEA.x, IDEA.z, 0.8, (hay ? 0.32 : 0.16 + 0.06 * respira) + 0.5 * flash);
      ESTACIONES.forEach((E, i) => {
        pozos[i + 1].set(E.x, E.z + 0.2, E.base[0] * 0.7, 0.8 * act[i] + 0.35 * est.hover[i]);
      });
      const cur = est.cursor;
      pozos[3].set(cur ? cur.x : 0, cur ? cur.z : 0, 1.7, cur ? 0.6 * est.cursorNivel : 0);
      ondas[0].set(IDEA.x, IDEA.z, 0.15 + 3.4 * frena(tramo(u, 0, 1.4)), hay ? 0.85 * (1 - suave(tramo(u, 0.1, 1.4))) : 0);
      ESTACIONES.forEach((E, i) => {
        const ll = llegada(i);
        const [fx, fz] = E.camino[E.camino.length - 1];
        ondas[i + 1].set(fx, fz, 0.1 + 2.6 * frena(tramo(u, ll, ll + 1.2)), hay && u >= ll ? 0.9 * (1 - suave(tramo(u, ll + 0.1, ll + 1.2))) : 0);
      });

      /* trazos: caminos y plantas que dibuja la idea; luego, las estelas de los pulsos */
      tr.empezar();
      pt.empezar();
      ESTACIONES.forEach((E, i) => {
        if (!hay) return;
        const t0 = U.planos[i];
        const kc = lento(tramo(u, t0, t0 + 0.62));
        const reposo = 0.2 + 0.14 * act[i];
        const vivo = 1 - suave(tramo(u, t0 + 0.9, t0 + 1.6));
        const alfaC = reposo + 0.32 * vivo;
        if (kc > 0) {
          trazarCamino(E, 0, E.largo * kc, alfaC, alfaC, C.claro, 1.3);
          if (kc < 1) {   // la punta que avanza
            const [hx, hz] = enCamino(E, E.largo * kc);
            pt.poner(hx, 0.02, hz, 16, 0.9, C.claro, 0.9);
          }
        }
        trazarPlanta(E, tramo(u, t0 + 0.42, t0 + 1.12), 0.14 + 0.36 * vivo + 0.1 * act[i]);
        /* el pulso */
        const p0 = U.pulso[i];
        const ll = llegada(i);
        if (u >= p0 && u <= ll + 0.35) {
          const s = E.largo * suave(tramo(u, p0, ll));
          const fade = 1 - suave(tramo(u, ll, ll + 0.35));
          trazarCamino(E, Math.max(0, s - 1.5), s, 0, 0.95 * fade, C.claro, 2.6, 8);
          const [hx, hz] = enCamino(E, s);
          pt.poner(hx, 0.03, hz, 26, 1.15 * fade, C.claro, 1);
          pt.poner(hx, 0.03, hz, 90, 0.32 * fade, C.ce, 0);
        }
        if (u >= ll && u < ll + 0.9) {   // destello al llegar
          const [fx, fz] = E.camino[E.camino.length - 1];
          const f = 1 - suave(tramo(u, ll, ll + 0.9));
          pt.poner(fx, 0.05, fz, 150 * (0.5 + 0.5 * frena(tramo(u, ll, ll + 0.5))), 0.35 * f, C.claro, 0.4);
        }
      });
      /* la idea: un punto frambuesa en el piso, el único acento cálido de la escena */
      {
        const base = hay ? 1 : 0.5 + 0.2 * respira;
        let salida = 0;
        U.pulso.forEach((p0) => { if (hay && u >= p0) salida = Math.max(salida, 1 - suave(tramo(u, p0, p0 + 0.6))); });
        pt.poner(IDEA.x, 0.02, IDEA.z, 15 + 4 * salida, base * (0.95 + 0.4 * salida), C.frClaro, 1);
        pt.poner(IDEA.x, 0.02, IDEA.z, 70 + 120 * frena(tramo(u, 0, 0.9)) * (hay ? 1 : 0), (hay ? 0.24 + 0.45 * flash : 0.18 + 0.08 * respira) + 0.25 * salida, C.fu, 0);
      }
      /* luces lineales del zócalo y bajo la cubierta: se encienden cuando el frente de luz pasa por su altura */
      luces.empezar();
      ESTACIONES.forEach((E, i) => {
        const sub = E.u.uSubida.value;
        E.led.forEach((l) => {
          const on = sat((sub - l.y) / 0.18) * (0.85 + 0.15 * est.hover[i]);
          if (on <= 0.002) return;
          luces.poner(l[0], l[1], l[2], l[3], l[4], l[5], 0.1 * on, 0.1 * on, C.ce, 9);
          luces.poner(l[0], l[1], l[2], l[3], l[4], l[5], 0.85 * on, 0.85 * on, C.claro, 1.5);
        });
      });
      tr.listo();
      pt.listo();
      luces.listo();
    }

    function medir() {
      const caja = (canvas.closest('.escenario') || canvas).getBoundingClientRect();
      const k = caja.width > 0 ? caja.width / ANCHO : 1;
      const pr = Math.min(2.5, Math.max(0.5, Math.min(2, window.devicePixelRatio || 1) * k));
      if (Math.abs(pr - prActual) > 0.01) {
        prActual = pr;
        renderer.setPixelRatio(pr);
        renderer.setSize(ANCHO, ALTO, false);
      }
      renderer.getDrawingBufferSize(comun.uRes.value);
      comun.uPR.value = pr;
    }

    function dibujar() {
      const t0 = performance.now();
      actualizar();
      renderer.render(escena, camara);
      msCuadro = msCuadro * 0.9 + (performance.now() - t0) * 0.1;
    }

    /* cámara para mirar de cerca la pantalla de una estación (n = 1 o 2) */
    function camFoco(n) {
      const E = ESTACIONES[n - 1];
      const pan = E.pantalla;
      const visible = n === 1 ? pan.alto / 0.7 : pan.ancho / 0.56 / (ANCHO / ALTO);
      const dist = visible / (2 * Math.tan((27 * Math.PI) / 360));
      return { tx: E.x, ty: pan.p.y - 0.02, tz: E.z + E.panel.z, dist, yaw: n === 1 ? 0.1 : -0.08, pitch: 0.06, fov: 27, sx: n === 1 ? 0.17 : 0.19, sy: 0 };
    }

    const rayo = new THREE.Raycaster();
    const _v = new THREE.Vector3();
    const _p = new THREE.Vector3();
    const planoPiso = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    medir();
    texs.forEach((t) => renderer.initTexture(t));
    ponerCamara(est.cam);
    renderer.compile(escena, camara);

    const obra = {
      fijar(e) { Object.assign(est, e); return obra; },
      dibujar,
      /* dibuja una vez los estados que vienen (líneas, pulsos, luces, final) en la misma tarea en que se
         monta: no se ve, y el navegador deja listo en la GPU lo que si no prepararía en medio de la apertura */
      calentar() {
        const guardado = Object.assign({}, est);
        [[99, CAM.final], [4.9, RECORRIDO[3].cam], [1.0, CAM.espera]].forEach(([u, c]) => { est.u = u; est.cam = c; dibujar(); });
        Object.assign(est, guardado);
      },
      medir,
      ms: () => msCuadro,
      camFoco,
      /* px del escenario → estación bajo el cursor (1, 2) o 0 */
      tocar(px, py) {
        ponerCamara(est.cam);
        rayo.setFromCamera({ x: (px / ANCHO) * 2 - 1, y: 1 - (py / ALTO) * 2 }, camara);
        let mejor = 0;
        let dist = Infinity;
        ESTACIONES.forEach((E, i) => {
          const hit = rayo.ray.intersectBox(E.caja, _v);
          if (hit) {
            const d = hit.distanceTo(camara.position);
            if (d < dist) { dist = d; mejor = i + 1; }
          }
        });
        return mejor;
      },
      /* px del escenario → punto del piso, o null */
      piso(px, py) {
        ponerCamara(est.cam);
        rayo.setFromCamera({ x: (px / ANCHO) * 2 - 1, y: 1 - (py / ALTO) * 2 }, camara);
        const p = rayo.ray.intersectPlane(planoPiso, _p);
        return p && Math.abs(p.x) < 30 && Math.abs(p.z) < 30 ? { x: p.x, z: p.z } : null;
      },
      /* punto del mundo → px del escenario */
      proyectar(x, y, z) {
        ponerCamara(est.cam);
        _v.set(x, y, z).project(camara);
        return { x: ((_v.x + 1) / 2) * ANCHO, y: ((1 - _v.y) / 2) * ALTO };
      },
      /* para ajustar la composición: rectángulos en pantalla de cada estación (base y pantalla) con una cámara dada */
      cajas(c) {
        const guardada = est.cam;
        est.cam = c;
        const r = ESTACIONES.map((E) => {
          const pan = E.pantalla;
          const esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          const base = esq.map(([a, b]) => obra.proyectar(E.x + (a * E.base[0]) / 2, 0, E.z + (b * E.base[1]) / 2));
          const pz = E.z + E.panel.z;
          const pant = esq.map(([a, b]) => obra.proyectar(E.x + (a * pan.ancho) / 2, pan.p.y + (b * pan.alto) / 2, pz));
          const caja = (ps) => ({ x0: Math.min(...ps.map((q) => q.x)), x1: Math.max(...ps.map((q) => q.x)), y0: Math.min(...ps.map((q) => q.y)), y1: Math.max(...ps.map((q) => q.y)) });
          return { todo: caja(base.concat(pant)), pantalla: caja(pant) };
        });
        r.push(obra.proyectar(IDEA.x, 0, IDEA.z));
        est.cam = guardada;
        return r;
      },
      anclas() {
        const [a, b] = ESTACIONES;
        const cub = a.piezas.find((pz) => pz.modo === 'vuela');
        return [
          { x: a.x + cub.pos[0] - cub.tam[0] / 2, y: cub.pos[1] + cub.tam[1] / 2, z: a.z + cub.pos[2] + cub.tam[2] / 2, lado: 'izq' },
          { x: b.x, y: b.pantalla.p.y + b.pantalla.alto / 2 + 0.25, z: b.z + b.panel.z, lado: 'arriba' },
        ];
      },
      destruir() {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        texs.forEach((t) => t.dispose());
        renderer.dispose();
      },
    };
    return obra;
  }

  let promesaThree = null;
  async function crearObra(canvas) {
    promesaThree = promesaThree || import('./vendor/three.module.js');
    const [THREE] = await Promise.all([promesaThree, letrasListas()]);
    leerMarca();
    const docs = { ficha: dibujarFicha(), plantilla: dibujarPlantilla(), version1: dibujarVersion1() };
    return armarObra(THREE, canvas, docs);
  }
  /* los documentos se dibujan con las letras de la marca: se esperan (máximo 2,5 s) */
  function letrasListas() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const pedir = Promise.all(['400 60px "Varela Round"', '700 25px Montserrat', '600 30px Montserrat'].map((f) => document.fonts.load(f).catch(() => null)));
    return Promise.race([pedir, new Promise((r) => setTimeout(r, 2500))]);
  }

  /* =====================================================================
     4 · LA APERTURA
     ===================================================================== */
  function marcar(st, clase) { st.el.classList.add(clase); }

  function medirMando(st) {
    const alt = st.ctx.slide.querySelector(':scope > .alternar-vista');
    const izq = alt && alt.offsetWidth ? alt.offsetLeft + alt.offsetWidth + 10 : 72;
    st.el.style.setProperty('--p03-izq', `${izq}px`);
  }

  function camaraAhora(st) {
    if (st.camAnim) return st.cam;
    if (st.final) return st.foco ? st.obra.camFoco(st.foco) : CAM.final;
    if (st.tInicio === null) return camEspera(st.t);
    return camEn(st.t - st.tInicio, st.camInicio);
  }

  /* los rótulos de las estaciones, sobre cada pantalla, en la composición final */
  function colocarRotulos(st) {
    if (!st.obra) return;
    const guardada = st.cam;
    st.obra.fijar({ cam: st.foco ? st.obra.camFoco(st.foco) : CAM.final });
    st.obra.anclas().forEach((a, i) => {
      const p = st.obra.proyectar(a.x, a.y, a.z);
      const b = st.rotulos[i];
      if (!b) return;
      b.style.left = `${p.x.toFixed(1)}px`;
      b.style.top = `${p.y.toFixed(1)}px`;
      b.dataset.lado = a.lado;
    });
    st.obra.fijar({ cam: guardada });
  }

  function pintar(st) {
    if (!st.obra) return;
    st.obra.fijar({
      u: st.tInicio === null ? null : st.final ? 99 : st.t - st.tInicio,
      t: st.t, cam: st.cam, cursor: st.cursor, cursorNivel: st.cursorNivel, hover: st.hv,
    });
    st.obra.dibujar();
  }

  function alFinal(st, inmediato) {
    const el = st.el;
    if (inmediato) el.classList.add('p03-rapido');
    CLASES_FINAL.forEach((c) => el.classList.add(c));
    el.classList.remove('ve-pista', 'p03-sin-cursor');
    el.classList.add('p03-final', 've-rotulos');
    st.final = true;
    if (st.tInicio === null) st.tInicio = st.t;
    st.cursorNivel = 0;
    if (!st.camAnim) st.cam = Object.assign({}, CAM.final);
    colocarRotulos(st);
    if (inmediato) pintar(st);
  }

  function empezar(st) {
    if (st.tInicio !== null || !st.listo) return;
    st.tInicio = st.t;
    st.camInicio = camEspera(st.t);
    st.el.classList.remove('ve-pista', 'p03-sin-cursor');
  }

  /* mirar de cerca una estación (1, 2) o volver a la vista general (0) */
  function enfocar(st, n) {
    if (!st.listo || st.fallo) return;
    if (!st.final) saltar(st);
    const destino = n ? st.obra.camFoco(n) : CAM.final;
    st.foco = n;
    st.hover = 0;
    st.el.dataset.foco = String(n);
    st.el.dataset.hover = '0';
    st.el.classList.toggle('p03-foco', n > 0);
    st.el.classList.remove('p03-sobre');
    st.detalles.forEach((d) => d.setAttribute('aria-hidden', String(d.dataset.n !== String(n))));
    if (st.ctx.reducido()) {
      st.camAnim = null;
      st.cam = Object.assign({}, destino);
      st.hv = [0, 0];
      pintar(st);
      return;
    }
    st.camAnim = { de: Object.assign({}, st.cam), a: destino, t: 0, dur: 1.2 };
    iniciarBucle(st);
  }

  /* clic o Enter: empieza la obra; ya armada, recorre las estaciones (1 → 2 → general) */
  function accion(st) {
    if (!st.listo || st.fallo) return;
    if (st.tInicio === null) {
      if (st.ctx.reducido()) return;
      empezar(st);
      iniciarBucle(st);
      return;
    }
    if (!st.final) return;
    enfocar(st, (st.foco + 1) % 3);
  }

  function avanzar(st, dt) {
    if (!st.final) st.t += dt;
    const t = st.t;
    if (st.tInicio === null) {
      if (t >= T_PISTA) marcar(st, 've-pista');
      if (t >= T_AUTO) empezar(st);
    }
    st.cursorNivel += ((st.cursor && st.tInicio === null ? 1 : 0) - st.cursorNivel) * (1 - Math.exp(-dt * 5));
    if (st.tInicio !== null && !st.final) {
      const u = t - st.tInicio;
      if (u >= U.fondo) marcar(st, 've-fondo');
      if (u >= U.num) marcar(st, 've-num');
      if (u >= U.kicker) marcar(st, 've-kicker');
      if (u >= U.titulo) marcar(st, 've-titulo');
      if (u >= U.frase) marcar(st, 've-frase');
      if (u >= U.fin) alFinal(st, false);
    }
    /* cámara: guion, vista final o transición hacia una estación */
    if (st.camAnim) {
      const a = st.camAnim;
      a.t += dt;
      st.cam = mezclaCam(a.de, a.a, lento(a.t / a.dur));
      if (a.t >= a.dur) { st.cam = Object.assign({}, a.a); st.camAnim = null; }
    } else {
      st.cam = Object.assign({}, camaraAhora(st));
    }
    /* brillo de la estación bajo el cursor */
    const k = 1 - Math.exp(-dt * 12);
    for (let i = 0; i < 2; i += 1) {
      const obj = st.hover === i + 1 ? 1 : 0;
      st.hv[i] += (obj - st.hv[i]) * k;
      if (Math.abs(obj - st.hv[i]) < 0.004) st.hv[i] = obj;
    }
    pintar(st);
  }

  function quieta(st) {
    return st.final && !st.camAnim && st.hv.every((h, i) => h === (st.hover === i + 1 ? 1 : 0));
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
      if (quieta(st)) return;   // portadilla quieta: el bucle se detiene y no se dibuja nada más
      st.raf = requestAnimationFrame(cuadro);
    };
    st.raf = requestAnimationFrame(cuadro);
  }

  function arrancar(st) {
    if (!st.listo || st.fallo || !st.activa) return;
    st.obra.medir();
    if (st.ctx.reducido() && !st.final) { alFinal(st, true); return; }
    if (st.final) {
      colocarRotulos(st);
      pintar(st);
      if (!quieta(st)) iniciarBucle(st);
      return;
    }
    iniciarBucle(st);
  }

  function saltar(st) {
    if (st.final) return;
    detener(st);
    alFinal(st, true);
  }

  function repetir(st) {
    if (st.ctx.reducido() || st.fallo) return;
    detener(st);
    const el = st.el;
    el.classList.add('p03-seco');
    el.classList.remove('p03-rapido', 'p03-final', 've-pista', 've-rotulos', 'p03-foco', 'p03-sobre', ...CLASES_FINAL);
    el.classList.add('p03-sin-cursor');
    el.dataset.foco = '0';
    el.dataset.hover = '0';
    void el.offsetWidth;   // aplica el estado oculto sin transiciones
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('p03-seco')));
    Object.assign(st, { t: 0, tInicio: null, final: false, foco: 0, hover: 0, hv: [0, 0], camAnim: null, cam: camEspera(0) });
    if (st.listo) pintar(st);
    iniciarBucle(st);
  }

  /* sin WebGL (o si se pierde el contexto): la portadilla final en HTML, sobre la foto de la lámina original */
  function sinEscena(st, err) {
    if (err) console.warn('La portadilla 03 se muestra sin la escena 3D:', err);
    st.fallo = true;
    detener(st);
    st.lienzo.hidden = true;
    const src = st.ctx.slide.querySelector('.vista-original .fondo-img');
    if (src && !st.el.querySelector('.p03-foto')) {
      const im = document.createElement('img');
      im.className = 'p03-foto';
      im.alt = '';
      im.src = src.getAttribute('src');
      st.el.prepend(im);
    }
    st.el.classList.add('p03-sin3d');
    st.el.classList.remove('p03-foco', 'p03-sobre');
    alFinal(st, true);
  }

  function aEscenario(el, e) {
    const r = el.getBoundingClientRect();
    if (!r.width) return null;
    return { x: ((e.clientX - r.left) / r.width) * ANCHO, y: ((e.clientY - r.top) / r.height) * ALTO };
  }

  Experiencias.registrar('portadilla-03', {
    montar(el, ctx) {
      const st = {
        el, ctx, obra: null, lienzo: null, listo: false, fallo: false, activa: false, raf: 0, ultimo: 0,
        t: 0, tInicio: null, final: false, camInicio: null, cam: camEspera(0), camAnim: null,
        foco: 0, hover: 0, hv: [0, 0], cursor: null, cursorNivel: 0, rotulos: [], detalles: [],
      };
      ctx.st = st;
      el._p03 = st;   // para revisar en la consola

      el.classList.add('p03', 'p03-sin-cursor');
      el.dataset.foco = '0';
      const fondo = document.createElement('div');
      fondo.className = 'p03-fondo';
      fondo.setAttribute('aria-hidden', 'true');
      const lienzo = document.createElement('canvas');
      lienzo.className = 'p03-lienzo';
      lienzo.setAttribute('aria-hidden', 'true');
      const vineta = document.createElement('div');
      vineta.className = 'p03-vineta';
      vineta.setAttribute('aria-hidden', 'true');
      const velo = document.createElement('div');
      velo.className = 'p03-velo';
      velo.setAttribute('aria-hidden', 'true');
      el.prepend(fondo, lienzo, vineta, velo);
      st.lienzo = lienzo;
      el.insertAdjacentHTML('beforeend', `
        <p class="p03-pista" aria-hidden="true">Haz clic o presiona <kbd>Enter</kbd> para empezar a construir</p>
        <div class="p03-mando solo-web" role="group" aria-label="Apertura">
          <button type="button" class="p03-btn p03-repetir" title="Repetir la apertura (A)"><span aria-hidden="true">↺</span> Repetir <kbd>A</kbd></button>
          <button type="button" class="p03-btn p03-saltar" title="Saltar al final (S)">Saltar <span aria-hidden="true">»</span> <kbd>S</kbd></button>
          <button type="button" class="p03-btn p03-volver" title="Volver a la vista general (Esc)"><span aria-hidden="true">←</span> Vista general <kbd>Esc</kbd></button>
        </div>`);
      st.rotulos = [1, 2].map((n) => el.querySelector(`.p03-rot[data-n="${n}"]`));
      st.detalles = Array.from(el.querySelectorAll('.p03-detalle'));
      st.detalles.forEach((d) => d.setAttribute('aria-hidden', 'true'));

      /* el título aparece palabra por palabra (sigue siendo texto real) */
      const h1 = el.querySelector('.p03-titulo');
      if (h1 && !h1.querySelector('.p03-pal')) {
        const palabras = h1.textContent.trim().split(/\s+/);
        h1.textContent = '';
        palabras.forEach((p, i) => {
          if (i) h1.append(' ');
          const s = document.createElement('span');
          s.className = 'p03-pal';
          s.style.setProperty('--i', String(i));
          s.textContent = p;
          h1.append(s);
        });
      }

      el.addEventListener('pointermove', (e) => {
        const p = aEscenario(el, e);
        if (!p || !st.listo || st.fallo) return;
        if (st.tInicio === null) { st.cursor = st.obra.piso(p.x, p.y); return; }
        if (!st.final || st.foco || e.target.closest('button, a, .p03-detalle')) {
          if (st.hover) { st.hover = 0; el.dataset.hover = '0'; el.classList.remove('p03-sobre'); iniciarBucle(st); }
          return;
        }
        const n = st.obra.tocar(p.x, p.y);
        if (n !== st.hover) {
          st.hover = n;
          el.dataset.hover = String(n);
          el.classList.toggle('p03-sobre', n > 0);
          if (st.ctx.reducido()) { st.hv = [n === 1 ? 1 : 0, n === 2 ? 1 : 0]; pintar(st); } else iniciarBucle(st);
        }
      });
      el.addEventListener('pointerleave', () => {
        st.cursor = null;
        if (st.hover) { st.hover = 0; el.dataset.hover = '0'; el.classList.remove('p03-sobre'); iniciarBucle(st); }
      });
      el.addEventListener('click', (e) => {
        if (e.target.closest('button, a')) return;
        if (!st.listo || st.fallo) return;
        if (!st.final) { accion(st); return; }
        const p = aEscenario(el, e);
        const n = p ? st.obra.tocar(p.x, p.y) : 0;
        if (st.foco) enfocar(st, n && n !== st.foco ? n : 0);
        else if (n) enfocar(st, n);
      });
      const boton = (sel, fn) => el.querySelector(sel).addEventListener('click', (e) => {
        fn(st);
        if (e.detail > 0) e.currentTarget.blur();   // con el mouse, el foco vuelve a la lámina (espacio y Enter)
      });
      boton('.p03-saltar', saltar);
      boton('.p03-repetir', repetir);
      boton('.p03-volver', (s) => enfocar(s, 0));
      st.rotulos.forEach((b, i) => {
        if (!b) return;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          enfocar(st, i + 1);
          if (e.detail > 0) b.blur();
        });
        /* el rótulo bajo el cursor ilumina su estación */
        b.addEventListener('pointerenter', () => {
          if (!st.final || st.foco || !st.listo || st.fallo) return;
          st.hover = i + 1;
          el.dataset.hover = String(i + 1);
          if (st.ctx.reducido()) { st.hv = [i === 0 ? 1 : 0, i === 1 ? 1 : 0]; pintar(st); } else iniciarBucle(st);
        });
      });
      window.addEventListener('resize', () => {
        if (!st.activa || !st.listo || st.fallo) return;
        st.obra.medir();
        if (st.final) colocarRotulos(st);
        if (!st.raf) pintar(st);
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => medirMando(st));

      if (ctx.reducido()) alFinal(st, true);

      crearObra(lienzo).then((obra) => {
        st.obra = obra;
        lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sinEscena(st, 'se perdió el contexto WebGL'); });
        st.listo = true;
        obra.calentar();
        if (st.final) {
          st.cam = Object.assign({}, CAM.final);
          colocarRotulos(st);
        }
        pintar(st);
        arrancar(st);
      }).catch((err) => sinEscena(st, err));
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
      /* al volver, la lámina está en la vista general */
      if (st.foco || st.camAnim) {
        st.foco = 0;
        st.camAnim = null;
        el.dataset.foco = '0';
        el.classList.remove('p03-foco');
        if (st.final) st.cam = Object.assign({}, CAM.final);
      }
      st.hover = 0;
      st.hv = [0, 0];
      el.dataset.hover = '0';
      el.classList.remove('p03-sobre');
      st.detalles.forEach((d) => d.setAttribute('aria-hidden', 'true'));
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
      if ((k === '1' || k === '2') && st.listo && !st.fallo) {
        const n = Number(k);
        enfocar(st, st.final && st.foco === n ? 0 : n);
        return true;
      }
      if (k === 'Escape' && st.foco) { enfocar(st, 0); return true; }
      return false;
    },
  });

  /* para las pruebas: deja la apertura en el segundo u del guion (sin animar) */
  window.Portadilla03 = {
    U, CAM, RECORRIDO,
    cajas(el, c) { const st = el && el._p03; return st && st.obra ? st.obra.cajas(Object.assign({}, CAM.final, c || {})) : null; },
    irA(el, u) {
      const st = el && el._p03;
      if (!st || !st.listo) return false;
      detener(st);
      st.final = false;
      st.tInicio = 0;
      st.t = u;
      st.camInicio = camEspera(0);
      st.camAnim = null;
      CLASES_FINAL.concat(['p03-final', 've-rotulos', 've-pista']).forEach((c) => st.el.classList.remove(c));
      st.el.classList.add('p03-rapido');
      if (u >= U.fondo) marcar(st, 've-fondo');
      if (u >= U.num) marcar(st, 've-num');
      if (u >= U.kicker) marcar(st, 've-kicker');
      if (u >= U.titulo) marcar(st, 've-titulo');
      if (u >= U.frase) marcar(st, 've-frase');
      st.cam = camEn(u, st.camInicio);
      if (u >= U.fin) alFinal(st, true); else pintar(st);
      return true;
    },
  };
})();
