/* =====================================================================
   EXPERIENCIA · La misma materia (tema 3, portadilla «Parámetros de generación»)
   Apertura de unos 10 segundos: una esfera de miles de partículas, ordenada y quieta.
   Un clic (o Enter) la activa: una onda de luz la recorre, vibra, se carga de energía y
   se dispersa, toma formas inesperadas (un anillo, una cinta, una galaxia), vuelve a
   agruparse a la derecha y se revela el título. Si nadie toca nada, se activa sola a los 3 s.
   Después, tres ajustes cambian a la vista la misma materia:
     1 · Temperatura (baja, media, alta): dispersión y variabilidad.
     2 · Longitud (corta, media, larga): extensión de la estructura (parte de la esfera
         se estira en una cinta bajo el título).
     3 · Iteración (también clic o Enter): una configuración nueva.
   Es una metáfora visual, no el funcionamiento interno de un modelo: lo dicen la lámina
   y sus notas.
   Teclas en la lámina: Enter o clic · 1 2 3 · S salta al final · A repite.
   Las flechas, el espacio y las letras del motor siguen siendo del motor.

   Cómo está hecho: cada partícula tiene coordenadas propias (u, v, capa) que sirven a todas
   las formas, así que es «la misma» en todas. JS calcula una forma solo cuando algo cambia;
   la GPU la interpola (morphing escalonado y en arco) y le suma ruido simplex, vibración,
   una onda de luz, remolino, profundidad de campo y luz. Se dibuja en un búfer de rango
   alto (half float) con un brillo suave y una curva fílmica, sobre un canvas transparente.
   En la portadilla quieta no se dibuja nada: el bucle se detiene.
   ===================================================================== */
