/* =====================================================================
   EXPERIENCIA · La apariencia de verdad (tema 4, portadilla «Validación de resultados»)
   Apertura de unos 10 segundos. Un cubo de cristal, suspendido sobre un vértice, gira
   despacio bajo luz de estudio: se ve perfecto. Al activar (clic o Enter; si nadie toca
   nada, solo a los 3 s) baja un anillo de escáner y su plano de luz recorre el cristal:
   deja ver la red interna capa por capa y, en ella, cuatro defectos que estaban ocultos.
   Cada uno se rotula con un error del tema: alucinación (un nodo de más, sin enlaces),
   sesgo (un bloque inclinado), desactualización (un nodo que quedó atrás) y «no sigue el
   texto» (falta un nodo del plano). La cámara se acerca, el cristal queda a la derecha y
   emergen el número, el rótulo, el título y la frase. El final queda quieto.
   El cursor es un visor de rayos X: antes y durante el escaneo deja ver por dentro lo
   que el cristal esconde, y si pasa por un defecto, lo encuentra.
   Teclas en la lámina: Enter escanea · S salta al final · A repite.
   Three.js se carga con import dinámico (js/vendor/three.module.js), como en la portadilla 01.
   Para revisar en la consola: el elemento .vista-exp guarda el estado en _p05.
   ===================================================================== */