(function () {
  'use strict';

  if (!window.Experiencias) return;

  const ANCHO = 1280;
  const ALTO = 720;
  const CAM_Z = 14;
  const FOV = 30;
  const PX = ALTO / (2 * CAM_Z * Math.tan((FOV * Math.PI) / 360));   // px del escenario por unidad, en z = 0 (≈ 96)
  const N = 18000;
  const SEMILLA = 4804;
  const RADIO = 2.4;            // radio de la esfera, antes de la pose
  const TAU = Math.PI * 2;

  /* ---------- Utilidades (las mismas de js/exp-apertura.js) ---------- */
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const tramo = (u, a, b) => sat((u - a) / (b - a));
  const suave = (t) => { const x = sat(t); return x * x * (3 - 2 * x); };
  const curva = (t) => { const x = sat(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const mezcla = (a, b, t) => a + (b - a) * t;
  /* sube de a a b y baja de c a d, con curva suave */
  const campana = (u, a, b, c, d) => suave(tramo(u, a, b)) * (1 - suave(tramo(u, c, d)));
  /* valor entre claves [[u, valor], …], con curva suave de una a otra */
  function claves(u, lista) {
    if (u <= lista[0][0]) return lista[0][1];
    for (let k = 1; k < lista.length; k += 1) {
      if (u <= lista[k][0]) return mezcla(lista[k - 1][1], lista[k][1], suave(tramo(u, lista[k - 1][0], lista[k][0])));
    }
    return lista[lista.length - 1][1];
  }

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

  function colorMarca(nombre) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(`--${nombre}-rgb`);
    const p = v.split(',').map((x) => Number(x.trim()) / 255);
    return p.length === 3 && p.every((x) => Number.isFinite(x)) ? p : [1, 1, 1];
  }

  /* =====================================================================
     1 · LA MATERIA: datos de cada partícula y formas
     ===================================================================== */

  /* Una cáscara exterior con red de Fibonacci (la esfera ordenada) y un volumen interior */
  function crearDatos(n, semilla) {
    const az = generador(semilla);
    const nCascara = Math.round(n * 0.5);
    const d = {
      n,
      u: new Float32Array(n), v: new Float32Array(n), s: new Float32Array(n), w: new Float32Array(n),
      r1: new Float32Array(n), r2: new Float32Array(n), r3: new Float32Array(n),
      dir: new Float32Array(n * 3), cola: new Float32Array(n),
    };
    const oro = (3 - Math.sqrt(5)) / 2;   // ángulo de oro, en vueltas
    const grupos = [[0, nCascara], [nCascara, n - nCascara]];
    grupos.forEach(([ini, m], g) => {
      const giro0 = az();
      for (let j = 0; j < m; j += 1) {
        const i = ini + j;
        d.u[i] = (j * oro + giro0) % 1;
        d.v[i] = (j + 0.5) / m;
        d.s[i] = g === 0 ? 1 : 0.4 + 0.56 * Math.pow(az(), 0.75);
        d.w[i] = az();
        d.r1[i] = az(); d.r2[i] = az(); d.r3[i] = az();
        const z = az() * 2 - 1;
        const f = az() * TAU;
        const q = Math.sqrt(1 - z * z);
        d.dir[i * 3] = q * Math.cos(f); d.dir[i * 3 + 1] = z; d.dir[i * 3 + 2] = q * Math.sin(f);
        d.cola[i] = az();
      }
    });
    return d;
  }

  function girar(o, j, rx, ry, rz) {
    let x = o[j]; let y = o[j + 1]; let z = o[j + 2];
    let c = Math.cos(rx); let s = Math.sin(rx);
    const y1 = y * c - z * s; const z1 = y * s + z * c;
    y = y1; z = z1;
    c = Math.cos(ry); s = Math.sin(ry);
    const x2 = x * c + z * s; const z2 = -x * s + z * c;
    x = x2; z = z2;
    c = Math.cos(rz); s = Math.sin(rz);
    o[j] = x * c - y * s; o[j + 1] = x * s + y * c; o[j + 2] = z;
  }

  /* --- Variantes de la esfera (iteración): las mismas partículas, otro orden --- */
  const PATRONES = ['paralelos', 'meridianos', 'espiral', 'rejilla'];
  /* las partículas se juntan en bandas con algo de grosor (j: 0 a 1), no en líneas finas:
     así no se saturan en blanco ni parecen un globo de alambre */
  function remapear(patron, u, v, r, k, j) {
    const m = [15, 12, 18][k % 3];
    const g = (j - 0.5) * 0.42;
    if (patron === 'paralelos') return [u, (Math.floor(v * m) + 0.5 + g) / m];
    if (patron === 'meridianos') { const q = m + 6; return [(Math.floor(u * q) + 0.5 + g) / q, v]; }
    if (patron === 'espiral') { const q = 6 + (k % 3) * 2; const vueltas = 1.3 + 0.3 * (k % 3); const a = u - v * vueltas; return [(Math.floor(a * q) + 0.5 + g) / q + v * vueltas, v]; }
    if (patron === 'rejilla') return r < 0.5 ? [u, (Math.floor(v * 11) + 0.5 + g) / 11] : [(Math.floor(u * 14) + 0.5 + g) / 14, v];
    return [u, v];
  }

  /* --- Superfórmula de Gielis: con n1 = n2 = n3 = 2 es una esfera; al alejarse, otra forma --- */
  function supf(a, m, n1, n2, n3) {
    const t = (m * a) / 4;
    const r = Math.pow(Math.pow(Math.abs(Math.cos(t)), n2) + Math.pow(Math.abs(Math.sin(t)), n3), -1 / n1);
    return Number.isFinite(r) ? Math.min(r, 2.4) : 2.4;
  }
  const FORMAS = [
    { m1: 5, a1: [0.75, 1.5, 1.5], m2: 2, a2: [2, 2, 2] },          // flor de cinco pétalos
    { m1: 4, a1: [4.5, 4.5, 4.5], m2: 4, a2: [4.5, 4.5, 4.5] },     // cubo de cantos redondos
    { m1: 6, a1: [1.1, 1.3, 1.3], m2: 3, a2: [1.6, 2.4, 2.4] },     // linterna de seis caras
    { m1: 3, a1: [1.2, 0.95, 0.95], m2: 6, a2: [2.4, 3.2, 3.2] },   // trébol
    { m1: 8, a1: [1.1, 1.8, 1.8], m2: 2, a2: [3, 3, 3] },           // corona de ocho puntas
  ];
  const DESVIO = [0, 0.5, 1];          // cuánto se aleja de la esfera, según la temperatura
  const DISPERSION = [0, 0.07, 0.2];   // dispersión de las partículas (× RADIO)
  const CALOR = [0, 0.45, 0.9];        // cuántas partículas se encienden en frambuesa
  const COLA_MAX = 0.5;                // longitud: fracción de la materia que se estira en una cinta bajo el título
  const COLA = [0, 0.28, COLA_MAX + 0.03];
  const NIVEL_T = ['baja', 'media', 'alta'];
  const NIVEL_L = ['corta', 'media', 'larga'];

  /* La forma de un estado de los ajustes: iteración (patrón + forma) y temperatura (desvío + dispersión) */
  function formaAjustes(d, iter, temp, out) {
    /* la iteración 0 es la esfera de puntos; las demás, un patrón distinto cada vez */
    const patron = iter === 0 ? 'puntos' : PATRONES[(iter - 1) % PATRONES.length];
    const ronda = iter === 0 ? 0 : Math.floor((iter - 1) / PATRONES.length);
    const f = FORMAS[iter % FORMAS.length];
    const k = DESVIO[temp];
    const ni = (a, b) => 2 + (a - 2) * b;
    const az = generador(SEMILLA + iter * 7919 + temp * 104729);
    let maxR = 0;
    for (let i = 0; i < d.n; i += 1) {
      const [u, v] = remapear(patron, d.u[i], d.v[i], d.r2[i], ronda, d.r1[i]);
      const th = TAU * u;
      const cy = 1 - 2 * v;
      const fi = Math.asin(Math.max(-1, Math.min(1, cy)));
      const r1 = k > 0 ? supf(th, f.m1, ni(f.a1[0], k), ni(f.a1[1], k), ni(f.a1[2], k)) : 1;
      const r2 = k > 0 ? supf(fi, f.m2, ni(f.a2[0], k), ni(f.a2[1], k), ni(f.a2[2], k)) : 1;
      const c = Math.cos(fi);
      const j = i * 3;
      out[j] = r1 * Math.cos(th) * r2 * c;
      out[j + 1] = r2 * cy;
      out[j + 2] = r1 * Math.sin(th) * r2 * c;
      const l = Math.hypot(out[j], out[j + 1], out[j + 2]);
      if (l > maxR) maxR = l;
    }
    const esc = RADIO / Math.max(maxR, 0.001);
    const disp = DISPERSION[temp] * RADIO;
    /* cada iteración inclina su eje a su manera: ninguna repite a otra */
    const azEje = generador(SEMILLA * 3 + iter * 613);
    const ix = iter > 0 ? (azEje() - 0.5) * 1.1 : 0;
    const iz = iter > 0 ? (azEje() - 0.5) * 1.1 : 0;
    for (let i = 0; i < d.n; i += 1) {
      const j = i * 3;
      const e = esc * d.s[i];
      out[j] *= e; out[j + 1] *= e; out[j + 2] *= e;
      if (iter > 0) girar(out, j, ix, 0, iz);
      if (disp > 0) {
        /* dispersión: las partículas «sensibles» (w alto) se alejan más; con temperatura alta,
           unas pocas escapan lejos (las opciones que no sirven) */
        const g = Math.abs(az() + az() + az() - 1.5) / 1.5;
        let m = disp * (0.25 + 1.6 * d.w[i] * d.w[i] * d.w[i]) * g * 2.2;
        if (temp === 2 && d.w[i] > 0.955) m += RADIO * (0.55 + 1.1 * az());
        const z = az() * 2 - 1;
        const fi = az() * TAU;
        const q = Math.sqrt(1 - z * z);
        out[j] += q * Math.cos(fi) * m; out[j + 1] += z * m; out[j + 2] += q * Math.sin(fi) * m;
      }
    }
    return out;
  }

  /* --- Las formas inesperadas de la apertura (el anillo y la galaxia, en el plano xz:
         la pose las inclina y el giro las hace rotar sobre su eje) --- */
  function formaAnillo(d, out) {
    for (let i = 0; i < d.n; i += 1) {
      const th = TAU * d.u[i];
      const fi = TAU * d.v[i];
      const ancho = d.s[i] === 1 ? 0.22 : 0.5 * (d.s[i] - 0.4);
      const rr = 2.65 + 0.85 * d.r1[i] * d.r1[i] + ancho * Math.cos(fi) * 0.4;
      const j = i * 3;
      out[j] = rr * Math.cos(th); out[j + 1] = ancho * Math.sin(fi) * 0.35; out[j + 2] = rr * Math.sin(th);
    }
    return out;
  }
  function formaCinta(d, out) {
    for (let i = 0; i < d.n; i += 1) {
      const t = d.v[i];
      const w = d.u[i] - 0.5;
      const giro = (t - 0.5) * Math.PI * 1.6;
      const ancho = 2.1 * (0.42 + 0.58 * Math.sin(Math.PI * t));
      const grosor = (d.s[i] - 0.8) * 0.2;
      const cg = Math.cos(giro); const sg = Math.sin(giro);
      const j = i * 3;
      out[j] = (t - 0.5) * 8.8;
      out[j + 1] = w * ancho * cg - grosor * sg + 0.45 * Math.sin(TAU * t * 0.85 + 0.4);
      out[j + 2] = w * ancho * sg + grosor * cg + 0.5 * Math.cos(TAU * t * 0.6);
      girar(out, j, 0, -0.62, -0.08);   // compensa el giro que lleva la materia cuando la cinta se forma
    }
    return out;
  }
  function formaGalaxia(d, out) {
    for (let i = 0; i < d.n; i += 1) {
      const j = i * 3;
      if (d.r3[i] < 0.1) {
        /* núcleo: un elipsoide pequeño */
        const th = TAU * d.u[i];
        const cy = 1 - 2 * d.v[i];
        const q = Math.sqrt(Math.max(0, 1 - cy * cy));
        const r = 0.55 * Math.cbrt(d.r1[i]);
        out[j] = r * q * Math.cos(th); out[j + 1] = r * cy * 0.5; out[j + 2] = r * q * Math.sin(th);
      } else {
        const brazos = 3;
        const a = d.u[i] * brazos;
        const b = Math.floor(a);
        const f = a - b - 0.5;
        const r = 0.45 + 3.0 * Math.pow(d.v[i], 0.8);
        const ang = (b / brazos) * TAU + r * 1.35 + f * (0.35 + 0.2 * r) * (0.6 + d.r2[i] * 0.8);
        out[j] = r * Math.cos(ang);
        out[j + 1] = (d.r1[i] - 0.5) * 0.16 * (1.3 - r / 3.6);
        out[j + 2] = r * Math.sin(ang);
      }
    }
    return out;
  }

  /* =====================================================================
     2 · SHADERS
     Ruido simplex 3D: Ian McEwan y Stefan Gustavson (Ashima Arts), licencia MIT.
     ===================================================================== */
  const RUIDO = `
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
    vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
    float snoise(vec3 v) {
      const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
      const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
      vec3 i = floor(v + dot(v, C.yyy));
      vec3 x0 = v - i + dot(i, C.xxx);
      vec3 g = step(x0.yzx, x0.xyz);
      vec3 l = 1.0 - g;
      vec3 i1 = min(g.xyz, l.zxy);
      vec3 i2 = max(g.xyz, l.zxy);
      vec3 x1 = x0 - i1 + C.xxx;
      vec3 x2 = x0 - i2 + C.yyy;
      vec3 x3 = x0 - D.yyy;
      i = mod289(i);
      vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
      float n_ = 0.142857142857;
      vec3 ns = n_ * D.wyz - D.xzx;
      vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
      vec4 x_ = floor(j * ns.z);
      vec4 y_ = floor(j - 7.0 * x_);
      vec4 x = x_ * ns.x + ns.yyyy;
      vec4 y = y_ * ns.x + ns.yyyy;
      vec4 h = 1.0 - abs(x) - abs(y);
      vec4 b0 = vec4(x.xy, y.xy);
      vec4 b1 = vec4(x.zw, y.zw);
      vec4 s0 = floor(b0) * 2.0 + 1.0;
      vec4 s1 = floor(b1) * 2.0 + 1.0;
      vec4 sh = -step(h, vec4(0.0));
      vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
      vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
      vec3 p0 = vec3(a0.xy, h.x);
      vec3 p1 = vec3(a0.zw, h.y);
      vec3 p2 = vec3(a1.xy, h.z);
      vec3 p3 = vec3(a1.zw, h.w);
      vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
      p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
      vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
      m = m * m;
      return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
    }`;

  const VERT = `
    uniform float uTiempo; uniform float uMorph; uniform float uEscalon; uniform float uArco;
    uniform float uVibra; uniform float uEnergia; uniform float uExpande; uniform float uGiro; uniform float uTurb;
    uniform float uCalor; uniform float uOndaT; uniform float uOndaA; uniform vec3 uOndaDir; uniform float uAparece;
    uniform float uCola; uniform float uColaMax; uniform float uColaFase; uniform vec3 uColaP0; uniform vec3 uColaP1; uniform vec3 uColaP2;
    uniform float uPR; uniform float uMaxPx; uniform float uFoco; uniform float uDesenf; uniform float uMaxCoc;
    uniform float uOpac; uniform float uTam;
    uniform vec3 uLuz; uniform vec3 uSombra; uniform vec3 uClaro; uniform vec3 uBrasa;
    attribute vec3 aA; attribute vec4 aAzar; attribute vec3 aDir; attribute float aOrden; attribute float aCola;
    varying vec3 vColor; varying float vAlfa; varying float vNitidez;
    ${RUIDO}
    vec3 flujo(vec3 p, float t) {
      return vec3(snoise(p + vec3(0.0, 0.0, t)), snoise(p + vec3(19.1, 3.7, -t)), snoise(p + vec3(-7.3, 23.9, t * 0.7)));
    }
    void main() {
      /* morphing: de aA (forma anterior) a position (forma nueva), escalonado y en arco */
      float mi = clamp(uMorph * (1.0 + uEscalon) - aOrden * uEscalon, 0.0, 1.0);
      float e = mi * mi * (3.0 - 2.0 * mi);
      vec3 base = mix(aA, position, e) + aDir * (uArco * (0.4 + 0.6 * aAzar.y) * sin(3.14159265 * e));
      float rb = length(base);
      vec3 n = rb > 0.0001 ? base / rb : vec3(0.0, 1.0, 0.0);
      vec3 p = base;
      /* onda de luz: recorre la superficie desde el polo que mira a la cámara y la levanta apenas */
      float ola = 0.0;
      if (uOndaA > 0.0) {
        float ang = acos(clamp(dot(n, uOndaDir), -1.0, 1.0));
        float b = (ang - uOndaT) / 0.2;
        ola = exp(-b * b) * uOndaA;
        p += n * ola * 2.4;
      }
      /* energía: se expande y gira en remolino */
      p *= 1.0 + uExpande * (0.25 + 1.1 * aAzar.w * aAzar.w);
      float g = uGiro * (0.55 + 0.9 * aAzar.y) / (0.75 + 0.3 * length(p));
      float cg = cos(g); float sg = sin(g);
      p.xz = vec2(cg * p.x - sg * p.z, sg * p.x + cg * p.z);
      float amp = uEnergia * (0.2 + 0.9 * aAzar.w) + uTurb * (0.35 + 0.65 * aAzar.y);
      if (amp > 0.0005) p += flujo(p * 0.45, uTiempo * 0.3) * amp;
      /* vibración: alta frecuencia, fase propia */
      p += aDir * (sin(uTiempo * (39.0 + 23.0 * aAzar.y) + aAzar.x * 6.2831853) * uVibra * (0.45 + aAzar.z));

      /* longitud: parte de la materia sale, en orden, a una cinta que crece bajo el título;
         la esfera se achica lo que pierde (es la misma materia) */
      p *= pow(1.0 - 0.85 * uCola, 0.3333);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      float enCola = aCola < uColaMax ? clamp((uCola - aCola) / 0.03, 0.0, 1.0) : 0.0;
      if (enCola > 0.0) {
        float s = clamp(aCola / uColaMax, 0.0, 1.0);
        vec3 qa = mix(uColaP0, uColaP1, s);
        vec3 qb = mix(uColaP1, uColaP2, s);
        vec3 c = mix(qa, qb, s);
        vec3 tg = normalize(qb - qa);
        vec3 nr = vec3(-tg.y, tg.x, 0.0);
        float ancho = 0.34 * (1.0 - 0.7 * s) + 0.04;
        float gc = s * 6.5 + uColaFase;
        float w = (aAzar.y - 0.5) * 2.0 * ancho;
        c += nr * (w * cos(gc) + 0.16 * sin(s * 8.0 + uColaFase)) + vec3(0.0, 0.0, w * sin(gc));
        c += aDir * (0.05 + uCalor * 0.5 * aAzar.w * aAzar.w * aAzar.w);
        float ec = enCola * enCola * (3.0 - 2.0 * enCola);
        mv.xyz = mix(mv.xyz, c, ec) + vec3(0.0, 0.3, 0.0) * sin(3.14159265 * ec);
      }
      gl_Position = projectionMatrix * mv;

      /* luz: una sola, desde arriba a la izquierda; borde suave */
      vec3 nv = normalize(normalMatrix * n);
      float dif = max(dot(nv, uLuz), 0.0);
      float borde = pow(1.0 - abs(nv.z), 3.0);
      float luz = clamp(0.1 + 0.9 * pow(dif, 1.4) + 0.18 * borde, 0.0, 1.0);
      vec3 col = mix(uSombra, uClaro, luz);
      float calor = smoothstep(1.0 - uCalor * 0.17, 1.05 - uCalor * 0.17, aAzar.w);
      col = mix(col, uBrasa * (0.85 + 0.5 * luz), calor);
      float orden = 0.5 - 0.5 * dot(nv, uLuz);
      float ap = smoothstep(orden * 0.8, orden * 0.8 + 0.2, uAparece);

      /* tamaño con perspectiva y profundidad de campo (desenfoque fuera del plano de foco) */
      float z = max(-mv.z, 0.5);
      float tam0 = uTam * (0.6 + 0.8 * aAzar.z) * (${CAM_Z.toFixed(1)} / z);
      float coc = min(abs(z - uFoco) * uDesenf, uMaxCoc);
      float tam = tam0 * (1.0 + ola * 5.0) + coc;
      vNitidez = tam0 / tam;
      float brillo = 0.35 + 0.95 * luz + 0.6 * calor + ola * 26.0;
      vAlfa = uOpac * ap * brillo * pow(vNitidez, 1.2);
      vColor = mix(col, vec3(1.0), clamp(ola * 6.0, 0.0, 0.7));
      gl_PointSize = vAlfa > 0.002 ? min(uMaxPx, tam * uPR) : 0.0;
    }`;

  const FRAG = `
    varying vec3 vColor; varying float vAlfa; varying float vNitidez;
    void main() {
      vec2 c = gl_PointCoord * 2.0 - 1.0;
      float d2 = dot(c, c);
      if (d2 > 1.0) discard;
      float nitido = exp(-d2 * 6.0) * 0.4 + exp(-d2 * 30.0);
      float disco = (1.0 - smoothstep(0.5, 1.0, d2)) * 0.5;
      float a = mix(disco, nitido, vNitidez) * vAlfa;
      gl_FragColor = vec4(vColor * a, a);
    }`;

  /* --- Posproceso: brillo suave (bloom) a un cuarto de resolución y curva fílmica --- */
  const VERT_PLANO = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const FRAG_REDUCIR = `
    uniform sampler2D tFuente; uniform vec2 uTexel; uniform float uUmbral;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tFuente, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tFuente, vUv + uTexel * vec2(1.0, -1.0)).rgb
             + texture2D(tFuente, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tFuente, vUv + uTexel * vec2(1.0, 1.0)).rgb;
      c *= 0.25;
      float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * smoothstep(uUmbral, uUmbral + 0.6, l), 1.0);
    }`;
  const FRAG_DIFUMINAR = `
    uniform sampler2D tFuente; uniform vec2 uDir;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tFuente, vUv).rgb * 0.2270270270;
      c += (texture2D(tFuente, vUv + uDir * 1.3846153846).rgb + texture2D(tFuente, vUv - uDir * 1.3846153846).rgb) * 0.3162162162;
      c += (texture2D(tFuente, vUv + uDir * 3.2307692308).rgb + texture2D(tFuente, vUv - uDir * 3.2307692308).rgb) * 0.0702702703;
      gl_FragColor = vec4(c, 1.0);
    }`;
  const FRAG_DESVANECER = `
    uniform float uQueda;
    void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uQueda); }`;
  const FRAG_FINAL = `
    uniform sampler2D tEscena; uniform sampler2D tBrillo; uniform float uExpo; uniform float uBrillo; uniform float uVineta;
    varying vec2 vUv;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main() {
      vec3 c = texture2D(tEscena, vUv).rgb + texture2D(tBrillo, vUv).rgb * uBrillo;
      vec2 q = (vUv - 0.5) * vec2(1.0, 0.75);
      c *= 1.0 - uVineta * smoothstep(0.18, 0.62, length(q));
      vec3 o = aces(c * uExpo);
      /* premultiplicado válido: la luz tapa un poco el fondo donde es intensa y suma donde es tenue */
      gl_FragColor = vec4(o, clamp(max(o.r, max(o.g, o.b)), 0.0, 1.0));
    }`;

  /* =====================================================================
     3 · LA ESCENA (Three.js con import dinámico, como en la portadilla 01)
     ===================================================================== */
  let promesaThree = null;

  async function crearMateria(canvas, datos) {
    promesaThree = promesaThree || import('./vendor/three.module.js');
    const THREE = await promesaThree;
    const n = datos.n;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'default' });
    renderer.setClearColor(0x000000, 0);
    const gl = renderer.getContext();
    const rango = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
    const maxPx = rango && rango[1] ? rango[1] : 64;
    const conPost = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(FOV, ANCHO / ALTO, 0.1, 80);
    camara.position.set(0, 0, CAM_Z);
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld();
    const grupo = new THREE.Group();
    escena.add(grupo);

    const azar = new Float32Array(n * 4);
    for (let i = 0; i < n; i += 1) {
      azar[i * 4] = datos.r1[i];
      azar[i * 4 + 1] = datos.r2[i];
      azar[i * 4 + 2] = datos.r3[i];
      azar[i * 4 + 3] = datos.w[i];
    }
    /* Dos juegos de búferes que se turnan: cada cambio de forma escribe en el que la GPU no usa
       hace más de un segundo y después cambia de juego. Así la GPU nunca espera a que termine de
       dibujar el cuadro anterior para recibir los datos nuevos (eso daba tirones de 100-600 ms). */
    const din = (arr, k) => new THREE.BufferAttribute(arr, k).setUsage(THREE.DynamicDrawUsage);
    const fijos = {
      aAzar: new THREE.BufferAttribute(azar, 4),
      aDir: new THREE.BufferAttribute(datos.dir, 3),
      aCola: new THREE.BufferAttribute(datos.cola, 1),
    };
    const juegos = [0, 1].map(() => {
      const j = { geo: new THREE.BufferGeometry(), posA: new Float32Array(n * 3), posB: new Float32Array(n * 3), orden: new Float32Array(n) };
      j.geo.setAttribute('position', din(j.posB, 3));
      j.geo.setAttribute('aA', din(j.posA, 3));
      j.geo.setAttribute('aOrden', din(j.orden, 1));
      Object.keys(fijos).forEach((k) => j.geo.setAttribute(k, fijos[k]));
      return j;
    });
    let vivo = juegos[0];
    /* puntos de la cinta: px del escenario llevados a la vista, a la profundidad de la esfera */
    const enVista = (px, py) => new THREE.Vector3((px - ANCHO / 2) / PX, (ALTO / 2 - py) / PX, -CAM_Z);

    const col = { ceO: colorMarca('ce-o'), claro: colorMarca('ce-claro'), fr: colorMarca('fr-claro'), fu: colorMarca('fu') };
    const v3 = (c, k) => new THREE.Vector3(c[0] * k, c[1] * k, c[2] * k);
    const brasa = [mezcla(col.fr[0], col.fu[0], 0.3), mezcla(col.fr[1], col.fu[1], 0.3), mezcla(col.fr[2], col.fu[2], 0.3)];
    const claro = [mezcla(col.claro[0], 1, 0.2), mezcla(col.claro[1], 1, 0.2), mezcla(col.claro[2], 1, 0.2)];
    const U = {
      uTiempo: { value: 0 }, uMorph: { value: 1 }, uEscalon: { value: 0.5 }, uArco: { value: 0 },
      uVibra: { value: 0 }, uEnergia: { value: 0 }, uExpande: { value: 0 }, uGiro: { value: 0 }, uTurb: { value: 0 },
      uCalor: { value: 0 }, uOndaT: { value: 0 }, uOndaA: { value: 0 }, uOndaDir: { value: new THREE.Vector3(0, 0, 1) },
      uAparece: { value: 1 }, uCola: { value: 0 }, uColaMax: { value: COLA_MAX }, uColaFase: { value: 0 },
      uColaP0: { value: new THREE.Vector3() }, uColaP1: { value: new THREE.Vector3() }, uColaP2: { value: new THREE.Vector3() },
      uPR: { value: 1 }, uMaxPx: { value: maxPx }, uFoco: { value: CAM_Z }, uDesenf: { value: 0 }, uMaxCoc: { value: 12 },
      uOpac: { value: 1 }, uTam: { value: 2.5 },
      uLuz: { value: new THREE.Vector3(-0.55, 0.6, 0.58).normalize() },
      uSombra: { value: v3([col.ceO[0] * 0.5, col.ceO[1] * 0.55, col.ceO[2] * 0.8], 1) },
      uClaro: { value: v3(claro, 1) },
      uBrasa: { value: v3(brasa, 1) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      premultipliedAlpha: true,
    });
    const puntos = new THREE.Points(vivo.geo, material);
    puntos.frustumCulled = false;
    grupo.add(puntos);

    /* posproceso (si el equipo puede dibujar en half float; si no, directo al canvas) */
    const post = { U: { uExpo: { value: 1.0 }, uBrillo: { value: 0.5 }, uVineta: { value: 0.35 } }, estela: 0, conEstela: false };
    if (conPost) {
      const opRT = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false,
        minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
      post.rtEscena = new THREE.WebGLRenderTarget(4, 4, opRT);
      post.rtA = new THREE.WebGLRenderTarget(4, 4, opRT);
      post.rtB = new THREE.WebGLRenderTarget(4, 4, opRT);
      const plano = new THREE.BufferGeometry();
      plano.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      plano.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
      const mat = (fs, u) => new THREE.ShaderMaterial({
        uniforms: u, vertexShader: VERT_PLANO, fragmentShader: fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      });
      post.matReducir = mat(FRAG_REDUCIR, { tFuente: { value: post.rtEscena.texture }, uTexel: { value: new THREE.Vector2() }, uUmbral: { value: 0.12 } });
      post.matH = mat(FRAG_DIFUMINAR, { tFuente: { value: post.rtA.texture }, uDir: { value: new THREE.Vector2() } });
      post.matV = mat(FRAG_DIFUMINAR, { tFuente: { value: post.rtB.texture }, uDir: { value: new THREE.Vector2() } });
      post.matFinal = mat(FRAG_FINAL, Object.assign({ tEscena: { value: post.rtEscena.texture }, tBrillo: { value: post.rtA.texture } }, post.U));
      /* estela: oscurece lo dibujado antes (dst × uQueda) en vez de borrarlo */
      post.matDesvanecer = new THREE.ShaderMaterial({
        uniforms: { uQueda: { value: 0 } }, vertexShader: VERT_PLANO, fragmentShader: FRAG_DESVANECER, depthTest: false, depthWrite: false,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
      });
      post.malla = new THREE.Mesh(plano, post.matFinal);
      post.malla.frustumCulled = false;
      post.escena = new THREE.Scene();
      post.escena.add(post.malla);
      post.camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      post.plano = plano;
    }
    function pasada(mat, destino) {
      post.malla.material = mat;
      renderer.setRenderTarget(destino);
      renderer.render(post.escena, post.camara);
    }

    /* el morphing en curso (lo avanza avanzar(dt)) */
    const morf = { t: 0, dur: 1, activo: false };
    let opacBase = 1;
    let prActual = 0;
    let msCuadro = 0;
    let cuadros = 0;
    const _c = new THREE.Vector3();
    const _q = new THREE.Quaternion();

    /* la posición de base de cada partícula ahora mismo (sin ruido ni vibración):
       copia exacta de lo que hace el shader, para encadenar un morphing con otro sin saltos */
    function baseActual(out) {
      const m = U.uMorph.value;
      const es = U.uEscalon.value;
      const arco = U.uArco.value;
      const { posA, posB, orden } = vivo;
      for (let i = 0; i < n; i += 1) {
        const mi = sat(m * (1 + es) - orden[i] * es);
        const e = mi * mi * (3 - 2 * mi);
        const k = arco * (0.4 + 0.6 * azar[i * 4 + 1]) * Math.sin(Math.PI * e);
        const j = i * 3;
        out[j] = mezcla(posA[j], posB[j], e) + datos.dir[j] * k;
        out[j + 1] = mezcla(posA[j + 1], posB[j + 1], e) + datos.dir[j + 1] * k;
        out[j + 2] = mezcla(posA[j + 2], posB[j + 2], e) + datos.dir[j + 2] * k;
      }
      return out;
    }

    /* orden del escalonado: una barrida en una dirección más un poco de azar */
    function ordenar(destino, op, orden) {
      const azr = op.azar != null ? op.azar : 0.45;
      const dx = op.barrida ? op.barrida[0] : 0.8;
      const dy = op.barrida ? op.barrida[1] : 0.6;
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i < n; i += 1) {
        const s = destino[i * 3] * dx + destino[i * 3 + 1] * dy;
        orden[i] = s;
        if (s < lo) lo = s;
        if (s > hi) hi = s;
      }
      const span = Math.max(hi - lo, 0.001);
      for (let i = 0; i < n; i += 1) orden[i] = (1 - azr) * ((orden[i] - lo) / span) + azr * datos.r2[i];
    }

    const materia = {
      U,
      post: post.U,
      conPost,
      /* fija una forma sin animar */
      fijarForma(forma) {
        const otro = vivo === juegos[0] ? juegos[1] : juegos[0];
        otro.posA.set(forma);
        otro.posB.set(forma);
        ['position', 'aA'].forEach((k) => { otro.geo.attributes[k].needsUpdate = true; });
        vivo = otro;
        puntos.geometry = otro.geo;
        U.uMorph.value = 1;
        U.uArco.value = 0;
        morf.activo = false;
      },
      /* morphing desde donde está ahora hasta «destino» */
      morfar(destino, dur, op) {
        const o = op || {};
        const otro = vivo === juegos[0] ? juegos[1] : juegos[0];
        if (U.uMorph.value >= 1) otro.posA.set(vivo.posB);
        else baseActual(otro.posA);
        otro.posB.set(destino);
        ordenar(destino, o, otro.orden);
        ['position', 'aA', 'aOrden'].forEach((k) => { otro.geo.attributes[k].needsUpdate = true; });
        vivo = otro;
        puntos.geometry = otro.geo;
        U.uMorph.value = 0;
        U.uEscalon.value = o.escalon != null ? o.escalon : 0.55;
        U.uArco.value = o.arco != null ? o.arco : 0.6;
        morf.t = 0;
        morf.dur = dur;
        morf.activo = true;
      },
      morfando: () => morf.activo,
      /* la curva de la cinta (tres puntos en px del escenario) */
      cinta(p0, p1, p2) {
        U.uColaP0.value.copy(enVista(p0[0], p0[1]));
        U.uColaP1.value.copy(enVista(p1[0], p1[1]));
        U.uColaP2.value.copy(enVista(p2[0], p2[1]));
      },
      /* estela en segundos (0 = sin estela); vale para el próximo cuadro */
      estela(tau, dt) { post.estela = tau > 0.001 && dt > 0 ? Math.exp(-dt / tau) : 0; },
      opac(v) { opacBase = v; },
      avanzar(dt) {
        if (!morf.activo) return;
        morf.t += dt;
        U.uMorph.value = Math.min(1, morf.t / morf.dur);
        if (morf.t >= morf.dur) morf.activo = false;
      },
      terminarMorph() {
        U.uMorph.value = 1;
        morf.activo = false;
      },
      pose(p) {
        grupo.position.set(p.x, p.y, p.z);
        grupo.rotation.set(p.rotX, p.rotY, p.rotZ || 0, 'XYZ');
        grupo.scale.setScalar(p.escala);
        grupo.updateMatrixWorld(true);
        U.uFoco.value = CAM_Z - p.z - RADIO * p.escala * (p.foco != null ? p.foco : 0.45);
      },
      /* la dirección (en la materia) que hoy mira a la cámara, un poco hacia la luz */
      frente() {
        _q.copy(grupo.quaternion).invert();
        const l = U.uLuz.value;
        _c.set(l.x * 0.35, l.y * 0.35, 1).normalize().applyQuaternion(_q);
        return _c.clone();
      },
      medir() {
        const caja = (canvas.closest('.escenario') || canvas).getBoundingClientRect();
        const k = caja.width > 0 ? caja.width / ANCHO : 1;
        const pr = Math.min(2, Math.max(0.5, Math.min(2, window.devicePixelRatio || 1) * k));
        if (Math.abs(pr - prActual) > 0.01) {
          prActual = pr;
          renderer.setPixelRatio(pr);
          renderer.setSize(ANCHO, ALTO, false);
          if (conPost) {
            const w = Math.round(ANCHO * pr);
            const h = Math.round(ALTO * pr);
            const w4 = Math.max(1, Math.round(w / 4));
            const h4 = Math.max(1, Math.round(h / 4));
            post.rtEscena.setSize(w, h);
            post.conEstela = false;
            post.rtA.setSize(w4, h4);
            post.rtB.setSize(w4, h4);
            post.matReducir.uniforms.uTexel.value.set(1 / w, 1 / h);
            post.matH.uniforms.uDir.value.set(1.5 / w4, 0);
            post.matV.uniforms.uDir.value.set(0, 1.5 / h4);
          }
        }
        U.uPR.value = pr;
      },
      dibujar() {
        const t0 = performance.now();
        /* con estela, cada partícula pesa (1 − k): una partícula quieta brilla igual y una que se mueve deja rastro */
        const k = conPost && post.conEstela ? post.estela : 0;
        U.uOpac.value = opacBase * (1 - k);
        if (conPost) {
          renderer.setRenderTarget(post.rtEscena);
          if (k > 0.001) {
            post.matDesvanecer.uniforms.uQueda.value = k;
            post.malla.material = post.matDesvanecer;
            renderer.autoClear = false;
            renderer.render(post.escena, post.camara);
          } else {
            renderer.clear();
            renderer.autoClear = false;
          }
          renderer.render(escena, camara);
          renderer.autoClear = true;
          post.conEstela = true;
          pasada(post.matReducir, post.rtA);
          pasada(post.matH, post.rtB);
          pasada(post.matV, post.rtA);
          pasada(post.matFinal, null);
        } else {
          renderer.setRenderTarget(null);
          renderer.render(escena, camara);
        }
        msCuadro = msCuadro * 0.9 + (performance.now() - t0) * 0.1;
        cuadros += 1;
      },
      ms: () => msCuadro,
      cuadros: () => cuadros,
      pr: () => prActual,
      destruir() {
        juegos.forEach((j) => j.geo.dispose());
        material.dispose();
        if (conPost) {
          [post.rtEscena, post.rtA, post.rtB].forEach((r) => r.dispose());
          [post.matReducir, post.matH, post.matV, post.matFinal, post.matDesvanecer].forEach((m) => m.dispose());
          post.plano.dispose();
        }
        renderer.dispose();
      },
    };
    materia.medir();
    /* compila todos los programas antes de mostrarse (en paralelo si el equipo puede) y dibuja un
       cuadro de ensayo invisible que pasa por todas las pasadas: así ninguna da un tirón la primera vez */
    const compilar = async (esc, cam) => {
      if (!renderer.compileAsync) { renderer.compile(esc, cam); return; }
      /* si la GPU no contesta (o se pierde el contexto) no se espera para siempre */
      await Promise.race([renderer.compileAsync(esc, cam), new Promise((r) => { setTimeout(r, 4000); })]);
    };
    await compilar(escena, camara);
    if (conPost) {
      const ensayo = new THREE.Scene();
      [post.matReducir, post.matH, post.matV, post.matFinal, post.matDesvanecer].forEach((m) => {
        const x = new THREE.Mesh(post.plano, m);
        x.frustumCulled = false;
        ensayo.add(x);
      });
      await compilar(ensayo, post.camara);
    }
    /* los bucles de 18 000 partículas corren optimizados desde el primer cambio de forma (en frío, uno
       tarda ~20 ms y bota un cuadro): se ensayan aquí, cuando todavía no hay nada en pantalla */
    for (let k = 0; k < 4; k += 1) { baseActual(juegos[1].posA); ordenar(juegos[0].posB, {}, juegos[1].orden); }
    opacBase = 0;
    post.estela = 0.5;
    post.conEstela = conPost;
    juegos.forEach((j) => { j.geo.attributes.aOrden.needsUpdate = true; vivo = j; puntos.geometry = j.geo; materia.dibujar(); });
    vivo = juegos[0];
    puntos.geometry = vivo.geo;
    opacBase = 1;
    post.estela = 0;
    post.conEstela = false;
    cuadros = 0;
    if (gl.isContextLost()) { materia.destruir(); throw new Error('se perdió el contexto WebGL'); }
    return materia;
  }

  /* =====================================================================
     4 · LA APERTURA
     t: segundos desde que se entró a la lámina · u: segundos desde que se activó
     ===================================================================== */
  const T_PISTA = 1.4;     // aparece la pista «clic o Enter»
  const T_AUTO = 3.0;      // si nadie toca nada, se activa sola
  const U = {
    anillo: 2.45, cinta: 3.75, galaxia: 5.0, regreso: 6.25,
    pose0: 6.15, pose1: 8.1,
    fondo: 6.6, num: 6.85, kicker: 7.15, titulo: 7.4, frase: 8.2,
    fin: 9.3,
  };
  const DUR_FORMA = 1.15;
  const DUR_REGRESO = 1.6;
  const HEROE = { x: 0, y: 0.05, z: 0, escala: 0.9, rotX: 0.22, rotY: 0, rotZ: 0, foco: 0.5 };
  /* donde queda: a la derecha del título, centrada en (1088, 382) px y con unos 132 px de radio */
  const FINAL = { x: (1088 - ANCHO / 2) / PX, y: (ALTO / 2 - 382) / PX, z: 0, escala: 0.575, rotX: 0.22, rotY: 0, rotZ: 0, foco: 0.55 };
  const CLASES_FINAL = ['ve-fondo', 've-num', 've-kicker', 've-titulo', 've-frase'];
  /* la cinta de la longitud (px del escenario): nace abajo a la izquierda de la esfera y corre bajo la frase */
  const CINTA = [[975, 440], [900, 590], [425, 580]];
  /* inclinación de la materia en cada forma: el anillo y la galaxia se ven desde arriba */
  const INCLINACION = [[0, 0.22], [2.3, 0.22], [3.2, 0.5], [3.9, 0.5], [4.6, 0.3], [5.15, 0.3], [5.9, 0.72], [6.35, 0.72], [7.8, 0.22]];
  const EXPOSICION = 1.0;
  const EXPO_FINAL = 0.9;

  /* giro (rad) de la materia: lento antes, una vuelta pausada en la secuencia, quieto al final */
  function giroPrevio(t) { return 0.07 * t; }
  function giroSecuencia(u) {
    const x = sat(u / U.pose1);
    return 1.0 * (x * x * x * (x * (x * 6 - 15) + 10)) + 0.07 * Math.min(u, 1.2) * (1 - 0.5 * sat(u / 1.2));
  }

  /* los uniformes de la secuencia en u (funciones puras: S y A siempre llegan al mismo lugar) */
  function uniformesEn(u) {
    const energiaSube = suave(tramo(u, 0.9, 2.4));
    const energia = energiaSube * mezcla(1, 0.22, suave(tramo(u, 2.45, 3.3))) * (1 - suave(tramo(u, 6.1, 7.5)));
    return {
      uVibra: 0.024 * campana(u, 0, 0.9, 1.7, 2.5),
      uEnergia: 0.6 * energia,
      uExpande: 0.24 * campana(u, 1.0, 2.4, 2.45, 3.3),
      uGiro: 1.9 * campana(u, 0.95, 2.45, 2.5, 3.5),
      uCalor: 0.85 * suave(tramo(u, 0.9, 2.3)) * mezcla(1, 0.55, suave(tramo(u, 2.45, 3.3))) * (1 - suave(tramo(u, 6.0, 7.2))),
      uOndaT: u * 1.9,
      uOndaA: u < 0 ? 0 : 0.12 * (1 - suave(tramo(u, 0.8, 1.7))),
      uDesenf: mezcla(2.2, 1.6, suave(tramo(u, U.pose0, U.pose1))),
    };
  }
  /* estela (s): las partículas dejan rastro mientras hay energía */
  function estelaEn(u) { return 0.13 * campana(u, 0.25, 1.5, 6.1, 7.0); }
  /* turbulencia de cada cambio de forma: sube y se calma */
  function turbulenciaEn(u) {
    let v = 0;
    [U.anillo, U.cinta, U.galaxia].forEach((a) => { v = Math.max(v, 0.34 * campana(u - a, 0, 0.3, 0.45, 1.05)); });
    v = Math.max(v, 0.18 * campana(u - U.regreso, 0, 0.35, 0.55, 1.3));
    return v;
  }
  function poseEn(u, giro0) {
    const k = curva(tramo(u, U.pose0, U.pose1));
    const p = {};
    Object.keys(HEROE).forEach((c) => { p[c] = mezcla(HEROE[c], FINAL[c], k); });
    p.rotY = giro0 + giroSecuencia(u);
    p.rotX = claves(u, INCLINACION);
    return p;
  }

  function marcar(st, clase) { st.el.classList.add(clase); }

  function medirMando(st) {
    const alt = st.ctx.slide.querySelector(':scope > .alternar-vista');
    const izq = alt && alt.offsetWidth ? alt.offsetLeft + alt.offsetWidth + 10 : 72;
    st.el.style.setProperty('--p4-izq', `${izq}px`);
  }

  /* ---------- Ajustes (después de la apertura) ---------- */
  function pintarAjustes(st) {
    const a = st.ajustes;
    st.el.querySelectorAll('.p4-aj').forEach((b) => {
      const tipo = b.dataset.aj;
      const v = b.querySelector('.p4-aj-v');
      if (tipo === 'temp') {
        b.dataset.nivel = String(a.temp);
        b.setAttribute('aria-label', `Temperatura: ${NIVEL_T[a.temp]}. Tecla 1`);
        v.textContent = NIVEL_T[a.temp];
      } else if (tipo === 'largo') {
        b.dataset.nivel = String(a.largo);
        b.setAttribute('aria-label', `Longitud: ${NIVEL_L[a.largo]}. Tecla 2`);
        v.textContent = NIVEL_L[a.largo];
      } else {
        b.setAttribute('aria-label', `Iteración: configuración ${a.iter + 1}. Tecla 3`);
      }
    });
  }

  /* lo que se anima después de la apertura: se acerca a su meta y el bucle para cuando llega */
  function seguir(obj, meta, dt, rapidez) {
    obj.v += (meta - obj.v) * (1 - Math.exp(-dt * rapidez));
    if (Math.abs(meta - obj.v) < 0.0004) obj.v = meta;
    return obj.v;
  }

  function vivoInicial() {
    return {
      turb: { v: 0, meta: 0, hasta: 0 },
      vibra: { v: 0, meta: 0, hasta: 0 },
      expande: { v: 0, meta: 0, hasta: 0 },
      calor: { v: 0 },
      cola: { v: 0 },
      giro: { desde: 0, hasta: 0, t: 1, dur: 1 },
      reloj: 0,
    };
  }

  function estadoFinal(st) {
    const a = st.ajustes;
    return { calor: CALOR[a.temp], cola: COLA[a.largo] };
  }

  /* fija los uniformes y la pose del estado final (sin animación) */
  function pintarFinal(st) {
    const m = st.materia;
    if (!m) return;
    const v = st.vivo;
    const f = estadoFinal(st);
    v.turb.v = 0; v.turb.meta = 0; v.vibra.v = 0; v.vibra.meta = 0; v.expande.v = 0; v.expande.meta = 0;
    v.calor.v = f.calor; v.cola.v = f.cola;
    v.giro.t = v.giro.dur;
    m.terminarMorph();
    m.fijarForma(formaAjustes(st.datos, st.ajustes.iter, st.ajustes.temp, st.forma));
    aplicarVivo(st, 0);
    m.medir();
    m.dibujar();
  }

  function aplicarVivo(st, dt) {
    const m = st.materia;
    const v = st.vivo;
    const f = estadoFinal(st);
    v.reloj += dt;
    if (v.reloj > v.turb.hasta) v.turb.meta = 0;
    if (v.reloj > v.vibra.hasta) v.vibra.meta = 0;
    if (v.reloj > v.expande.hasta) v.expande.meta = 0;
    seguir(v.turb, v.turb.meta, dt, 5);
    seguir(v.vibra, v.vibra.meta, dt, 6);
    seguir(v.expande, v.expande.meta, dt, 5);
    seguir(v.calor, f.calor, dt, 2.6);
    seguir(v.cola, f.cola, dt, 1.7);
    v.giro.t = Math.min(v.giro.dur, v.giro.t + dt);
    const giro = mezcla(v.giro.desde, v.giro.hasta, curva(v.giro.t / v.giro.dur));
    const U2 = m.U;
    U2.uTiempo.value += dt;
    U2.uVibra.value = v.vibra.v;
    U2.uEnergia.value = 0;
    U2.uTurb.value = v.turb.v;
    U2.uExpande.value = v.expande.v;
    U2.uGiro.value = 0;
    U2.uCalor.value = v.calor.v;
    U2.uOndaA.value = 0;
    U2.uAparece.value = 1;
    U2.uCola.value = v.cola.v;
    U2.uColaFase.value = st.ajustes.iter * 1.7;
    U2.uDesenf.value = 1.6;
    m.opac(1);
    m.estela(0.09 * sat(Math.max(v.turb.v / 0.2, v.expande.v / 0.1, v.vibra.v / 0.015, Math.abs(f.cola - v.cola.v) * 6)), dt);
    m.post.uExpo.value = EXPO_FINAL;
    m.pose(Object.assign({}, FINAL, { rotY: st.giroFinal + giro }));
  }

  function vivoQuieto(st) {
    const v = st.vivo;
    const f = estadoFinal(st);
    return !st.materia.morfando() && v.turb.v === 0 && v.vibra.v === 0 && v.expande.v === 0 && v.turb.meta === 0
      && v.vibra.meta === 0 && v.expande.meta === 0 && v.calor.v === f.calor && v.cola.v === f.cola
      && v.giro.t >= v.giro.dur;
  }

  function ajustar(st, tipo) {
    if (!st.final || !st.listo || st.fallo) return;
    const a = st.ajustes;
    const v = st.vivo;
    const antes = a.temp;
    if (tipo === 'temp') a.temp = (a.temp + 1) % 3;
    else if (tipo === 'largo') a.largo = (a.largo + 1) % 3;
    else a.iter += 1;
    pintarAjustes(st);
    const pulso = st.el.querySelector(`.p4-aj[data-aj="${tipo}"]`);
    if (pulso) { pulso.classList.remove('p4-pulso'); void pulso.offsetWidth; pulso.classList.add('p4-pulso'); }
    if (st.ctx.reducido()) { pintarFinal(st); return; }
    if (tipo === 'largo') {
      v.turb.meta = 0.06; v.turb.hasta = v.reloj + 0.6;
    } else {
      const destino = formaAjustes(st.datos, a.iter, a.temp, st.forma);
      const sube = tipo === 'temp' && a.temp > antes;
      st.materia.morfar(destino, tipo === 'iter' ? 1.45 : 1.25, {
        escalon: 0.5, arco: tipo === 'iter' ? 0.45 : 0.22, azar: 0.5, barrida: tipo === 'iter' ? [0.9, 0.45] : [0.2, 1],
      });
      const t = a.temp;
      if (tipo === 'iter') {
        v.turb.meta = 0.16 + 0.12 * t; v.turb.hasta = v.reloj + 0.55;
        v.expande.meta = 0.08 + 0.05 * t; v.expande.hasta = v.reloj + 0.35;
      } else {
        v.turb.meta = sube ? 0.12 + 0.1 * t : 0.05; v.turb.hasta = v.reloj + 0.6;
        v.vibra.meta = sube ? 0.01 + 0.01 * t : 0; v.vibra.hasta = v.reloj + 0.9;
      }
    }
    /* un pequeño giro mientras cambia: se ve que es un volumen, y luego queda quieta */
    const gAhora = mezcla(v.giro.desde, v.giro.hasta, curva(v.giro.t / v.giro.dur));
    v.giro.desde = gAhora;
    v.giro.hasta = gAhora + (tipo === 'largo' ? 0.18 : 0.42);
    v.giro.t = 0;
    v.giro.dur = 1.7;
    iniciarBucle(st);
  }

  /* ---------- Secuencia ---------- */
  function alFinal(st, inmediato) {
    const el = st.el;
    if (inmediato) el.classList.add('p4-rapido');
    CLASES_FINAL.forEach((c) => el.classList.add(c));
    el.classList.remove('ve-pista');
    el.classList.add('p4-final', 'p4-activa');
    st.final = true;
    if (st.tActivar === null) st.tActivar = st.t;
    if (st.giroFinal === null) st.giroFinal = giroPrevio(st.tActivar) + giroSecuencia(U.fin);
    if (inmediato) pintarFinal(st);
  }

  function activar(st) {
    if (st.tActivar !== null || !st.materia) return;
    st.tActivar = st.t;
    st.giro0 = giroPrevio(st.t);
    st.paso = 0;
    st.materia.U.uOndaDir.value.copy(st.materia.frente());
    st.el.classList.remove('ve-pista');
    st.el.classList.add('p4-activa');
  }

  /* clic o Enter: activa; después de la apertura, genera una configuración nueva */
  function accion(st) {
    if (!st.listo || st.fallo) return;
    if (st.final) { ajustar(st, 'iter'); return; }
    if (st.ctx.reducido()) return;
    if (st.tActivar === null) activar(st);
  }

  const FORMAS_SEC = ['anillo', 'cinta', 'galaxia', 'regreso'];

  function avanzar(st, dt) {
    const m = st.materia;
    if (st.final) {
      m.avanzar(dt);
      aplicarVivo(st, dt);
      m.dibujar();
      return;
    }
    st.t += dt;
    const t = st.t;
    const U2 = m.U;
    U2.uTiempo.value += dt;
    if (st.tActivar === null) {
      /* antes: la esfera ordenada aparece desde el lado de la luz y gira despacio */
      U2.uAparece.value = suave(tramo(t, 0.1, 1.6));
      m.opac(1);
      m.estela(0, dt);
      U2.uDesenf.value = 2.6;
      ['uVibra', 'uEnergia', 'uExpande', 'uGiro', 'uCalor', 'uOndaA', 'uTurb'].forEach((k) => { U2[k].value = 0; });
      m.post.uExpo.value = EXPOSICION;
      m.pose(Object.assign({}, HEROE, { rotY: giroPrevio(t) }));
      if (t >= T_PISTA) marcar(st, 've-pista');
      if (t >= T_AUTO) activar(st);
    }
    if (st.tActivar !== null) {
      const u = t - st.tActivar;
      const un = uniformesEn(u);
      Object.keys(un).forEach((k) => { U2[k].value = un[k]; });
      U2.uTurb.value = turbulenciaEn(u);
      U2.uAparece.value = Math.max(U2.uAparece.value, suave(tramo(u, 0, 0.5)));
      m.opac(1);
      m.estela(estelaEn(u), dt);
      m.post.uExpo.value = mezcla(EXPOSICION, EXPO_FINAL, suave(tramo(u, U.pose0, U.pose1))) * (1 + 0.4 * campana(u, 1.2, 2.3, 2.8, 3.6));
      /* los cambios de forma, en orden */
      while (st.paso < FORMAS_SEC.length && u >= U[FORMAS_SEC[st.paso]]) {
        const cual = FORMAS_SEC[st.paso];
        if (cual === 'regreso') {
          m.morfar(st.formas.esfera, DUR_REGRESO, { escalon: 0.6, arco: 0.35, azar: 0.4, barrida: [-0.7, 0.5] });
        } else {
          m.morfar(st.formas[cual], DUR_FORMA, { escalon: 0.62, arco: 0.9, azar: 0.42, barrida: cual === 'cinta' ? [1, 0.15] : [0.7, 0.7] });
        }
        st.paso += 1;
      }
      m.avanzar(dt);
      m.pose(poseEn(u, st.giro0));
      if (u >= U.fondo) marcar(st, 've-fondo');
      if (u >= U.num) marcar(st, 've-num');
      if (u >= U.kicker) marcar(st, 've-kicker');
      if (u >= U.titulo) marcar(st, 've-titulo');
      if (u >= U.frase) marcar(st, 've-frase');
      if (u >= U.fin) {
        st.giroFinal = st.giro0 + giroSecuencia(U.fin);
        alFinal(st, false);
        m.terminarMorph();
        st.vivo = vivoInicial();
        aplicarVivo(st, 0);
      }
    }
    m.dibujar();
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
      if (st.medicion) st.medicion.push([ahora, st.tActivar === null ? -st.t : st.t - st.tActivar]);   // solo en pruebas
      avanzar(st, dt);
      if (st.final && vivoQuieto(st)) return;   // portadilla quieta: el bucle se detiene
      st.raf = requestAnimationFrame(cuadro);
    };
    st.raf = requestAnimationFrame(cuadro);
  }

  function arrancar(st) {
    if (!st.listo || st.fallo || !st.activa) return;
    st.materia.medir();
    if (st.ctx.reducido()) { alFinal(st, true); return; }
    if (st.final) {
      if (vivoQuieto(st)) { aplicarVivo(st, 0); st.materia.dibujar(); return; }
      iniciarBucle(st);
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
    if (st.ctx.reducido()) return;
    detener(st);
    const el = st.el;
    el.classList.add('p4-seco');
    el.classList.remove('p4-rapido', 'p4-final', 'p4-activa', 've-pista', ...CLASES_FINAL);
    void el.offsetWidth;   // aplica el estado oculto sin transiciones
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('p4-seco')));
    Object.assign(st, { t: 0, tActivar: null, final: false, paso: 0, giro0: 0, giroFinal: null });
    st.ajustes = { temp: 0, largo: 0, iter: 0 };
    st.vivo = vivoInicial();
    pintarAjustes(st);
    if (st.materia) {
      st.materia.fijarForma(st.formas.esfera);
      const U2 = st.materia.U;
      ['uVibra', 'uEnergia', 'uExpande', 'uGiro', 'uCalor', 'uOndaA', 'uTurb'].forEach((k) => { U2[k].value = 0; });
      U2.uCola.value = 0;
      U2.uAparece.value = 0;
      st.materia.post.uExpo.value = EXPOSICION;
      st.materia.estela(0, 0);
      st.materia.pose(Object.assign({}, HEROE));
      st.materia.dibujar();
    }
    iniciarBucle(st);
  }

  /* sin WebGL (o si se pierde el contexto): la portadilla final en HTML, con la imagen de fondo */
  function sinMateria(st, err) {
    if (st.fallo) return;
    if (err) console.warn('La portadilla 04 se muestra sin la materia 3D:', err);
    st.fallo = true;
    clearTimeout(st.espera);
    detener(st);
    st.lienzo.hidden = true;
    st.el.classList.add('p4-sin-3d');
    alFinal(st, true);
  }

  /* texto en piezas que aparecen de a una (siguen siendo texto real) */
  const enPalabras = (t) => t.split(/\s+/);
  const enOraciones = (t) => (t.match(/[^.!?]+[.!?]*/g) || [t]).map((x) => x.trim());
  function trocear(el, sel, clase, partir) {
    const nodo = el.querySelector(sel);
    if (!nodo || nodo.querySelector(`.${clase}`)) return;
    const partes = partir(nodo.textContent.trim()).filter(Boolean);
    nodo.textContent = '';
    partes.forEach((p, i) => {
      if (i) nodo.append(' ');
      const s = document.createElement('span');
      s.className = clase;
      s.style.setProperty('--i', String(i));
      s.textContent = p;
      nodo.append(s);
    });
  }

  Experiencias.registrar('portadilla-04', {
    montar(el, ctx) {
      const st = {
        el, ctx, materia: null, lienzo: null, listo: false, fallo: false, activa: false, raf: 0, ultimo: 0,
        t: 0, tActivar: null, final: false, paso: 0, giro0: 0, giroFinal: null,
        ajustes: { temp: 0, largo: 0, iter: 0 }, vivo: vivoInicial(),
        datos: null, forma: null, formas: null, medicion: null, espera: 0,
      };
      ctx.st = st;
      el._p4 = st;   // para revisar en la consola

      el.classList.add('p4m');   // no «p4»: es la clase de color de la parte que el motor pone en la lámina
      const fondo = document.createElement('div');
      fondo.className = 'p4-fondo';
      fondo.setAttribute('aria-hidden', 'true');
      const lienzo = document.createElement('canvas');
      lienzo.className = 'p4-lienzo';
      lienzo.setAttribute('aria-hidden', 'true');
      const velo = document.createElement('div');
      velo.className = 'p4-velo';
      velo.setAttribute('aria-hidden', 'true');
      /* respaldo (sin WebGL y en «Todas las láminas»): la misma imagen tenue de la lámina original */
      const orig = ctx.slide.querySelector('.vista-original .fondo-img');
      const nodos = [fondo, lienzo, velo];
      if (orig) {
        const img = document.createElement('img');
        img.className = 'fondo-img tenue p4-respaldo';
        img.src = orig.getAttribute('src');
        img.alt = '';
        nodos.unshift(img);
      }
      el.prepend(...nodos);
      st.lienzo = lienzo;
      el.insertAdjacentHTML('beforeend', `
        <p class="p4-pista" aria-hidden="true">Haz clic o presiona <kbd>Enter</kbd> para generar</p>
        <p class="p4-metafora">Metáfora visual</p>
        <div class="p4-mando solo-web" role="group" aria-label="Apertura">
          <button type="button" class="p4-btn p4-repetir" title="Repetir la apertura (A)"><span aria-hidden="true">↺</span> Repetir <kbd>A</kbd></button>
          <button type="button" class="p4-btn p4-saltar" title="Saltar al final (S)">Saltar <span aria-hidden="true">»</span> <kbd>S</kbd></button>
        </div>
        <div class="p4-ajustes solo-web" role="group" aria-label="Ajustes de la materia">
          <button type="button" class="p4-btn p4-aj" data-aj="temp" title="Temperatura: dispersión y variabilidad (1)"><span class="p4-aj-n">Temperatura</span><span class="p4-aj-v">baja</span><kbd>1</kbd></button>
          <button type="button" class="p4-btn p4-aj" data-aj="largo" title="Longitud: extensión de la estructura (2)"><span class="p4-aj-n">Longitud</span><span class="p4-aj-v">corta</span><kbd>2</kbd></button>
          <button type="button" class="p4-btn p4-aj" data-aj="iter" title="Iteración: una configuración nueva (3, Enter o clic)"><span aria-hidden="true">↻</span><span class="p4-aj-n">Iteración</span><kbd>3</kbd></button>
        </div>`);
      pintarAjustes(st);
      trocear(el, '.p4-titulo', 'p4-pal', enPalabras);
      trocear(el, '.p4-frase', 'p4-ora', enOraciones);

      el.addEventListener('click', (e) => { if (!e.target.closest('button, a')) accion(st); });
      const boton = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', (e) => {
        fn(st, b);
        if (e.detail > 0) e.currentTarget.blur();   // con el mouse, el foco vuelve a la lámina (espacio y Enter)
      }));
      boton('.p4-saltar', saltar);
      boton('.p4-repetir', repetir);
      boton('.p4-aj', (s, b) => ajustar(s, b.dataset.aj));
      window.addEventListener('resize', () => {
        if (!st.activa || !st.listo || st.fallo) return;
        st.materia.medir();
        if (!st.raf) st.materia.dibujar();
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => medirMando(st));

      if (ctx.reducido()) alFinal(st, true);

      try {
        st.datos = crearDatos(N, SEMILLA);
        st.forma = new Float32Array(N * 3);
        st.formas = {
          anillo: formaAnillo(st.datos, new Float32Array(N * 3)),
          cinta: formaCinta(st.datos, new Float32Array(N * 3)),
          galaxia: formaGalaxia(st.datos, new Float32Array(N * 3)),
          esfera: formaAjustes(st.datos, 0, 0, new Float32Array(N * 3)),
        };
      } catch (err) { sinMateria(st, err); return; }

      lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sinMateria(st, 'se perdió el contexto WebGL'); });
      /* si en 8 s la materia no está lista (red lenta, GPU ocupada), queda la portadilla final sin ella */
      st.espera = setTimeout(() => { if (!st.listo) sinMateria(st, 'la materia 3D no estuvo lista a tiempo'); }, 8000);
      crearMateria(lienzo, st.datos).then((materia) => {
        clearTimeout(st.espera);
        if (st.fallo) { materia.destruir(); return; }
        st.materia = materia;
        materia.cinta(...CINTA);
        formaAjustes(st.datos, 3, 2, st.forma);
        formaAjustes(st.datos, 1, 1, st.forma);
        materia.fijarForma(st.formas.esfera);
        materia.U.uAparece.value = 0;
        materia.pose(Object.assign({}, HEROE));
        st.listo = true;
        if (st.final) pintarFinal(st); else materia.dibujar();
        arrancar(st);
      }).catch((err) => sinMateria(st, err));
    },

    entrar(el, ctx) {
      const st = ctx.st;
      if (!st) return;
      st.activa = true;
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
      if (k === '1' || k === '2' || k === '3') {
        if (st.final) ajustar(st, k === '1' ? 'temp' : k === '2' ? 'largo' : 'iter');
        return true;
      }
      return false;
    },
  });
})();