(function () {
  'use strict';

  if (!window.Experiencias) return;

  const ANCHO = 1280;
  const ALTO = 720;

  /* ---------- Utilidades (las mismas de js/exp-apertura.js) ---------- */
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const tramo = (u, a, b) => sat((u - a) / (b - a));
  const suave = (t) => { const x = sat(t); return x * x * (3 - 2 * x); };
  const curva = (t) => { const x = sat(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const frena = (t) => { const x = sat(t); return 1 - Math.pow(1 - x, 3); };
  const mezcla = (a, b, t) => a + (b - a) * t;

  /* colores de marca.css («--ce-rgb: 61,155,233» → [0.24, 0.61, 0.91]) */
  function colorMarca(nombre) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(`--${nombre}-rgb`);
    const p = v.split(',').map((x) => Number(x.trim()) / 255);
    return p.length === 3 && p.every((x) => Number.isFinite(x)) ? p : [1, 1, 1];
  }
  const vec3GLSL = (v) => `vec3(${v.map((x) => x.toFixed(5)).join(', ')})`;

  /* =====================================================================
     1 · EL CRISTAL Y SU RED
     Coordenadas locales: cubo [-0,5; 0,5]³. La diagonal (1,1,1) queda vertical:
     la altura en el mundo de un punto local p es (p.x + p.y + p.z) / √3.
     ===================================================================== */
  const H = 0.5;                       // media arista del cubo
  const NRED = 5;                      // nodos por arista de la red
  const PASO = 0.21;                   // distancia entre nodos
  const C0 = (NRED - 1) / 2;
  const R3 = Math.sqrt(3);
  const Y_ARRIBA = 1.0;                // el plano de luz parte sobre el vértice de arriba (0,866)…
  const Y_ABAJO = -1.0;                // …y termina bajo el de abajo
  const R_ANILLO = 1.06;               // el cubo llega a 0,816 del eje
  const local = (i, j, k) => [(i - C0) * PASO, (j - C0) * PASO, (k - C0) * PASO];
  const altura = (p) => (p[0] + p[1] + p[2]) / R3;
  const clave = (i, j, k) => `${i},${j},${k}`;

  /* rotación de un punto local en torno a la diagonal vertical (Rodrigues) */
  function girarDiagonal(p, ang) {
    const k = 1 / R3;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const kp = k * (p[0] + p[1] + p[2]);
    const cx = k * (p[2] - p[1]);   // (k × p) con k = (1,1,1)/√3
    const cy = k * (p[0] - p[2]);
    const cz = k * (p[1] - p[0]);
    return [
      p[0] * c + cx * s + k * kp * (1 - c),
      p[1] * c + cy * s + k * kp * (1 - c),
      p[2] * c + cz * s + k * kp * (1 - c),
    ];
  }

  /* Los cuatro defectos (en el orden de la lámina «Cuatro errores que buscas»).
     n: 1 alucinación · 2 sesgo · 3 desactualización · 4 no sigue el texto */
  const DEFECTOS = [
    { id: 'alucinacion', n: 1, celda: [3.5, 1.5, 3.5] },                                      // nodo de más, sin enlaces
    { id: 'sesgo', n: 2, bloque: { i: [2, 3], j: [3, 4], k: [0, 1] }, por: 1, base: 3, eje: 0, inclina: -0.55 },  // una celda inclinada
    { id: 'desactualizacion', n: 3, nodo: [2, 0, 2], atraso: 0.5 },                         // quedó atrás en el giro
    { id: 'nosigue', n: 4, nodo: [0, 2, 0] },                                               // falta: solo queda el plano
  ];

  /* La red: nodos, enlaces y lo que cada defecto agrega o quita */
  function armarRed() {
    const pos = new Map();
    const tipo = new Map();
    for (let i = 0; i < NRED; i += 1) {
      for (let j = 0; j < NRED; j += 1) {
        for (let k = 0; k < NRED; k += 1) { pos.set(clave(i, j, k), local(i, j, k)); tipo.set(clave(i, j, k), 0); }
      }
    }
    const [dA, dS, dD, dN] = DEFECTOS;
    /* sesgo: la celda se inclina (cada capa se corre según su distancia a la base) */
    const b = dS.bloque;
    const corridos = new Set();
    const centroS = [0, 0, 0];
    let nS = 0;
    for (let i = b.i[0]; i <= b.i[1]; i += 1) {
      for (let j = b.j[0]; j <= b.j[1]; j += 1) {
        for (let k = b.k[0]; k <= b.k[1]; k += 1) {
          const c = clave(i, j, k);
          tipo.set(c, 2);
          const sube = Math.abs([i, j, k][dS.por] - dS.base);
          const p = pos.get(c).slice();
          if (sube > 0) {
            p[dS.eje] += sube * dS.inclina * PASO;
            pos.set(c, p);
            corridos.add(c);
          }
          centroS[0] += p[0]; centroS[1] += p[1]; centroS[2] += p[2]; nS += 1;
        }
      }
    }
    centroS[0] /= nS; centroS[1] /= nS; centroS[2] /= nS;
    /* desactualización: el nodo quedó donde estaba antes del giro */
    const cD = clave(...dD.nodo);
    const sitioD = pos.get(cD).slice();
    pos.set(cD, girarDiagonal(sitioD, -dD.atraso));
    tipo.set(cD, 3);
    /* no sigue el texto: el nodo no está */
    const cN = clave(...dN.nodo);
    const sitioN = pos.get(cN).slice();

    const nodos = [];
    pos.forEach((p, c) => { if (c !== cN) nodos.push({ p, tipo: tipo.get(c) }); });
    const enlaces = [];
    const vecinos = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let i = 0; i < NRED; i += 1) {
      for (let j = 0; j < NRED; j += 1) {
        for (let k = 0; k < NRED; k += 1) {
          vecinos.forEach(([a, bb, cc]) => {
            const i2 = i + a; const j2 = j + bb; const k2 = k + cc;
            if (i2 >= NRED || j2 >= NRED || k2 >= NRED) return;
            const c1 = clave(i, j, k);
            const c2 = clave(i2, j2, k2);
            if (c1 === cN || c2 === cN) {
              /* el plano: lo que debía estar (aparece punteado al encontrar el defecto) */
              enlaces.push({ a: c1 === cN ? sitioN : pos.get(c1), b: c2 === cN ? sitioN : pos.get(c2), tipo: 14 });
              return;
            }
            const t1 = tipo.get(c1);
            const t2 = tipo.get(c2);
            let t = 0;
            if (t1 === 3 || t2 === 3) t = 3;
            else if ((t1 === 2 && t2 === 2) || corridos.has(c1) || corridos.has(c2)) t = 2;
            enlaces.push({ a: pos.get(c1), b: pos.get(c2), tipo: t });
          });
        }
      }
    }
    /* desactualización: arco de lo que se quedó atrás hasta donde está ahora (aparece al encontrarlo) */
    const arco = [];
    const pasos = 10;
    for (let s = 0; s < pasos; s += 1) {
      const a0 = -dD.atraso * (1 - s / pasos);
      const a1 = -dD.atraso * (1 - (s + 1) / pasos);
      arco.push({ a: girarDiagonal(sitioD, a0), b: girarDiagonal(sitioD, a1), tipo: 13 });
    }
    const marcas = [
      local(...dA.celda),            // dónde se marca cada defecto
      centroS,
      pos.get(cD),
      sitioN,
    ];
    return { nodos, enlaces: enlaces.concat(arco), sitioD, sitioN, alucinacion: local(...dA.celda), marcas };
  }

  /* ---------- Shaders ---------- */
  const GLSL_COMUN = `
    uniform vec2 uRes; uniform float uPR;
    uniform float uScanY; uniform float uBanda; uniform float uDestello; uniform vec3 uLupa; uniform float uX;
    uniform vec4 uDef; uniform vec4 uDefFl;
    float lupaEn(vec2 f) {
      if (uLupa.z <= 0.0) return 0.0;
      return 1.0 - smoothstep(uLupa.z - 1.5 * uPR, uLupa.z + 0.5 * uPR, length(f - uLupa.xy));
    }
    float pasado(float y) { return smoothstep(uScanY - 0.012, uScanY + 0.012, y); }
    float revela(float y, vec2 f) { return max(max(pasado(y), lupaEn(f)), uX); }
    float destello(float y) { float q = (y - uScanY) / uBanda; return exp(-q * q) * uDestello; }
    float defecto(float n) { return n < 1.5 ? uDef.x : n < 2.5 ? uDef.y : n < 3.5 ? uDef.z : uDef.w; }
    float defectoFl(float n) { return n < 1.5 ? uDefFl.x : n < 2.5 ? uDefFl.y : n < 3.5 ? uDefFl.z : uDefFl.w; }
  `;

  /* Luz de estudio: una tira de luz arriba y adelante (su reflejo barre la cara de arriba mientras el
     cubo gira) y dos tiras de contraluz detrás, que encienden los cantos.
     Es una función de la dirección: el cristal la refleja y la refracta. */
  function glslEntorno(L) {
    const marco = (c) => {
      const C = c.slice();
      const n = Math.hypot(...C);
      C[0] /= n; C[1] /= n; C[2] /= n;
      let u = [C[2], 0, -C[0]];                   // horizontal, perpendicular a C
      const nu = Math.hypot(...u) || 1;
      u = u.map((x) => x / nu);
      const v = [C[1] * u[2] - C[2] * u[1], C[2] * u[0] - C[0] * u[2], C[0] * u[1] - C[1] * u[0]];
      return [C, u, v];
    };
    const luces = [marco(L.principal), marco(L.contraDer), marco(L.contraIzq)];
    const def = (nom, [C, u, v]) => `const vec3 ${nom}C = ${vec3GLSL(C)}; const vec3 ${nom}U = ${vec3GLSL(u)}; const vec3 ${nom}V = ${vec3GLSL(v)};`;
    return `
      uniform vec3 uLuz;
      const vec3 COL_LUZ = ${vec3GLSL(L.colLuz)};
      const vec3 COL_CONTRA = ${vec3GLSL(L.colContra)};
      ${def('LP', luces[0])}
      ${def('LD', luces[1])}
      ${def('LI', luces[2])}
      float caja(vec3 d, vec3 c, vec3 u, vec3 v, vec2 m, float b) {
        float z = dot(d, c);
        if (z <= 0.05) return 0.0;
        vec2 p = vec2(dot(d, u), dot(d, v)) / z;
        vec2 q = abs(p) - m;
        float k = (1.0 - smoothstep(-b, b, q.x)) * (1.0 - smoothstep(-b, b, q.y));
        vec2 r = p / m;
        return k * (1.0 - 0.28 * dot(r, r));
      }
      vec3 entorno(vec3 d) {
        vec3 c = uLuz.x * caja(d, LPC, LPU, LPV, vec2(0.07, 0.55), 0.05) * COL_LUZ * 2.6;
        c += uLuz.y * caja(d, LDC, LDU, LDV, vec2(0.075, 1.1), 0.05) * COL_CONTRA * 1.45;
        c += uLuz.z * caja(d, LIC, LIU, LIV, vec2(0.06, 0.95), 0.05) * COL_CONTRA * 1.05;
        /* cúpula tenue arriba y una línea de horizonte: el estudio no es negro absoluto */
        c += uLuz.x * 0.08 * smoothstep(0.25, 1.0, d.y) * COL_LUZ;
        c += (uLuz.y + uLuz.z) * 0.035 * exp(-d.y * d.y / 0.004) * COL_CONTRA;
        return c;
      }
    `;
  }

  /* Caras del cristal: reflejo (Fresnel), lo que se ve a través (refracción de entrada y salida,
     calculada en el cubo local, con absorción según el camino dentro del vidrio), un resplandor
     interno que crece con el espesor y el bisel de los cantos. Donde ya pasó el escáner, el vidrio
     se aclara y deja cortes. */
  const VERT_CARAS = `
    varying vec3 vW; varying vec3 vNW; varying vec3 vL; varying vec3 vNL;
    void main() {
      vL = position; vNL = normal;
      vec4 w = modelMatrix * vec4(position, 1.0);
      vW = w.xyz;
      vNW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const fragCaras = (entorno) => `
    ${GLSL_COMUN}
    ${entorno}
    uniform vec3 uCamL; uniform mat3 uRotLW; uniform float uRefl; uniform float uRefr; uniform float uBisel; uniform float uCuerpo;
    uniform float uCorteY0; uniform float uCorteDy; uniform float uCortes; uniform vec3 uColCorte; uniform vec3 uColCuerpo;
    varying vec3 vW; varying vec3 vNW; varying vec3 vL; varying vec3 vNL;
    void main() {
      vec3 V = normalize(cameraPosition - vW);
      vec3 N = normalize(vNW);
      float c = clamp(dot(N, V), 0.0, 1.0);
      float F = 0.04 + 0.96 * pow(1.0 - c, 5.0);
      vec3 refl = entorno(reflect(-V, N)) * F;
      vec3 nl = normalize(vNL);
      vec3 dl = normalize(vL - uCamL);
      vec3 T = refract(dl, nl, 1.0 / 1.5);
      vec3 sg = vec3(T.x >= 0.0 ? 1.0 : -1.0, T.y >= 0.0 ? 1.0 : -1.0, T.z >= 0.0 ? 1.0 : -1.0);
      vec3 tt = abs(sg * ${H.toFixed(3)} - vL) / max(abs(T), vec3(1e-4));
      float camino = min(tt.x, min(tt.y, tt.z));
      vec3 nE = tt.x < tt.y ? (tt.x < tt.z ? vec3(sg.x, 0.0, 0.0) : vec3(0.0, 0.0, sg.z))
                            : (tt.y < tt.z ? vec3(0.0, sg.y, 0.0) : vec3(0.0, 0.0, sg.z));
      vec3 T2 = refract(T, -nE, 1.5);
      float tir = dot(T2, T2) < 1e-6 ? 1.0 : 0.0;
      if (tir > 0.5) T2 = reflect(T, -nE);
      vec3 refr = entorno(uRotLW * T2) * (1.0 - F) * mix(1.0, 0.5, tir) * exp(-camino * 1.5);
      /* resplandor interno: más vidrio, más luz dispersa (da volumen al cubo) */
      float espesor = 1.0 - exp(-camino * 1.7);
      vec3 cuerpo = uColCuerpo * espesor * (0.55 * uLuz.x + 0.25 * (uLuz.y + uLuz.z)) * (0.55 + 0.45 * (1.0 - c));
      /* bisel: los cantos del cubo atrapan la luz (distancia al borde más cercano de esta cara) */
      vec3 ap = abs(vL);
      vec3 hasta = vec3(${H.toFixed(3)}) - ap + step(0.5, abs(nl)) * 9.0;
      float dmin = min(hasta.x, min(hasta.y, hasta.z));
      vec3 nAdy = hasta.x <= dmin + 1e-5 ? vec3(sign(vL.x), 0.0, 0.0) : hasta.y <= dmin + 1e-5 ? vec3(0.0, sign(vL.y), 0.0) : vec3(0.0, 0.0, sign(vL.z));
      vec3 nb = normalize(uRotLW * normalize(nl + nAdy));
      vec3 eb = entorno(reflect(-V, nb));
      float bisel = exp(-dmin / 0.016) * (0.22 + 1.9 * dot(eb, vec3(0.3, 0.5, 0.2))) + exp(-dmin / 0.06) * 0.1;
      float x = revela(vW.y, gl_FragCoord.xy);
      vec3 col = refl * uRefl * mix(1.0, 0.45, x) + refr * uRefr * mix(1.0, 0.12, x) + cuerpo * uCuerpo * mix(1.0, 0.25, x);
      col += mix(uColCuerpo, vec3(1.0), 0.45) * bisel * uBisel * mix(1.0, 0.6, x);
      /* cortes del escáner: líneas de igual altura que se apagan al alejarse del plano de luz */
      float q = (vW.y - uCorteY0) / uCorteDy;
      float dpx = min(fract(q), 1.0 - fract(q)) / max(fwidth(q), 1e-5);
      float linea = 1.0 - smoothstep(0.35 * uPR, 1.15 * uPR, dpx);
      float estela = pasado(vW.y) * exp(-max(vW.y - uScanY, 0.0) / 0.5) * uCortes;
      col += uColCorte * linea * estela * 0.55;
      col += uColCorte * destello(vW.y) * 0.05;
      float a = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
      gl_FragColor = vec4(col, a);
    }`;

  /* Trazos con grosor real (cuadriláteros en pantalla), con halo opcional y raya discontinua */
  const VERT_TRAZOS = `
    uniform vec2 uRes; uniform float uPR; uniform float uCerca; uniform float uLejos;
    attribute vec3 aFin; attribute float aLado; attribute float aExt; attribute float aAlfa; attribute vec3 aColor;
    attribute float aAncho; attribute float aHalo; attribute float aRaya; attribute float aTipo; attribute float aOrden;
    attribute vec3 aN1; attribute vec3 aN2;
    varying float vAlfa; varying vec3 vColor; varying float vDist; varying float vMedio; varying float vHalo;
    varying vec3 vW; varying float vS; varying float vRaya; varying float vNiebla; varying float vTipo; varying float vOrden;
    varying vec3 vN1; varying vec3 vN2;
    void main() {
      vec4 wA = modelMatrix * vec4(position, 1.0);
      vec4 wB = modelMatrix * vec4(aFin, 1.0);
      vec4 mA = viewMatrix * wA;
      vec4 mB = viewMatrix * wB;
      vec4 cA = projectionMatrix * mA;
      vec4 cB = projectionMatrix * mB;
      vec2 d = (cB.xy / cB.w - cA.xy / cA.w) * uRes * 0.5;
      float l = length(d);
      d = l > 0.0001 ? d / l : vec2(1.0, 0.0);
      float medio = max(aAncho * uPR * 0.5, 0.5);
      float halo = aHalo * uPR;
      float borde = medio + 1.0 + halo * 2.2;
      vec4 c = aExt < 0.5 ? cA : cB;
      c.xy += vec2(-d.y, d.x) * aLado * borde / (uRes * 0.5) * c.w;
      gl_Position = c;
      vW = aExt < 0.5 ? wA.xyz : wB.xyz;
      float z = max(-(aExt < 0.5 ? mA.z : mB.z), 0.01);
      vNiebla = clamp((uLejos - z) / max(uLejos - uCerca, 0.001), 0.0, 1.0);
      vAlfa = aAlfa; vColor = aColor; vDist = aLado * borde; vMedio = medio; vHalo = halo;
      vS = aExt * l / uPR; vRaya = aRaya; vTipo = aTipo; vOrden = aOrden;
      vN1 = mat3(modelMatrix) * aN1; vN2 = mat3(modelMatrix) * aN2;
    }`;
  const PERFIL = `
    float perfil() {
      float d = abs(vDist);
      float nucleo = clamp(vMedio + 0.5 - d, 0.0, 1.0) * min(1.0, vMedio * 2.0);
      float halo = vHalo > 0.0 ? exp(-d * d / (vHalo * vHalo)) * 0.42 : 0.0;
      return nucleo + halo;
    }
    float raya() {
      if (vRaya <= 0.0) return 1.0;
      float f = fract(vS / vRaya);
      return smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.5, 0.58, f));
    }`;
  const VARS_TRAZOS = `
    varying float vAlfa; varying vec3 vColor; varying float vDist; varying float vMedio; varying float vHalo;
    varying vec3 vW; varying float vS; varying float vRaya; varying float vNiebla; varying float vTipo; varying float vOrden;
    varying vec3 vN1; varying vec3 vN2;`;

  /* aristas del cubo: brillan cuando el bisel refleja una luz; las de atrás, tenues */
  const fragAristas = (entorno) => `
    ${GLSL_COMUN}
    ${entorno}
    ${VARS_TRAZOS}
    uniform float uOpac;
    ${PERFIL}
    void main() {
      vec3 V = normalize(cameraPosition - vW);
      vec3 n1 = normalize(vN1); vec3 n2 = normalize(vN2);
      float frente = (dot(n1, V) > 0.0 || dot(n2, V) > 0.0) ? 1.0 : 0.34;
      vec3 e = entorno(reflect(-V, normalize(n1 + n2)));
      float brillo = dot(e, vec3(0.3, 0.5, 0.2));
      float x = revela(vW.y, gl_FragCoord.xy);            // con rayos X, los cantos brillan menos
      float k = (0.24 + 1.3 * brillo * mix(1.0, 0.4, x)) * frente * uOpac * vAlfa;
      vec3 col = mix(vColor, vec3(1.0), clamp(brillo * 0.8, 0.0, 0.85));
      float a = min(1.0, perfil() * k);
      if (a <= 0.002) discard;
      gl_FragColor = vec4(col * a, a);
    }`;

  /* enlaces de la red: solo donde el escáner (o el visor) ya pasó */
  const FRAG_ENLACES = `
    ${GLSL_COMUN}
    ${VARS_TRAZOS}
    uniform vec3 uFr; uniform float uOpac;
    ${PERFIL}
    void main() {
      float n = mod(vTipo, 10.0);
      float solo = step(9.5, vTipo);
      float m = n > 0.5 ? defecto(n) : 0.0;
      float mf = n > 0.5 ? defectoFl(n) : 0.0;
      float x = max(revela(vW.y, gl_FragCoord.xy), m);   // un defecto encontrado ya no se esconde
      if (x <= 0.002) discard;
      float fl = destello(vW.y);
      vec3 col = mix(vColor, uFr, m);
      col = mix(col, vec3(1.0), clamp(fl * 0.4 + mf * 0.5, 0.0, 1.0));
      float a = perfil() * raya() * vAlfa * x * mix(0.34, 1.0, vNiebla) * uOpac;
      a *= (1.0 + fl * 0.5) * (1.0 + m * 0.6 + mf * 1.2);
      a *= mix(1.0, m, solo);
      a = min(a, 1.0);
      if (a <= 0.002) discard;
      gl_FragColor = vec4(col * a, a);
    }`;

  /* instrumento: anillo, marcas, plano de luz cortado sobre el cristal */
  const FRAG_INSTRUMENTO = `
    ${VARS_TRAZOS}
    uniform float uOpac; uniform float uAvance;
    ${PERFIL}
    void main() {
      float dibujo = 1.0 - smoothstep(uAvance - 0.02, uAvance, vOrden);
      float a = min(1.0, perfil() * raya() * vAlfa * uOpac * dibujo * mix(0.45, 1.0, vNiebla));
      if (a <= 0.002) discard;
      gl_FragColor = vec4(vColor * a, a);
    }`;

  /* Nodos: disco nítido, anillo (lleno o discontinuo) y halo */
  const VERT_NODOS = `
    ${GLSL_COMUN}
    uniform float uCerca; uniform float uLejos; uniform float uMaxPx;
    attribute float aTam; attribute float aNucleo; attribute float aAnillo; attribute float aRaya; attribute float aHalo;
    attribute float aAlfa; attribute float aTipo; attribute vec3 aColor;
    varying float vAlfa; varying float vTipo; varying float vY; varying float vNiebla; varying float vR;
    varying float vNucleo; varying float vAnillo; varying float vRaya; varying float vHalo; varying vec3 vColor;
    varying float vM; varying float vMf; varying float vFl;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vec4 mv = viewMatrix * w;
      gl_Position = projectionMatrix * mv;
      float z = max(-mv.z, 0.01);
      vNiebla = clamp((uLejos - z) / max(uLejos - uCerca, 0.001), 0.0, 1.0);
      vY = w.y;
      float n = mod(aTipo, 10.0);
      vM = n > 0.5 ? defecto(n) : 0.0;
      vMf = n > 0.5 ? defectoFl(n) : 0.0;
      vFl = destello(w.y);
      float crece = 1.0 + 0.45 * vFl + 0.7 * vMf;
      vR = min(uMaxPx, aTam * uPR * crece) * 0.5;
      gl_PointSize = vR * 2.0;
      vNucleo = aNucleo * uPR * crece; vAnillo = aAnillo * uPR; vRaya = aRaya; vHalo = aHalo * uPR * crece;
      vAlfa = aAlfa; vTipo = aTipo; vColor = aColor;
    }`;
  const FRAG_NODOS = `
    ${GLSL_COMUN}
    uniform vec3 uFr; uniform float uOpac;
    varying float vAlfa; varying float vTipo; varying float vY; varying float vNiebla; varying float vR;
    varying float vNucleo; varying float vAnillo; varying float vRaya; varying float vHalo; varying vec3 vColor;
    varying float vM; varying float vMf; varying float vFl;
    void main() {
      float x = max(revela(vY, gl_FragCoord.xy), vM);   // un defecto encontrado ya no se esconde
      if (x <= 0.002) discard;
      vec2 c = gl_PointCoord * 2.0 - 1.0;
      float d = length(c) * vR;
      float solo = step(9.5, vTipo);
      float a = 0.0;
      if (vNucleo > 0.0) a += clamp(vNucleo - d + 0.5, 0.0, 1.0);
      if (vAnillo > 0.0) {
        float w = 0.7 * uPR;
        float r = clamp(w - abs(d - vAnillo) + 0.5, 0.0, 1.0);
        if (vRaya > 0.0) {
          float t = fract((atan(c.y, c.x) / 6.2831853 + 0.5) * vRaya);
          r *= smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.5, 0.56, t));
        }
        a += r;
      }
      if (vHalo > 0.0) a += exp(-d * d / (vHalo * vHalo)) * 0.5;
      vec3 col = mix(vColor, uFr, vM);
      col = mix(col, vec3(1.0), clamp(vFl * 0.8 + vMf * 0.6, 0.0, 1.0) * (1.0 - solo * 0.5));
      a *= vAlfa * x * mix(0.38, 1.0, vNiebla) * uOpac * (1.0 + vFl * 1.4 + vMf * 0.8);
      a *= mix(1.0, vM, solo);
      a = min(a, 1.0);
      if (a <= 0.002) discard;
      gl_FragColor = vec4(col * a, a);
    }`;

  /* Lámina de luz del escáner: un disco tenue en el plano del anillo */
  const VERT_PLANO = `
    varying vec2 vP;
    void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const FRAG_PLANO = `
    uniform float uOpac; uniform vec3 uColor;
    varying vec2 vP;
    void main() {
      float r = length(vP);
      float a = (0.028 * (1.0 - smoothstep(0.3, 1.0, r)) + 0.05 * exp(-pow((r - 0.985) / 0.025, 2.0))) * uOpac;
      gl_FragColor = vec4(uColor * a, a);
    }`;

  /* Un lote de trazos (4 vértices por trazo) */
  function crearTrazos(THREE, max, material) {
    const nv = max * 4;
    const geo = new THREE.BufferGeometry();
    const arr = {
      position: new Float32Array(nv * 3), aFin: new Float32Array(nv * 3), aLado: new Float32Array(nv), aExt: new Float32Array(nv),
      aAlfa: new Float32Array(nv), aColor: new Float32Array(nv * 3), aAncho: new Float32Array(nv), aHalo: new Float32Array(nv),
      aRaya: new Float32Array(nv), aTipo: new Float32Array(nv), aOrden: new Float32Array(nv),
      aN1: new Float32Array(nv * 3), aN2: new Float32Array(nv * 3),
    };
    const idx = new (nv > 65000 ? Uint32Array : Uint16Array)(max * 6);
    for (let s = 0; s < max; s += 1) {
      const v = s * 4;
      arr.aLado[v] = -1; arr.aLado[v + 1] = 1; arr.aLado[v + 2] = -1; arr.aLado[v + 3] = 1;
      arr.aExt[v + 2] = 1; arr.aExt[v + 3] = 1;
      idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], s * 6);
    }
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const dim = { position: 3, aFin: 3, aColor: 3, aN1: 3, aN2: 3 };
    Object.keys(arr).forEach((k) => geo.setAttribute(k, new THREE.BufferAttribute(arr[k], dim[k] || 1).setUsage(THREE.DynamicDrawUsage)));
    geo.setDrawRange(0, 0);
    const malla = new THREE.Mesh(geo, material);
    malla.frustumCulled = false;
    let n = 0;
    return {
      malla,
      geo,
      /* o: { a, b, alfa, color, ancho, halo, raya, tipo, orden, n1, n2 } */
      poner(s, o) {
        const v = s * 4;
        for (let q = 0; q < 4; q += 1) {
          const j = (v + q) * 3;
          arr.position[j] = o.a[0]; arr.position[j + 1] = o.a[1]; arr.position[j + 2] = o.a[2];
          arr.aFin[j] = o.b[0]; arr.aFin[j + 1] = o.b[1]; arr.aFin[j + 2] = o.b[2];
          const c = o.color;
          arr.aColor[j] = c[0]; arr.aColor[j + 1] = c[1]; arr.aColor[j + 2] = c[2];
          const n1 = o.n1 || [0, 0, 0];
          const n2 = o.n2 || [0, 0, 0];
          arr.aN1[j] = n1[0]; arr.aN1[j + 1] = n1[1]; arr.aN1[j + 2] = n1[2];
          arr.aN2[j] = n2[0]; arr.aN2[j + 1] = n2[1]; arr.aN2[j + 2] = n2[2];
          arr.aAlfa[v + q] = o.alfa == null ? 1 : o.alfa;
          arr.aAncho[v + q] = o.ancho || 1.2;
          arr.aHalo[v + q] = o.halo || 0;
          arr.aRaya[v + q] = o.raya || 0;
          arr.aTipo[v + q] = o.tipo || 0;
          arr.aOrden[v + q] = o.orden || 0;
        }
      },
      agregar(o) { this.poner(n, o); n += 1; return n - 1; },
      listo(total) {
        if (total != null) n = total;
        geo.setDrawRange(0, n * 6);
        Object.keys(arr).forEach((k) => { geo.attributes[k].needsUpdate = true; });
      },
    };
  }

  function armarEscena(THREE, canvas) {
    const col = {
      ce: colorMarca('ce'), claro: colorMarca('ce-claro'), fr: colorMarca('fr-claro'),
    };
    const blanco = [0.93, 0.96, 1.0];
    const LUCES = {
      principal: [0.36, 0.8, 0.6],         // tira de luz arriba, adelante y a la derecha
      contraDer: [0.9, 0.12, -0.52],       // tira de contraluz detrás, a la derecha
      contraIzq: [-0.92, 0.06, -0.46],     // y a la izquierda
      colLuz: [0.86, 0.93, 1.0],
      colContra: mezclaColor(col.ce, col.claro, 0.45),
    };
    const entorno = glslEntorno(LUCES);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'default' });
    renderer.setClearColor(0x000000, 0);
    const gl = renderer.getContext();
    const rango = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
    const maxPx = rango && rango[1] ? rango[1] : 64;

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(24, ANCHO / ALTO, 0.1, 60);
    const giro = new THREE.Group();          // giro del tornamesa (eje vertical)
    const cristal = new THREE.Group();       // el cubo con la diagonal (1,1,1) vertical
    cristal.quaternion.setFromUnitVectors(new THREE.Vector3(1, 1, 1).normalize(), new THREE.Vector3(0, 1, 0));
    giro.add(cristal);
    escena.add(giro);

    const comun = {
      uRes: { value: new THREE.Vector2(ANCHO, ALTO) }, uPR: { value: 1 },
      uScanY: { value: 99 }, uBanda: { value: 0.07 }, uDestello: { value: 0 },
      uLupa: { value: new THREE.Vector3(0, 0, 0) }, uX: { value: 0 },
      uDef: { value: new THREE.Vector4(0, 0, 0, 0) }, uDefFl: { value: new THREE.Vector4(0, 0, 0, 0) },
      uLuz: { value: new THREE.Vector3(0, 0, 0) },
      uCerca: { value: 6 }, uLejos: { value: 9 }, uMaxPx: { value: maxPx },
      uFr: { value: new THREE.Vector3(...col.fr) },
    };
    const material = (vs, fs, propios) => new THREE.ShaderMaterial({
      uniforms: Object.assign({}, comun, propios || {}),
      vertexShader: vs,
      fragmentShader: fs,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      premultipliedAlpha: true,
      side: THREE.DoubleSide,        // los trazos son cuadriláteros en pantalla: no se descartan por su cara
    });

    /* caras */
    const matCaras = material(VERT_CARAS, fragCaras(entorno), {
      uCamL: { value: new THREE.Vector3() }, uRotLW: { value: new THREE.Matrix3() },
      uRefl: { value: 3 }, uRefr: { value: 0.5 }, uBisel: { value: 1 }, uCuerpo: { value: 1 },
      uCorteY0: { value: 0 }, uCorteDy: { value: PASO / R3 }, uCortes: { value: 0 },
      uColCorte: { value: new THREE.Vector3(...col.claro) },
      uColCuerpo: { value: new THREE.Vector3(...mezclaColor(col.ce, col.claro, 0.6)) },
    });
    matCaras.side = THREE.FrontSide;
    const caras = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matCaras);
    caras.renderOrder = 2;

    /* aristas */
    const matAristas = material(VERT_TRAZOS, fragAristas(entorno), { uOpac: { value: 1 } });
    const aristas = crearTrazos(THREE, 12, matAristas);
    for (let eje = 0; eje < 3; eje += 1) {
      const b = (eje + 1) % 3;
      const c = (eje + 2) % 3;
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([s1, s2]) => {
        const a = [0, 0, 0]; const z = [0, 0, 0]; const n1 = [0, 0, 0]; const n2 = [0, 0, 0];
        a[eje] = -H; z[eje] = H; a[b] = z[b] = s1 * H; a[c] = z[c] = s2 * H;
        n1[b] = s1; n2[c] = s2;
        aristas.agregar({ a, b: z, color: mezclaColor(col.claro, blanco, 0.35), ancho: 1.25, halo: 2.2, n1, n2 });
      });
    }
    aristas.listo();
    aristas.malla.renderOrder = 3;

    /* red interna */
    const red = armarRed();
    /* la red se mezcla con MAX: cuando una fila queda alineada con la vista, sus enlaces no se suman */
    const conMax = (m) => Object.assign(m, { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    const matEnlaces = conMax(material(VERT_TRAZOS, FRAG_ENLACES, { uOpac: { value: 1 } }));
    const enlaces = crearTrazos(THREE, red.enlaces.length, matEnlaces);
    const colRed = mezclaColor(col.claro, blanco, 0.25);
    red.enlaces.forEach((e) => {
      const plano = e.tipo === 14;
      const arco = e.tipo === 13;
      enlaces.agregar({
        a: e.a, b: e.b, tipo: e.tipo, color: colRed,
        alfa: plano ? 0.95 : arco ? 0.9 : 0.5,
        ancho: plano || arco ? 1.3 : 1.15,
        raya: plano ? 7 : arco ? 5 : 0,
        halo: e.tipo === 2 || e.tipo === 3 ? 0.9 : 0,
      });
    });
    enlaces.listo();
    enlaces.malla.renderOrder = 1;

    /* nodos: la red, el nodo de más (alucinación), el que quedó atrás y las marcas de lo que falta */
    const lista = [];
    red.nodos.forEach((nd) => lista.push({ p: nd.p, tam: nd.tipo === 3 ? 26 : 9, nucleo: nd.tipo === 3 ? 3.4 : 2.3,
      halo: nd.tipo === 3 ? 7 : 0, alfa: 0.95, tipo: nd.tipo, color: colRed }));
    lista.push({ p: red.alucinacion, tam: 30, nucleo: 3.8, halo: 8, alfa: 1, tipo: 1, color: blanco });
    lista.push({ p: red.sitioD, tam: 24, anillo: 6.5, raya: 6, alfa: 1, tipo: 13, color: colRed });
    lista.push({ p: red.sitioN, tam: 28, anillo: 7.5, raya: 7, alfa: 1, tipo: 14, color: colRed });
    const NP = lista.length;
    const gN = new THREE.BufferGeometry();
    const nPos = new Float32Array(NP * 3);
    const nCol = new Float32Array(NP * 3);
    const nAt = { aTam: new Float32Array(NP), aNucleo: new Float32Array(NP), aAnillo: new Float32Array(NP), aRaya: new Float32Array(NP),
      aHalo: new Float32Array(NP), aAlfa: new Float32Array(NP), aTipo: new Float32Array(NP) };
    lista.forEach((o, i) => {
      nPos.set(o.p, i * 3); nCol.set(o.color, i * 3);
      nAt.aTam[i] = o.tam; nAt.aNucleo[i] = o.nucleo || 0; nAt.aAnillo[i] = o.anillo || 0; nAt.aRaya[i] = o.raya || 0;
      nAt.aHalo[i] = o.halo || 0; nAt.aAlfa[i] = o.alfa; nAt.aTipo[i] = o.tipo;
    });
    gN.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
    gN.setAttribute('aColor', new THREE.BufferAttribute(nCol, 3));
    Object.keys(nAt).forEach((k) => gN.setAttribute(k, new THREE.BufferAttribute(nAt[k], 1)));
    const matNodos = conMax(material(VERT_NODOS, FRAG_NODOS, { uOpac: { value: 1 } }));
    const nodos = new THREE.Points(gN, matNodos);
    nodos.frustumCulled = false;
    nodos.renderOrder = 1;

    cristal.add(enlaces.malla, nodos, caras, aristas.malla);

    /* instrumento: anillo con marcas y dos cabezales que giran (como un tomógrafo) */
    const anillo = new THREE.Group();
    escena.add(anillo);
    const matAnillo = material(VERT_TRAZOS, FRAG_INSTRUMENTO, { uOpac: { value: 0 }, uAvance: { value: 0 } });
    const SEG = 120;
    const MARCAS = 24;
    const trAnillo = crearTrazos(THREE, SEG * 2 + MARCAS + 12, matAnillo);
    const colAnillo = mezclaColor(col.claro, blanco, 0.2);
    const enAnillo = (a, r) => [Math.sin(a) * r, 0, Math.cos(a) * r];
    for (let k = 0; k < SEG; k += 1) {
      const a0 = (k / SEG) * Math.PI * 2;
      const a1 = ((k + 1) / SEG) * Math.PI * 2;
      trAnillo.agregar({ a: enAnillo(a0, 1), b: enAnillo(a1, 1), color: colAnillo, ancho: 1.3, halo: 1.6, alfa: 0.75, orden: k / SEG });
      trAnillo.agregar({ a: enAnillo(a0, 1.04), b: enAnillo(a1, 1.04), color: colAnillo, ancho: 0.9, alfa: 0.22, orden: k / SEG });
    }
    for (let k = 0; k < MARCAS; k += 1) {
      const a = (k / MARCAS) * Math.PI * 2;
      trAnillo.agregar({ a: enAnillo(a, 1.04), b: enAnillo(a, k % 6 === 0 ? 1.1 : 1.07), color: colAnillo, ancho: 0.9, alfa: k % 6 === 0 ? 0.4 : 0.22, orden: k / MARCAS });
    }
    /* cabezales: dos arcos cortos y brillantes en lados opuestos (giran, como en un tomógrafo) */
    [0, Math.PI].forEach((a0) => {
      for (let s = 0; s < 5; s += 1) {
        trAnillo.agregar({ a: enAnillo(a0 + s * 0.04, 1), b: enAnillo(a0 + (s + 1) * 0.04, 1), color: blanco, ancho: 2.6, halo: 3.2, alfa: 1 - Math.abs(s - 2) * 0.2, orden: 0 });
      }
    });
    trAnillo.listo();
    trAnillo.malla.renderOrder = 4;
    anillo.add(trAnillo.malla);
    anillo.scale.setScalar(R_ANILLO);
    const matPlano = new THREE.ShaderMaterial({
      uniforms: { uOpac: { value: 0 }, uColor: { value: new THREE.Vector3(...col.claro) } },
      vertexShader: VERT_PLANO, fragmentShader: FRAG_PLANO, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.AdditiveBlending, premultipliedAlpha: true, side: THREE.DoubleSide,
    });
    const plano = new THREE.Mesh(new THREE.CircleGeometry(1, 96), matPlano);
    plano.rotation.x = -Math.PI / 2;
    plano.renderOrder = 0;
    anillo.add(plano);

    /* el corte del plano de luz sobre el cristal (se calcula en cada cuadro) */
    const matCorte = material(VERT_TRAZOS, FRAG_INSTRUMENTO, { uOpac: { value: 0 }, uAvance: { value: 2 } });
    const trCorte = crearTrazos(THREE, 6, matCorte);
    trCorte.malla.renderOrder = 5;
    cristal.add(trCorte.malla);
    const ARISTAS_L = [];
    for (let eje = 0; eje < 3; eje += 1) {
      const b = (eje + 1) % 3;
      const c = (eje + 2) % 3;
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([s1, s2]) => {
        const a = [0, 0, 0]; const z = [0, 0, 0];
        a[eje] = -H; z[eje] = H; a[b] = z[b] = s1 * H; a[c] = z[c] = s2 * H;
        ARISTAS_L.push([a, z]);
      });
    }
    const colCorte = mezclaColor(col.claro, blanco, 0.55);
    function cortar(y) {
      /* puntos donde el plano (x + y + z) / √3 = y corta las aristas, ordenados en torno al eje */
      const pts = [];
      ARISTAS_L.forEach(([a, z]) => {
        const ha = altura(a);
        const hz = altura(z);
        if ((ha - y) * (hz - y) > 0 || ha === hz) return;
        const t = (y - ha) / (hz - ha);
        pts.push([mezcla(a[0], z[0], t), mezcla(a[1], z[1], t), mezcla(a[2], z[2], t)]);
      });
      if (pts.length < 3) { trCorte.listo(0); return; }
      const c = [0, 0, 0];
      pts.forEach((p) => { c[0] += p[0] / pts.length; c[1] += p[1] / pts.length; c[2] += p[2] / pts.length; });
      const u = [1 / Math.SQRT2, -1 / Math.SQRT2, 0];
      const w = [1 / Math.sqrt(6), 1 / Math.sqrt(6), -2 / Math.sqrt(6)];
      pts.sort((p, q) => {
        const ap = Math.atan2((p[0] - c[0]) * w[0] + (p[1] - c[1]) * w[1] + (p[2] - c[2]) * w[2], (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1]);
        const aq = Math.atan2((q[0] - c[0]) * w[0] + (q[1] - c[1]) * w[1] + (q[2] - c[2]) * w[2], (q[0] - c[0]) * u[0] + (q[1] - c[1]) * u[1]);
        return ap - aq;
      });
      const n = Math.min(6, pts.length);
      for (let k = 0; k < n; k += 1) {
        trCorte.poner(k, { a: pts[k], b: pts[(k + 1) % n], color: colCorte, ancho: 2, halo: 3.2, alfa: 1 });
      }
      trCorte.listo(n);
    }

    /* ---------- Estado que fija la experiencia ---------- */
    const est = {
      giro: 0,
      cam: { dist: 7.6, azim: 0, elev: 0.24, sx: 0, sy: 0 },
      luces: [0, 0, 0],
      scanY: 99, destello: 0, cortes: 0, xr: 0,
      anillo: { y: Y_ARRIBA, opac: 0, avance: 0, giro: 0, plano: 0 },
      corte: 0,
      lupa: null,           // { x, y, r } en px del escenario
      def: [0, 0, 0, 0], defFl: [0, 0, 0, 0],
      opacRed: 1, opacCristal: 1,
    };
    let prActual = 0;
    let msCuadro = 0;
    const _v = new THREE.Vector3();
    const _m = new THREE.Matrix4();

    function ponerCamara() {
      const c = est.cam;
      const ce = Math.cos(c.elev);
      camara.position.set(c.dist * ce * Math.sin(c.azim), c.dist * Math.sin(c.elev), c.dist * ce * Math.cos(c.azim));
      camara.up.set(0, 1, 0);
      camara.lookAt(0, 0, 0);
      camara.updateMatrixWorld();
      camara.updateProjectionMatrix();
      camara.projectionMatrix.elements[8] = -c.sx;
      camara.projectionMatrix.elements[9] = -c.sy;
      camara.projectionMatrixInverse.copy(camara.projectionMatrix).invert();
      comun.uCerca.value = c.dist - 0.9;
      comun.uLejos.value = c.dist + 0.9;
    }

    function actualizar() {
      giro.rotation.y = est.giro;
      ponerCamara();
      escena.updateMatrixWorld(true);
      const pr = comun.uPR.value;
      comun.uLuz.value.set(est.luces[0], est.luces[1], est.luces[2]);
      comun.uScanY.value = est.scanY;
      comun.uDestello.value = est.destello;
      comun.uX.value = est.xr;
      comun.uDef.value.set(...est.def);
      comun.uDefFl.value.set(...est.defFl);
      if (est.lupa && est.lupa.r > 0) comun.uLupa.value.set(est.lupa.x * pr, (ALTO - est.lupa.y) * pr, est.lupa.r * pr);
      else comun.uLupa.value.set(0, 0, 0);
      matCaras.uniforms.uCortes.value = est.cortes;
      /* cámara en el espacio local del cubo y la rotación local → mundo */
      _m.copy(cristal.matrixWorld).invert();
      matCaras.uniforms.uCamL.value.copy(camara.position).applyMatrix4(_m);
      matCaras.uniforms.uRotLW.value.setFromMatrix4(cristal.matrixWorld);
      matCaras.uniforms.uRefl.value = 4 * est.opacCristal;
      matCaras.uniforms.uRefr.value = 0.42 * est.opacCristal;
      matCaras.uniforms.uBisel.value = est.opacCristal;
      matCaras.uniforms.uCuerpo.value = 0.24 * est.opacCristal;
      matAristas.uniforms.uOpac.value = est.opacCristal;
      matEnlaces.uniforms.uOpac.value = est.opacRed;
      matNodos.uniforms.uOpac.value = est.opacRed;
      const an = est.anillo;
      anillo.position.y = an.y;
      anillo.rotation.y = an.giro;
      matAnillo.uniforms.uOpac.value = an.opac;
      matAnillo.uniforms.uAvance.value = an.avance;
      matPlano.uniforms.uOpac.value = an.plano;
      matCorte.uniforms.uOpac.value = est.corte;
      if (est.corte > 0.001) cortar(an.y); else trCorte.listo(0);
      plano.visible = an.plano > 0.001;
      anillo.visible = an.opac > 0.001 || an.plano > 0.001;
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

    medir();
    /* se compilan todos los shaders de una vez (compile se salta lo invisible): así el anillo no traba
       el primer cuadro del escaneo */
    anillo.visible = true;
    plano.visible = true;
    renderer.compile(escena, camara);
    actualizar();

    return {
      est,
      marcas: red.marcas,
      alturas: red.marcas.map((p) => altura(p)),
      dibujar,
      medir,
      ms: () => msCuadro,
      /* px del escenario de un punto local del cubo */
      proyectar(p) {
        _v.set(p[0], p[1], p[2]).applyMatrix4(cristal.matrixWorld).project(camara);
        return { x: ((_v.x + 1) / 2) * ANCHO, y: ((1 - _v.y) / 2) * ALTO, z: _v.z };
      },
      actualizar,
      destruir() {
        escena.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        renderer.dispose();
      },
    };
  }

  function mezclaColor(a, b, t) { return [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)]; }

  let promesaThree = null;
  function crearEscena(canvas) {
    promesaThree = promesaThree || import('./vendor/three.module.js');
    return promesaThree.then((THREE) => armarEscena(THREE, canvas));
  }

  /* =====================================================================
     2 · LA APERTURA
     t: segundos desde que se entró a la lámina · u: segundos desde que empezó el escaneo
     ===================================================================== */
  const T_LUZ = [[0.25, 0.95], [0.6, 1.3], [1.0, 2.0]];   // se encienden: contraluz izquierda, derecha y luz principal
  const T_PISTA = 1.5;      // aparece la pista «clic o Enter»
  const T_AUTO = 3.0;       // si nadie toca nada, el escaneo parte solo…
  const T_QUIETO = 2.2;     // …o tantos segundos después del último movimiento del cursor
  const U = {
    anillo0: 0.0, anillo1: 1.0,     // el anillo se dibuja sobre el cristal
    baja0: 0.7, baja1: 3.85,        // el plano de luz recorre el cristal de arriba abajo
    fuera0: 3.8, fuera1: 4.4,       // el anillo se apaga abajo
    cam0: 5.9, cam1: 9.0,           // la cámara se acerca y deja el cristal a la derecha
    etFuera: 6.15,                  // se retiran los rótulos de los errores
    fondo: 6.7, num: 7.2, kicker: 7.5, titulo: 7.75, frase: 8.7,
    fin: 9.8,
  };
  const GIRO = 0.17;                // rad/s del tornamesa
  const GIRO0 = 0.62;               // ángulo cuando el escaneo parte a su hora (t = 3 s)
  const TERCIO = (Math.PI * 2) / 3; // el cubo con su red se ve igual cada 120°
  const HEROE = { dist: 7.7, azim: 0, elev: 0.25, sx: 0, sy: 0.015 };
  const FINAL = { dist: 6.05, azim: -0.5, elev: 0.15, sx: 0.74, sy: -0.02 };
  const LUPA_R = 82;                // radio del visor (px del escenario)
  const CLASES_FINAL = ['ve-fondo', 've-num', 've-kicker', 've-titulo', 've-frase'];
  const CLASES_TODAS = CLASES_FINAL.concat(['ve-pista', 've-escaneo']);

  /* velocidad del giro desde que parte el escaneo: igual, luego más lenta y al final quieta */
  function velGiro(u) {
    if (u < 3.6) return GIRO;
    if (u < 5.2) return mezcla(GIRO, GIRO * 0.35, suave((u - 3.6) / 1.6));
    if (u < U.cam0) return GIRO * 0.35;
    return mezcla(GIRO * 0.35, 0, frena((u - U.cam0) / (U.fin - U.cam0)) ** 0.7);
  }
  /* ángulo acumulado (tabla, para que el final sea siempre el mismo) */
  const TABLA_DT = 0.01;
  const TABLA = (() => {
    const n = Math.ceil((U.fin + 1) / TABLA_DT);
    const t = new Float32Array(n + 1);
    for (let i = 1; i <= n; i += 1) t[i] = t[i - 1] + velGiro((i - 0.5) * TABLA_DT) * TABLA_DT;
    return t;
  })();
  function giroDesde(u) {
    const x = Math.max(0, u) / TABLA_DT;
    const i = Math.min(TABLA.length - 2, Math.floor(x));
    return mezcla(TABLA[i], TABLA[i + 1], Math.min(1, x - i));
  }
  /* altura del plano de luz: entra rápido por la punta, recorre pausado la zona de los defectos y sale.
     Curva cúbica monótona por puntos de paso (u, altura). */
  const PASA = [[U.baja0, Y_ARRIBA], [1.25, 0.5], [3.35, -0.62], [U.baja1, Y_ABAJO]];
  const TANG = PASA.map((k, i) => {
    if (i === 0) return 0;                                       // arranca suave
    const s0 = (k[1] - PASA[i - 1][1]) / (k[0] - PASA[i - 1][0]);
    if (i === PASA.length - 1) return s0;                        // sale sin frenar
    const s1 = (PASA[i + 1][1] - k[1]) / (PASA[i + 1][0] - k[0]);
    return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1);         // media armónica: sin rebotes
  });
  function scanEn(u) {
    if (u <= PASA[0][0]) return PASA[0][1];
    const n = PASA.length - 1;
    if (u >= PASA[n][0]) return PASA[n][1];
    let i = 0;
    while (u > PASA[i + 1][0]) i += 1;
    const [x0, y0] = PASA[i];
    const [x1, y1] = PASA[i + 1];
    const h = x1 - x0;
    const t = (u - x0) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * TANG[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * TANG[i + 1];
  }
  function cuandoPasa(y) {
    for (let u = U.baja0; u <= U.baja1; u += 0.005) if (scanEn(u) <= y) return u;
    return U.baja1;
  }
  const avanceCam = (u) => curva(Math.pow(tramo(u, U.cam0, U.cam1), 0.7));
  function poseEn(u, t) {
    const k = u == null ? 0 : avanceCam(u);
    const p = {};
    Object.keys(HEROE).forEach((c) => { p[c] = mezcla(HEROE[c], FINAL[c], k); });
    /* mientras se leen los errores, la cámara ya se acerca un poco */
    if (u != null) p.dist -= 0.35 * suave(tramo(u, 3.6, U.cam0)) * (1 - k);
    /* respiración mínima de la cámara mientras no llega al final */
    const vivo = 1 - k;
    p.elev += 0.012 * Math.sin(t * 0.42) * vivo;
    p.azim += 0.02 * Math.sin(t * 0.31 + 1.2) * vivo;
    return p;
  }

  function medirMando(st) {
    const alt = st.ctx.slide.querySelector(':scope > .alternar-vista');
    const izq = alt && alt.offsetWidth ? alt.offsetLeft + alt.offsetWidth + 10 : 72;
    st.el.style.setProperty('--p05-izq', `${izq}px`);
  }
  const marcar = (st, clase) => { if (!st.el.classList.contains(clase)) st.el.classList.add(clase); };

  /* ---------- Rótulos de los cuatro errores ---------- */
  function ponerRotulos(st, mostrar) {
    const esc = st.esc;
    const c = esc.proyectar([0, 0, 0]);
    const lados = { izq: [], der: [] };
    st.defs.forEach((d, i) => {
      const p = esc.proyectar(esc.marcas[i]);
      d.px = p.x; d.py = p.y;
      if (!d.lado && d.t != null) d.lado = p.x < c.x ? 'izq' : 'der';
      if (d.lado) lados[d.lado].push(d);
    });
    const SEP = 66;
    Object.keys(lados).forEach((lado) => {
      const l = lados[lado].sort((a, b) => a.py - b.py);
      l.forEach((d, k) => { d.ey = Math.max(120, Math.min(600, d.py)); if (k && d.ey < l[k - 1].ey + SEP) d.ey = l[k - 1].ey + SEP; });
      for (let k = l.length - 1; k >= 0; k -= 1) if (l[k].ey > 600) { l[k].ey = 600; if (k) l[k - 1].ey = Math.min(l[k - 1].ey, 600 - SEP); }
    });
    st.defs.forEach((d) => {
      const vis = mostrar && d.lado && d.t != null;
      d.li.classList.toggle('ve', vis && st.t >= d.tRot);
      d.guia.classList.toggle('ve', vis);
      if (!d.lado) return;
      if (vis) d.tVisto = st.t;
      else if (st.t - d.tVisto > 0.8) return;   // ya se apagó: no hace falta seguir moviéndolo
      const izq = d.lado === 'izq';
      const x0 = izq ? c.x - 268 : c.x + 268;
      d.li.classList.toggle('der', !izq);
      const dx = d.px - (izq ? x0 + 10 : x0 - 10);
      const dy = d.py - d.ey;
      const dist = Math.hypot(dx, dy) || 1;
      const r = 13;
      const xm = izq ? x0 + 34 : x0 - 34;
      const fx = d.px - (dx / dist) * r;
      const fy = d.py - (dy / dist) * r;
      /* solo se escribe en la página lo que cambió */
      const tf = `translate(${(izq ? x0 - 250 : x0).toFixed(1)}px, ${(d.ey - 10).toFixed(1)}px)`;
      const ruta = `M${(izq ? x0 + 10 : x0 - 10).toFixed(1)} ${d.ey.toFixed(1)} L${xm.toFixed(1)} ${d.ey.toFixed(1)} L${fx.toFixed(1)} ${fy.toFixed(1)}`;
      const cx = d.px.toFixed(1);
      const cy = d.py.toFixed(1);
      if (tf !== d.escrito.tf) { d.li.style.transform = tf; d.escrito.tf = tf; }
      if (ruta !== d.escrito.ruta) { d.linea.setAttribute('d', ruta); d.escrito.ruta = ruta; }
      if (cx !== d.escrito.cx || cy !== d.escrito.cy) {
        d.circulo.setAttribute('cx', cx);
        d.circulo.setAttribute('cy', cy);
        d.escrito.cx = cx; d.escrito.cy = cy;
      }
    });
  }

  /* ---------- Estado de la escena en un instante ---------- */
  function componer(st) {
    const esc = st.esc;
    const e = esc.est;
    const t = st.t;
    const u = st.tScan == null ? null : t - st.tScan;
    const fin = st.final;

    /* luces (si el escaneo parte antes de que terminen de encenderse, se apuran) */
    const luz = T_LUZ.map(([a, b]) => (fin ? 1 : Math.max(frena(tramo(t, a, b)), u == null ? 0 : suave(u / 0.6))));
    e.luces = [luz[2], luz[1], luz[0]];   // luz principal, contraluz derecha, contraluz izquierda

    /* giro y cámara */
    if (fin) {
      e.giro = st.giroBase + giroDesde(U.fin + 1);
      Object.assign(e.cam, FINAL);
    } else if (u == null) {
      e.giro = GIRO0 + GIRO * (t - T_AUTO);
      Object.assign(e.cam, poseEn(null, t));
    } else {
      e.giro = st.giroBase + giroDesde(u);
      Object.assign(e.cam, poseEn(u, t));
    }

    /* escáner */
    const an = e.anillo;
    if (fin || u == null) {
      e.scanY = fin ? -99 : 99;
      an.opac = 0; an.plano = 0; e.corte = 0; e.destello = 0; e.cortes = 0;
    } else {
      e.scanY = scanEn(u);
      an.y = Math.max(e.scanY, Y_ABAJO);
      if (u < U.baja0) an.y = Y_ARRIBA + 0.22 * (1 - frena(u / U.baja0));
      an.avance = curva(tramo(u, U.anillo0, U.anillo1)) * 1.02;
      an.opac = suave(u / 0.4) * (1 - suave(tramo(u, U.fuera0, U.fuera1)));
      an.plano = an.opac * tramo(u, U.baja0 - 0.2, U.baja0 + 0.3);
      an.giro = u * 1.4;
      e.corte = an.plano;
      e.destello = an.plano;
      e.cortes = an.plano;
    }

    /* visor de rayos X */
    const conLupa = st.lupaVis;
    e.lupa = conLupa ? { x: st.lupa.x, y: st.lupa.y, r: LUPA_R } : null;

    /* defectos: se marcan al encontrarlos (escáner o visor) */
    st.defs.forEach((d, i) => {
      if (d.t == null) {
        e.def[i] = 0; e.defFl[i] = 0;
        return;
      }
      const dt = fin ? 9 : t - d.t;
      e.def[i] = suave(dt / 0.45);
      e.defFl[i] = dt >= 0 ? Math.exp(-dt / 0.32) * (1 - Math.exp(-dt / 0.04)) : 0;
    });

    /* al final, la red queda a la vista y el cristal un poco más tenue (detrás del título) */
    const k = fin ? 1 : u == null ? 0 : avanceCam(u);
    e.xr = fin ? 1 : 0;
    e.opacRed = mezcla(1, 0.5, k);
    e.opacCristal = mezcla(1, 0.66, k);
  }

  function detectar(st, i, via) {
    const d = st.defs[i];
    if (d.t != null) return;
    d.t = st.t;
    d.via = via;
    d.tRot = st.t + 0.32;
  }

  function avanzar(st, dt) {
    if (!st.final) st.t += dt;
    const t = st.t;
    if (st.tScan == null) {
      if (t >= T_PISTA) marcar(st, 've-pista');
      if (t >= T_AUTO && t - st.tMov >= T_QUIETO) escanear(st);
    }
    const u = st.tScan == null ? null : t - st.tScan;
    if (u != null && !st.final) {
      /* el plano de luz encuentra cada defecto al pasar por su altura */
      st.defs.forEach((d, i) => { if (d.t == null && u >= d.uPasa) detectar(st, i, 'escaner'); });
      if (u >= U.fondo) marcar(st, 've-fondo');
      if (u >= U.num) marcar(st, 've-num');
      if (u >= U.kicker) marcar(st, 've-kicker');
      if (u >= U.titulo) marcar(st, 've-titulo');
      if (u >= U.frase) marcar(st, 've-frase');
      if (u >= U.cam0) st.lupaVis = false;
    }
    actualizarLupa(st);
    componer(st);
    /* visor: si pasa por un defecto, lo encuentra */
    if (st.lupaVis) {
      st.esc.actualizar();
      st.defs.forEach((d, i) => {
        if (d.t != null) return;
        const p = st.esc.proyectar(st.esc.marcas[i]);
        if (Math.hypot(p.x - st.lupa.x, p.y - st.lupa.y) < LUPA_R * 0.72) detectar(st, i, 'visor');
      });
      componer(st);
    }
    st.esc.dibujar();
    const mostrar = !st.final && (u == null || u < U.etFuera);
    ponerRotulos(st, mostrar);
    if (u != null && u >= U.fin && !st.final) alFinal(st, false);
    st.cuadros += 1;
  }

  function actualizarLupa(st) {
    const puede = st.conPuntero && !st.final && !st.ctx.reducido() && (st.tScan == null || st.t - st.tScan < U.cam0);
    st.lupaVis = puede;
    st.el.classList.toggle('p05-con-lupa', puede);
    if (puede) st.visor.style.transform = `translate(${(st.lupa.x - LUPA_R).toFixed(1)}px, ${(st.lupa.y - LUPA_R).toFixed(1)}px)`;
  }

  function escanear(st) {
    if (st.tScan != null || st.final || !st.listo || st.fallo) return;
    st.tScan = st.t;
    /* el cubo y su red se ven iguales cada 120°: se elige la vuelta que deja los defectos donde
       conviene al final (no se nota: antes del escaneo la red no se ve) */
    const ahora = GIRO0 + GIRO * (st.t - T_AUTO);
    const vueltas = st.defs.some((d) => d.t != null) ? 0 : Math.round((ahora - GIRO0) / TERCIO);
    st.giroBase = ahora - vueltas * TERCIO;
    st.el.classList.remove('ve-pista');
    marcar(st, 've-escaneo');
  }

  function alFinal(st, inmediato) {
    const el = st.el;
    if (inmediato) el.classList.add('p05-rapido');
    CLASES_FINAL.forEach((c) => el.classList.add(c));
    el.classList.remove('ve-pista', 'p05-con-lupa');
    el.classList.add('p05-final', 've-escaneo');
    st.final = true;
    st.lupaVis = false;
    if (st.tScan == null) { st.tScan = st.t; st.giroBase = GIRO0; }
    st.defs.forEach((d) => { if (d.t == null) { d.t = st.t; d.tFin = true; } });
    if (st.esc && !st.fallo) {
      componer(st);
      st.esc.dibujar();
      ponerRotulos(st, false);
    }
  }

  function detener(st) {
    if (st.raf) cancelAnimationFrame(st.raf);
    st.raf = 0;
  }

  function iniciarBucle(st) {
    if (st.raf || !st.activa || !st.listo || st.fallo || st.final) return;
    st.ultimo = performance.now();
    const cuadro = (ahora) => {
      st.raf = 0;
      if (!st.activa) return;
      const dt = Math.min(0.05, Math.max(0, (ahora - st.ultimo) / 1000));
      st.ultimo = ahora;
      avanzar(st, dt);
      if (st.final) return;          // portadilla quieta: el bucle se detiene
      st.raf = requestAnimationFrame(cuadro);
    };
    st.raf = requestAnimationFrame(cuadro);
  }

  function arrancar(st) {
    if (!st.listo || st.fallo || !st.activa) return;
    st.esc.medir();
    if (st.ctx.reducido()) { alFinal(st, true); return; }
    if (st.final) { componer(st); st.esc.dibujar(); return; }
    iniciarBucle(st);
  }

  function accion(st) {
    if (!st.listo || st.fallo || st.final || st.ctx.reducido()) return;
    if (st.tScan == null) escanear(st);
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
    el.classList.add('p05-seco');
    el.classList.remove('p05-rapido', 'p05-final', 'p05-con-lupa', ...CLASES_TODAS);
    void el.offsetWidth;   // aplica el estado oculto sin transiciones
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('p05-seco')));
    Object.assign(st, { t: 0, tScan: null, final: false, tMov: -10, giroBase: GIRO0 });
    st.defs.forEach((d) => Object.assign(d, { t: null, tFin: false, lado: null, via: null, tVisto: -9 }));
    if (st.esc && !st.fallo) { componer(st); st.esc.dibujar(); ponerRotulos(st, false); }
    iniciarBucle(st);
  }

  /* Para revisar un instante exacto desde la consola: _p05.ver(6.5) deja la escena como estaría a los
     6,5 s si nadie toca nada (el escaneo parte a los 3 s) y la congela. _p05.repetir() la reanuda. */
  function ver(st, seg) {
    if (!st.listo || st.fallo) return;
    detener(st);
    st.el.classList.add('p05-seco');
    st.el.classList.remove('p05-final', 'p05-rapido', ...CLASES_TODAS);
    Object.assign(st, { t: seg, final: false, tMov: -10, giroBase: GIRO0, tScan: seg >= T_AUTO ? T_AUTO : null });
    const u = st.tScan == null ? null : seg - st.tScan;
    st.defs.forEach((d) => Object.assign(d, { t: u != null && u >= d.uPasa ? st.tScan + d.uPasa : null, tRot: 0, lado: null, tFin: false, tVisto: seg }));
    if (u == null && seg >= T_PISTA) marcar(st, 've-pista');
    if (u != null) {
      marcar(st, 've-escaneo');
      [['ve-fondo', U.fondo], ['ve-num', U.num], ['ve-kicker', U.kicker], ['ve-titulo', U.titulo], ['ve-frase', U.frase]]
        .forEach(([c, v]) => { if (u >= v) marcar(st, c); });
    }
    if (u != null && u >= U.fin) { alFinal(st, true); return; }
    componer(st);
    st.esc.dibujar();
    ponerRotulos(st, u == null || u < U.etFuera);
  }

  /* sin WebGL (o si se pierde el contexto): la portadilla final con la imagen de la lámina original */
  function sinEscena(st, err) {
    if (err) console.warn('La portadilla 05 se muestra sin la escena 3D:', err);
    st.fallo = true;
    detener(st);
    st.lienzo.hidden = true;
    st.el.classList.add('p05-sin-3d');
    alFinal(st, true);
  }

  Experiencias.registrar('portadilla-05', {
    montar(el, ctx) {
      const st = {
        el, ctx, esc: null, lienzo: null, listo: false, fallo: false, activa: false, raf: 0, ultimo: 0,
        t: 0, tScan: null, final: false, giroBase: GIRO0, cuadros: 0,
        conPuntero: false, lupa: { x: ANCHO / 2, y: ALTO / 2 }, lupaVis: false, tMov: -10,
        defs: [],
      };
      ctx.st = st;
      el._p05 = st;   // para revisar en la consola
      st.ver = (seg) => ver(st, seg);
      st.repetir = () => repetir(st);

      el.classList.add('p05');
      const fondo = document.createElement('div');
      fondo.className = 'p05-fondo';
      fondo.setAttribute('aria-hidden', 'true');
      /* la imagen de la lámina original: solo se ve si no hay 3D */
      const img = ctx.slide.querySelector('.vista-original .fondo-img');
      const foto = document.createElement('img');
      foto.className = 'p05-foto';
      foto.alt = '';
      foto.setAttribute('aria-hidden', 'true');
      foto.decoding = 'async';
      if (img) foto.src = img.getAttribute('src');
      const lienzo = document.createElement('canvas');
      lienzo.className = 'p05-lienzo';
      lienzo.setAttribute('aria-hidden', 'true');
      const velo = document.createElement('div');
      velo.className = 'p05-velo';
      velo.setAttribute('aria-hidden', 'true');
      const NS = 'http://www.w3.org/2000/svg';
      const guias = document.createElementNS(NS, 'svg');
      guias.setAttribute('class', 'p05-guias');
      guias.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
      guias.setAttribute('aria-hidden', 'true');
      const visor = document.createElement('div');
      visor.className = 'p05-visor';
      visor.setAttribute('aria-hidden', 'true');
      el.prepend(fondo, foto, lienzo, velo, guias);
      el.append(visor);
      st.lienzo = lienzo;
      st.visor = visor;

      /* rótulos: los textos vienen del HTML (lista .p05-tipos) */
      const items = Array.from(el.querySelectorAll('.p05-tipos > li'));
      DEFECTOS.forEach((def, i) => {
        const li = items.find((x) => x.dataset.tipo === def.id) || items[i];
        if (li) li.classList.add('p05-et');
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'p05-guia');
        const linea = document.createElementNS(NS, 'path');
        linea.setAttribute('pathLength', '1');
        const circulo = document.createElementNS(NS, 'circle');
        circulo.setAttribute('r', '13');
        circulo.setAttribute('pathLength', '1');
        g.append(linea, circulo);
        guias.append(g);
        st.defs.push({ id: def.id, li: li || document.createElement('li'), guia: g, linea, circulo, t: null, tRot: 0, tFin: false, lado: null,
          uPasa: 0, tVisto: -9, escrito: {} });
      });

      el.insertAdjacentHTML('beforeend', `
        <p class="p05-pista" aria-hidden="true">Haz clic o presiona <kbd>Enter</kbd> para escanear el cristal</p>
        <div class="p05-mando solo-web" role="group" aria-label="Apertura">
          <button type="button" class="p05-btn p05-repetir" title="Repetir la apertura (A)"><span aria-hidden="true">↺</span> Repetir <kbd>A</kbd></button>
          <button type="button" class="p05-btn p05-saltar" title="Saltar al final (S)">Saltar <span aria-hidden="true">»</span> <kbd>S</kbd></button>
        </div>`);

      /* el título aparece palabra por palabra (sigue siendo texto real) */
      const h1 = el.querySelector('.p05-titulo');
      if (h1 && !h1.querySelector('.p05-pal')) {
        const palabras = h1.textContent.trim().split(/\s+/);
        h1.textContent = '';
        palabras.forEach((p, i) => {
          if (i) h1.append(' ');
          const s = document.createElement('span');
          s.className = 'p05-pal';
          s.style.setProperty('--i', String(i));
          s.textContent = p;
          h1.append(s);
        });
      }

      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        st.lupa = { x: ((e.clientX - r.left) / r.width) * ANCHO, y: ((e.clientY - r.top) / r.height) * ALTO };
        st.conPuntero = !e.target.closest('button, a');
        st.tMov = st.t;
        if (st.activa && st.listo && !st.raf && !st.final) iniciarBucle(st);
      });
      el.addEventListener('pointerleave', () => { st.conPuntero = false; });
      el.addEventListener('click', (e) => { if (!e.target.closest('button, a')) accion(st); });
      const boton = (sel, fn) => el.querySelector(sel).addEventListener('click', (e) => {
        fn(st);
        if (e.detail > 0) e.currentTarget.blur();
      });
      boton('.p05-saltar', saltar);
      boton('.p05-repetir', repetir);
      window.addEventListener('resize', () => {
        if (!st.activa || !st.listo || st.fallo) return;
        st.esc.medir();
        if (!st.raf) { componer(st); st.esc.dibujar(); }
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => medirMando(st));

      if (ctx.reducido()) alFinal(st, true);

      crearEscena(lienzo).then((esc) => {
        st.esc = esc;
        st.defs.forEach((d, i) => { d.uPasa = cuandoPasa(esc.alturas[i]); });
        lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sinEscena(st, 'se perdió el contexto WebGL'); });
        st.listo = true;
        componer(st);
        esc.dibujar();
        if (st.final) ponerRotulos(st, false);
        arrancar(st);
      }).catch((err) => sinEscena(st, err));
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
      return false;
    },
  });
})();
