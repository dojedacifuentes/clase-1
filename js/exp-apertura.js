/* =====================================================================
   EXPERIENCIA · El despertar (tema 1, portadilla «Tema 1 · Fundamentos de IA generativa»)
   Apertura de unos 12 segundos: oscuridad, una chispa de luz que sigue al cursor,
   un clic (o Enter) hace nacer más partículas, se ordenan en una red de capas en 3D
   que gira despacio, la recorren pulsos de luz que terminan en un nodo fucsia (la
   palabra elegida) y emergen el título y una pregunta. Si nadie toca nada, la red
   despierta sola a los 3 s y la portadilla queda armada a los ~12 s, ya quieta.
   Teclas en la lámina: Enter despierta la red (después, envía una señal) ·
   S salta al final · A repite. Las flechas y el espacio siguen siendo del motor.

   LA RED ES REUTILIZABLE (por ejemplo, en «¿Cómo funciona?»). Este archivo deja
   window.RedNeuronal3D; Three.js se carga con import dinámico la primera vez:

     const red = await RedNeuronal3D.crear(canvas, { semilla: 2611 });
     red.fijar({ u: Infinity,                       // red ya formada (null = sin nacer)
                 pose: { x: 0, y: 0, z: 0, escala: 1.2, rotY: -0.5, rotX: 0.22, giro: 0 },
                 opac: { nodos: 1, aristas: 1, guias: 1, pulsos: 1 } });
     red.resaltar(red.salidas[2]);                  // un nodo de salida en fucsia
     red.onda({ destino: red.salidas[2] });          // pulsos que convergen en esa salida
     red.paso(dt);                                  // avanza el reloj y dibuja (en tu bucle)
     red.proyectar(i);                              // {x, y} del nodo i en px del escenario
     red.medir();                                   // tras cambiar el tamaño de la ventana
     red.destruir();

   Con la misma semilla y las mismas capas la red es idéntica en las dos láminas.
   El canvas va a 1280 × 720 (todo el escenario) y es transparente.
   ===================================================================== */
(function () {
  'use strict';

  const ANCHO = 1280;
  const ALTO = 720;
  const CAM_Z = 14;
  const SEMILLA = 2611;

  /* ---------- Utilidades ---------- */
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const tramo = (u, a, b) => sat((u - a) / (b - a));
  const suave = (t) => { const x = sat(t); return x * x * (3 - 2 * x); };
  const curva = (t) => { const x = sat(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const frena = (t) => { const x = sat(t); return 1 - Math.pow(1 - x, 3); };
  const mezcla = (a, b, t) => a + (b - a) * t;
  const mezcla3 = (a, b, t) => [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)];

  /* números al azar repetibles (mulberry32): la misma semilla da la misma red */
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

  /* colores de marca.css («--ce-rgb: 61,155,233» → [0.24, 0.61, 0.91]) */
  function colorMarca(nombre) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(`--${nombre}-rgb`);
    const p = v.split(',').map((x) => Number(x.trim()) / 255);
    return p.length === 3 && p.every((x) => Number.isFinite(x)) ? p : [1, 1, 1];
  }

  /* =====================================================================
     1 · LA RED (módulo reutilizable)
     ===================================================================== */
  const PREDET = {
    semilla: SEMILLA,
    capas: [8, 14, 18, 14, 8, 4],              // nodos por capa: entrada … salida (4 palabras posibles)
    radios: [0.95, 1.3, 1.5, 1.3, 0.95, 0.62],
    separacion: 1.15,                          // distancia entre capas
    vecinos: 3,                                // cada nodo se une a sus 3 más cercanos de la capa siguiente…
    cruces: 0,                                 // …y a otros al azar (0: red ordenada)
    polvo: 30,                                 // chispas que se apagan al nacer la red
    maxPulsos: 96,
    guias: true,                               // anillos tenues de cada capa
  };

  /* Topología: capas en discos (girasol), aristas solo hacia la capa siguiente */
  function topologia(op) {
    const az = generador(op.semilla);
    const L = op.capas.length;
    const oro = Math.PI * (3 - Math.sqrt(5));
    const nodos = [];
    const porCapa = [];
    for (let l = 0; l < L; l += 1) {
      const n = op.capas[l];
      const R = op.radios[l];
      const x = (l - (L - 1) / 2) * op.separacion;
      const giro0 = az() * Math.PI * 2;
      const anillo = n <= 6;
      const lista = [];
      for (let k = 0; k < n; k += 1) {
        const r = anillo ? R : R * Math.sqrt((k + 0.5) / n);
        const th = giro0 + (anillo ? (k / n) * Math.PI * 2 : k * oro);
        const j = anillo ? 0 : 0.07 * R;
        const y = r * Math.cos(th) + (az() - 0.5) * j;
        const z = r * Math.sin(th) + (az() - 0.5) * j;
        lista.push(nodos.length);
        nodos.push({ i: nodos.length, capa: l, x, y, z, ny: y / R, nz: z / R });
      }
      porCapa.push(lista);
    }
    const aristas = [];
    const entran = nodos.map(() => []);
    const salen = nodos.map(() => []);
    const hay = new Set();
    const unir = (a, b) => {
      const c = `${a}-${b}`;
      if (hay.has(c)) return;
      hay.add(c);
      const A = nodos[a];
      const B = nodos[b];
      const e = aristas.length;
      aristas.push({ e, a, b, capa: A.capa, largo: Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z) });
      salen[a].push(e);
      entran[b].push(e);
    };
    const d2 = (p, q) => (nodos[p].ny - nodos[q].ny) ** 2 + (nodos[p].nz - nodos[q].nz) ** 2;
    for (let l = 0; l < L - 1; l += 1) {
      const sig = porCapa[l + 1];
      porCapa[l].forEach((a) => {
        const orden = sig.slice().sort((p, q) => d2(p, a) - d2(q, a));
        for (let m = 0; m < Math.min(op.vecinos, orden.length); m += 1) unir(a, orden[m]);
        for (let m = 0; m < op.cruces; m += 1) unir(a, sig[Math.floor(az() * sig.length)]);
      });
      sig.forEach((b) => {
        if (entran[b].length) return;
        unir(porCapa[l].slice().sort((p, q) => d2(p, b) - d2(q, b))[0], b);
      });
    }
    return { nodos, aristas, porCapa, entran, salen };
  }

  /* camino más corto (en aristas) de un nodo a otro, o null */
  function caminoEntre(topo, desde, hasta) {
    const previa = new Map([[desde, -1]]);
    const cola = [desde];
    while (cola.length) {
      const a = cola.shift();
      if (a === hasta) break;
      topo.salen[a].forEach((e) => {
        const b = topo.aristas[e].b;
        if (!previa.has(b)) { previa.set(b, e); cola.push(b); }
      });
    }
    if (!previa.has(hasta)) return null;
    const lista = [];
    for (let n = hasta; previa.get(n) !== -1; n = topo.aristas[previa.get(n)].a) lista.unshift(previa.get(n));
    return lista;
  }

  /* ---------- Shaders: puntos de luz y trazos con grosor real ---------- */
  const VERT_PUNTOS = `
    uniform float uPR; uniform float uEsc; uniform float uCerca; uniform float uLejos; uniform float uMaxPx;
    attribute float aTam; attribute float aAlfa; attribute vec3 aColor; attribute float aNucleo;
    varying float vAlfa; varying vec3 vColor; varying float vNucleo;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      float z = max(-mv.z, 0.5);
      float niebla = clamp((uLejos - z) / max(uLejos - uCerca, 0.001), 0.0, 1.0);
      vAlfa = aAlfa * mix(0.3, 1.0, niebla);
      vColor = aColor;
      vNucleo = aNucleo;
      gl_PointSize = aAlfa > 0.003 ? min(uMaxPx, aTam * uPR * uEsc * (${CAM_Z.toFixed(1)} / z)) : 0.0;
    }`;
  const FRAG_PUNTOS = `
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
  /* Cada trazo es un cuadrilátero que se ensancha en pantalla: grosor parejo y borde suave
     (las líneas de 1 px de WebGL se pierden o titilan al compartir pantalla). */
  const VERT_TRAZOS = `
    uniform vec2 uRes; uniform float uPR; uniform float uCerca; uniform float uLejos;
    attribute vec3 aFin; attribute float aLado; attribute float aExt; attribute float aAlfa; attribute vec3 aColor; attribute float aAncho;
    varying float vAlfa; varying vec3 vColor; varying float vDist; varying float vMedio;
    void main() {
      vec4 mA = modelViewMatrix * vec4(position, 1.0);
      vec4 mB = modelViewMatrix * vec4(aFin, 1.0);
      vec4 cA = projectionMatrix * mA;
      vec4 cB = projectionMatrix * mB;
      vec2 d = cB.xy / cB.w * uRes - cA.xy / cA.w * uRes;
      float l = length(d);
      d = l > 0.0001 ? d / l : vec2(1.0, 0.0);
      float medio = max(aAncho * uPR * 0.5, 0.5);
      float borde = medio + 1.0;
      vec4 c = aExt < 0.5 ? cA : cB;
      c.xy += vec2(-d.y, d.x) * aLado * borde / (uRes * 0.5) * c.w;
      gl_Position = c;
      float z = max(-(aExt < 0.5 ? mA.z : mB.z), 0.5);
      float niebla = clamp((uLejos - z) / max(uLejos - uCerca, 0.001), 0.0, 1.0);
      vAlfa = aAlfa * mix(0.26, 1.0, niebla);
      vColor = aColor;
      vDist = aLado * borde;
      vMedio = medio;
    }`;
  const FRAG_TRAZOS = `
    uniform float uOpac;
    varying float vAlfa; varying vec3 vColor; varying float vDist; varying float vMedio;
    void main() {
      float a = clamp(vMedio + 0.5 - abs(vDist), 0.0, 1.0) * min(1.0, vMedio * 2.0) * vAlfa * uOpac;
      if (a <= 0.001) discard;
      gl_FragColor = vec4(vColor * a, a);
    }`;

  /* Un lote de trazos (4 vértices por trazo) que se reescribe desde JS */
  function crearTrazos(THREE, max, material) {
    const nv = max * 4;
    const geo = new THREE.BufferGeometry();
    const ini = new Float32Array(nv * 3);
    const fin = new Float32Array(nv * 3);
    const lado = new Float32Array(nv);
    const ext = new Float32Array(nv);
    const alfa = new Float32Array(nv);
    const color = new Float32Array(nv * 3);
    const ancho = new Float32Array(nv);
    const idx = new (nv > 65000 ? Uint32Array : Uint16Array)(max * 6);
    for (let s = 0; s < max; s += 1) {
      const v = s * 4;
      lado[v] = -1; lado[v + 1] = 1; lado[v + 2] = -1; lado[v + 3] = 1;
      ext[v + 2] = 1; ext[v + 3] = 1;
      idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], s * 6);
    }
    const din = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.setAttribute('position', din(ini, 3));
    geo.setAttribute('aFin', din(fin, 3));
    geo.setAttribute('aLado', new THREE.BufferAttribute(lado, 1));
    geo.setAttribute('aExt', new THREE.BufferAttribute(ext, 1));
    geo.setAttribute('aAlfa', din(alfa, 1));
    geo.setAttribute('aColor', din(color, 3));
    geo.setAttribute('aAncho', din(ancho, 1));
    geo.setDrawRange(0, 0);
    const malla = new THREE.Mesh(geo, material);
    malla.frustumCulled = false;
    return {
      malla,
      geo,
      poner(s, ax, ay, az, bx, by, bz, alfaA, alfaB, cA, cB, w) {
        const v = s * 4;
        for (let k = 0; k < 4; k += 1) {
          const j = (v + k) * 3;
          const c = k < 2 ? cA : cB;
          ini[j] = ax; ini[j + 1] = ay; ini[j + 2] = az;
          fin[j] = bx; fin[j + 1] = by; fin[j + 2] = bz;
          color[j] = c[0]; color[j + 1] = c[1]; color[j + 2] = c[2];
          alfa[v + k] = k < 2 ? alfaA : alfaB;
          ancho[v + k] = w;
        }
      },
      listo(n) {
        geo.setDrawRange(0, n * 6);
        ['position', 'aFin', 'aAlfa', 'aColor', 'aAncho'].forEach((k) => { geo.attributes[k].needsUpdate = true; });
      },
    };
  }

  function armarRed(THREE, canvas, opciones) {
    const op = Object.assign({}, PREDET, opciones);
    const topo = topologia(op);
    const { nodos, aristas, porCapa } = topo;
    const N = nodos.length;
    const E = aristas.length;
    const L = porCapa.length;
    const D = op.polvo;
    const P = op.maxPulsos;
    const col = { ce: colorMarca('ce'), claro: colorMarca('ce-claro'), fu: colorMarca('fu') };
    const colNodo = mezcla3(col.ce, col.claro, 0.3);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'default' });
    renderer.setClearColor(0x000000, 0);
    const gl = renderer.getContext();
    const rango = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
    const maxPx = rango && rango[1] ? rango[1] : 64;

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(30, ANCHO / ALTO, 0.1, 60);
    camara.position.set(0, 0, CAM_Z);
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld();
    const exterior = new THREE.Group();   // posición, tamaño e inclinación de la red
    const interior = new THREE.Group();   // giro sobre su eje largo (de la entrada a la salida)
    exterior.add(interior);
    escena.add(exterior);

    const comun = {
      uPR: { value: 1 }, uRes: { value: new THREE.Vector2(ANCHO, ALTO) }, uCerca: { value: 10 },
      uLejos: { value: 18 }, uMaxPx: { value: maxPx }, uEsc: { value: 1 },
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
      side: THREE.DoubleSide,
    });

    /* Puntos: nodos, polvo, cabezas de pulso y el halo de la chispa en un solo lote */
    const H = N + D + P;
    const MP = H + 1;
    const pPos = new Float32Array(MP * 3);
    const pTam = new Float32Array(MP);
    const pAlfa = new Float32Array(MP);
    const pCol = new Float32Array(MP * 3);
    const pNuc = new Float32Array(MP);
    const gP = new THREE.BufferGeometry();
    const din = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    gP.setAttribute('position', din(pPos, 3));
    gP.setAttribute('aTam', din(pTam, 1));
    gP.setAttribute('aAlfa', din(pAlfa, 1));
    gP.setAttribute('aColor', din(pCol, 3));
    gP.setAttribute('aNucleo', din(pNuc, 1));
    const matPuntos = material(VERT_PUNTOS, FRAG_PUNTOS);
    const puntos = new THREE.Points(gP, matPuntos);
    puntos.frustumCulled = false;

    /* Trazos: anillos guía (fijos), aristas y estelas de los pulsos */
    const SEG = 72;
    const xCapa = (l) => (l - (L - 1) / 2) * op.separacion;
    const guias = crearTrazos(THREE, op.guias ? L * SEG : 1, material(VERT_TRAZOS, FRAG_TRAZOS, { uOpac: { value: 0 } }));
    let nGuias = 0;
    if (op.guias) {
      for (let l = 0; l < L; l += 1) {
        const R = op.radios[l] + 0.24;
        for (let k = 0; k < SEG; k += 1) {
          const a0 = (k / SEG) * Math.PI * 2;
          const a1 = ((k + 1) / SEG) * Math.PI * 2;
          guias.poner(nGuias, xCapa(l), R * Math.cos(a0), R * Math.sin(a0), xCapa(l), R * Math.cos(a1), R * Math.sin(a1), 1, 1, col.claro, col.claro, 1.1);
          nGuias += 1;
        }
      }
    }
    guias.listo(nGuias);
    const trAristas = crearTrazos(THREE, E, material(VERT_TRAZOS, FRAG_TRAZOS, { uOpac: { value: 1 } }));
    const trEstelas = crearTrazos(THREE, P, material(VERT_TRAZOS, FRAG_TRAZOS, { uOpac: { value: 1 } }));
    guias.malla.renderOrder = 0;
    trAristas.malla.renderOrder = 1;
    trEstelas.malla.renderOrder = 2;
    puntos.renderOrder = 3;
    interior.add(guias.malla, trAristas.malla, trEstelas.malla, puntos);

    /* Estado que fija quien usa la red */
    const est = {
      u: null,                                           // segundos desde que nació (null: aún no)
      chispa: { x: ANCHO / 2, y: ALTO / 2, nivel: 0 },   // la luz antes de nacer (px del escenario)
      pose: { x: 0, y: 0, z: 0, escala: 1, rotY: 0, rotX: 0, giro: 0 },
      opac: { nodos: 1, aristas: 1, guias: 1, pulsos: 1 },
    };
    let reloj = 0;           // reloj propio de los pulsos (avanza con paso)
    let origen = null;       // dónde nació (coordenadas locales)
    let pulsos = [];
    let nOndas = 0;
    let prActual = 0;
    let msCuadro = 0;
    const resalte = { nodo: -1, desde: Infinity };
    const sNodo = porCapa[0][0];  // la chispa se vuelve el nodo central de la entrada
    const nac = nodos.map(() => ({ bx: 0, by: 0, bz: 0, f0: 0, fd: 1, ax: 0, ay: 0, az: 0 }));
    const polvo = Array.from({ length: D }, () => ({ bx: 0, by: 0, bz: 0, vida: 2, tam: 10 }));
    const crece = aristas.map(() => ({ ini: 0, dur: 0.8 }));
    const posL = new Float32Array(N * 3);
    const brillo = new Float32Array(N);
    const _w = new THREE.Vector3();
    const _d = new THREE.Vector3();
    const _p = new THREE.Vector3();

    function aplicarPose() {
      const ps = est.pose;
      exterior.position.set(ps.x, ps.y, ps.z);
      exterior.rotation.set(ps.rotX, ps.rotY, 0, 'YXZ');
      exterior.scale.setScalar(ps.escala);
      interior.rotation.set(ps.giro, 0, 0);
      escena.updateMatrixWorld(true);
      const zc = CAM_Z - ps.z;
      const ext = 3.3 * ps.escala;
      comun.uCerca.value = zc - ext;
      comun.uLejos.value = zc + ext;
      comun.uEsc.value = Math.sqrt(ps.escala);
    }

    /* px del escenario → punto del mundo en el plano del centro de la red */
    function aMundo(px, py, out) {
      out.set((px / ANCHO) * 2 - 1, 1 - (py / ALTO) * 2, 0.5).unproject(camara);
      _d.copy(out).sub(camara.position).normalize();
      const t = (exterior.position.z - camara.position.z) / _d.z;
      return out.copy(camara.position).addScaledVector(_d, t);
    }

    function dirAzar(az, v) {
      const z = az() * 2 - 1;
      const f = az() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      return v.set(r * Math.cos(f), r * Math.sin(f), z * 0.55).normalize();
    }

    /* Nace: cada nodo sale disparado desde la chispa y luego vuela a su lugar */
    function nacer() {
      aplicarPose();
      const w = aMundo(est.chispa.x, est.chispa.y, new THREE.Vector3());
      origen = interior.worldToLocal(w.clone());
      const az = generador(op.semilla * 7 + 13);
      const d = new THREE.Vector3();
      const q = new THREE.Vector3();
      for (let i = 0; i < N; i += 1) {
        const c = nac[i];
        dirAzar(az, d);
        q.copy(w).addScaledVector(d, i === sNodo ? 0 : 0.7 + az() * 1.3);
        interior.worldToLocal(q);
        c.bx = q.x; c.by = q.y; c.bz = q.z;
        c.f0 = i === sNodo ? 0.85 : 0.32 + 0.09 * nodos[i].capa + az() * 0.45;
        c.fd = 1.5 + az() * 0.6;
        dirAzar(az, d);
        const amp = i === sNodo ? 0.12 : 0.2 + az() * 0.45;
        c.ax = d.x * amp; c.ay = d.y * amp; c.az = d.z * amp;
      }
      polvo.forEach((p) => {
        dirAzar(az, d);
        q.copy(w).addScaledVector(d, 1.3 + az() * 2.0);
        interior.worldToLocal(q);
        p.bx = q.x; p.by = q.y; p.bz = q.z;
        p.vida = 1.1 + az() * 1.3;
        p.tam = 7 + az() * 6;
      });
      aristas.forEach((a, e) => {
        const A = nac[a.a];
        const B = nac[a.b];
        crece[e].ini = Math.max(A.f0 + A.fd, B.f0 + B.fd) - 0.35 + az() * 0.3;
        crece[e].dur = 0.65 + az() * 0.3;
      });
    }

    function posNodo(i, u, j) {
      const n = nodos[i];
      if (!origen) { posL[j] = n.x; posL[j + 1] = n.y; posL[j + 2] = n.z; return 1; }
      const c = nac[i];
      const b = frena(u / 1.25);
      const s = curva((u - c.f0) / c.fd);
      const arco = Math.sin(Math.PI * s);
      posL[j] = mezcla(mezcla(origen.x, c.bx, b), n.x, s) + c.ax * arco;
      posL[j + 1] = mezcla(mezcla(origen.y, c.by, b), n.y, s) + c.ay * arco;
      posL[j + 2] = mezcla(mezcla(origen.z, c.bz, b), n.z, s) + c.az * arco;
      return s;
    }

    function actualizar() {
      aplicarPose();
      const u = est.u;
      const nacida = typeof u === 'number';
      const opN = est.opac.nodos;
      const opA = est.opac.aristas;
      const opP = est.opac.pulsos;

      brillo.fill(0);
      pulsos.forEach((p) => {
        const dt = reloj - p.fin;
        if (dt >= 0 && dt < 2.5) brillo[aristas[p.e].b] += p.int * Math.exp(-dt / 0.5);
      });
      const nivelR = resalte.nodo >= 0 ? suave((reloj - resalte.desde) / 0.9) : 0;

      /* nodos (y la chispa, que es el nodo sNodo antes de nacer) */
      for (let i = 0; i < N; i += 1) {
        const n = nodos[i];
        const j = i * 3;
        let alfa = 0;
        let tam = n.capa === L - 1 ? 27 : 23;
        let nuc = 0.85;
        let c = colNodo;
        if (!nacida) {
          if (i === sNodo && est.chispa.nivel > 0) {
            aMundo(est.chispa.x, est.chispa.y, _w);
            interior.worldToLocal(_w);
            posL[j] = _w.x; posL[j + 1] = _w.y; posL[j + 2] = _w.z;
            const resp = Math.sin((reloj * 2 * Math.PI) / 3.6);
            tam = 40 * (1 + 0.05 * resp);
            alfa = est.chispa.nivel * (1.45 + 0.1 * resp);   // > 1: compensa la niebla del centro
            nuc = 1.1;
            c = col.claro;
          } else {
            posL[j] = n.x; posL[j + 1] = n.y; posL[j + 2] = n.z;
          }
        } else {
          const f = posNodo(i, u, j);
          if (i === sNodo) {
            const k = curva(u / 1.8);
            tam = mezcla(40, tam, k);
            c = mezcla3(col.claro, colNodo, k);
            nuc = mezcla(1.1, nuc, k);
            alfa = mezcla(1.45, opN, k);
          } else {
            alfa = sat(u / 0.3) * (0.7 + 0.3 * f) * opN;
            tam *= 0.45 + 0.55 * frena(u / 0.8);
          }
        }
        if (i === resalte.nodo && nivelR > 0) {
          c = mezcla3(c, col.fu, nivelR);
          tam *= 1 + 0.45 * nivelR;
          alfa = mezcla(alfa, 1.25, nivelR);
          nuc = mezcla(nuc, 1, nivelR);
        }
        const b = Math.min(brillo[i], 1.4);
        if (b > 0.002) {
          alfa = Math.min(1, alfa + b * 0.45 * opP);
          tam *= 1 + b * 0.26;
          nuc += b * 0.25;
        }
        pPos[j] = posL[j]; pPos[j + 1] = posL[j + 1]; pPos[j + 2] = posL[j + 2];
        pTam[i] = tam; pAlfa[i] = alfa; pNuc[i] = nuc;
        pCol[j] = c[0]; pCol[j + 1] = c[1]; pCol[j + 2] = c[2];
      }

      /* polvo: chispas del nacimiento que se dispersan y se apagan */
      for (let k = 0; k < D; k += 1) {
        const i = N + k;
        const j = i * 3;
        const p = polvo[k];
        let alfa = 0;
        if (nacida && origen && u < 4.5) {
          const m = frena(u / 2.8);
          pPos[j] = mezcla(origen.x, p.bx, m);
          pPos[j + 1] = mezcla(origen.y, p.by, m);
          pPos[j + 2] = mezcla(origen.z, p.bz, m);
          alfa = 0.45 * sat(u / 0.2) * (1 - suave((u - 0.35) / p.vida));
        }
        pAlfa[i] = alfa; pTam[i] = p.tam; pNuc[i] = 0.5;
        pCol[j] = col.claro[0]; pCol[j + 1] = col.claro[1]; pCol[j + 2] = col.claro[2];
      }

      /* halo ancho de la chispa: se apaga cuando la red nace */
      {
        const j = H * 3;
        const js = sNodo * 3;
        let alfa = 0;
        if (!nacida) alfa = 0.3 * est.chispa.nivel * (1 + 0.08 * Math.sin((reloj * 2 * Math.PI) / 3.6));
        else if (u < 0.9) alfa = 0.3 * (1 - suave(u / 0.9));
        pPos[j] = posL[js]; pPos[j + 1] = posL[js + 1]; pPos[j + 2] = posL[js + 2];
        pAlfa[H] = alfa; pTam[H] = 150; pNuc[H] = 0;
        pCol[j] = col.ce[0]; pCol[j + 1] = col.ce[1]; pCol[j + 2] = col.ce[2];
      }

      /* aristas: crecen desde la capa de entrada hacia la salida */
      for (let e = 0; e < E; e += 1) {
        const a = aristas[e];
        const ja = a.a * 3;
        const jb = a.b * 3;
        const g = nacida ? curva((u - crece[e].ini) / crece[e].dur) : 0;
        const al = 0.24 * sat(g * 2.5) * opA;
        trAristas.poner(e, posL[ja], posL[ja + 1], posL[ja + 2],
          mezcla(posL[ja], posL[jb], g), mezcla(posL[ja + 1], posL[jb + 1], g), mezcla(posL[ja + 2], posL[jb + 2], g),
          al, al, col.ce, col.ce, 1.35);
      }
      trAristas.listo(E);

      /* pulsos: cabeza brillante y estela */
      let nH = 0;
      pulsos.forEach((p) => {
        if (reloj < p.ini || reloj > p.fin || nH >= P) return;
        const a = aristas[p.e];
        const s = (reloj - p.ini) / (p.fin - p.ini);
        const s2 = s * 0.4 + suave(s) * 0.6;
        const env = sat(s / 0.12) * sat((1 - s) / 0.1);
        const ja = a.a * 3;
        const jb = a.b * 3;
        const t0 = Math.max(0, s2 - 0.3);
        const al = env * p.int * opP;
        const hx = mezcla(posL[ja], posL[jb], s2);
        const hy = mezcla(posL[ja + 1], posL[jb + 1], s2);
        const hz = mezcla(posL[ja + 2], posL[jb + 2], s2);
        trEstelas.poner(nH, mezcla(posL[ja], posL[jb], t0), mezcla(posL[ja + 1], posL[jb + 1], t0), mezcla(posL[ja + 2], posL[jb + 2], t0),
          hx, hy, hz, 0, al, col.claro, col.claro, 2.4);
        const i = N + D + nH;
        const j = i * 3;
        pPos[j] = hx; pPos[j + 1] = hy; pPos[j + 2] = hz;
        pTam[i] = 19; pAlfa[i] = Math.min(1.3, al * 1.25); pNuc[i] = 1;
        pCol[j] = col.claro[0]; pCol[j + 1] = col.claro[1]; pCol[j + 2] = col.claro[2];
        nH += 1;
      });
      for (let k = nH; k < P; k += 1) pAlfa[N + D + k] = 0;
      trEstelas.listo(nH);

      guias.malla.material.uniforms.uOpac.value = nacida ? 0.085 * suave((u - 1.4) / 1.8) * est.opac.guias : 0;
      ['position', 'aTam', 'aAlfa', 'aColor', 'aNucleo'].forEach((k) => { gP.attributes[k].needsUpdate = true; });
    }

    /* Onda: pulsos que avanzan capa por capa y convergen en una salida */
    function onda(o) {
      const ops = o || {};
      const destino = ops.destino != null ? ops.destino : porCapa[L - 1][0];
      nOndas += 1;
      const az = generador((ops.semilla != null ? ops.semilla : op.semilla * 31 + nOndas * 977) >>> 0);
      const t0 = reloj + (ops.retraso || 0);
      const usar = new Set();
      const caminos = ops.caminos || 6;
      for (let c = 0; c < caminos; c += 1) {
        let b = destino;
        for (let l = L - 1; l > 0; l -= 1) {
          const ent = topo.entran[b];
          if (!ent.length) break;
          const e = ent[Math.floor(az() * ent.length)];
          usar.add(e);
          b = aristas[e].a;
        }
      }
      if (ops.desde != null) {
        const cam = caminoEntre(topo, ops.desde, destino);
        if (cam) cam.forEach((e) => usar.add(e));
      }
      const porSalto = Array.from({ length: L - 1 }, () => []);
      usar.forEach((e) => porSalto[aristas[e].capa].push(e));
      const fuego = new Map();
      const nuevos = [];
      let llegada = Infinity;
      porSalto.forEach((lista, l) => {
        lista.forEach((e) => {
          const { a, b, largo } = aristas[e];
          if (!fuego.has(a)) fuego.set(a, l === 0 ? (a === ops.desde ? 0 : 0.12 + az() * 0.35) : l * 0.6);
          const ini = t0 + fuego.get(a) + az() * 0.07;
          const fin = ini + 0.36 + largo * 0.1;
          nuevos.push({ e, ini, fin, int: 1 });
          const f = fin - t0 + 0.04;
          if (!fuego.has(b) || f < fuego.get(b)) fuego.set(b, f);
          if (b === destino) llegada = Math.min(llegada, fin);
        });
      });
      const ruido = ops.ruido != null ? ops.ruido : 8;
      for (let k = 0; k < ruido; k += 1) {
        const e = Math.floor(az() * E);
        if (usar.has(e) || aristas[e].b === destino) continue;
        const ini = t0 + 0.2 + az() * (L - 1) * 0.5;
        nuevos.push({ e, ini, fin: ini + 0.36 + aristas[e].largo * 0.1, int: 0.5 });
      }
      pulsos = pulsos.filter((p) => reloj < p.fin + 2.5).concat(nuevos).slice(-P);
      return { llegada, destino };
    }

    function medir() {
      /* la escala del escenario (no la del canvas: la lámina entra con un leve scale(.996)) */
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
    renderer.compile(escena, camara);

    const red = {
      topo,
      salidas: porCapa[L - 1].slice(),
      entradas: porCapa[0].slice(),
      nodoChispa: sNodo,
      fijar(e) {
        if ('u' in e) est.u = e.u;
        if (e.chispa) Object.assign(est.chispa, e.chispa);
        if (e.pose) Object.assign(est.pose, e.pose);
        if (e.opac) Object.assign(est.opac, e.opac);
        return red;
      },
      nacer,
      onda,
      camino: (desde, hasta) => caminoEntre(topo, desde, hasta),
      resaltar(i, desde) { resalte.nodo = i; resalte.desde = desde === undefined ? -Infinity : desde; },
      limpiar() { pulsos = []; },
      reiniciar() {
        origen = null;
        pulsos = [];
        reloj = 0;
        resalte.nodo = -1;
        est.u = null;
        est.chispa.nivel = 0;
      },
      paso(dt) { reloj += dt; dibujar(); },
      dibujar,
      medir,
      reloj: () => reloj,
      ms: () => msCuadro,
      quieta: () => pulsos.every((p) => reloj > p.fin + 2.5) && (resalte.nodo < 0 || reloj > resalte.desde + 0.9),
      proyectar(i) {
        _p.set(pPos[i * 3], pPos[i * 3 + 1], pPos[i * 3 + 2]).applyMatrix4(interior.matrixWorld).project(camara);
        return { x: ((_p.x + 1) / 2) * ANCHO, y: ((1 - _p.y) / 2) * ALTO };
      },
      destruir() {
        [gP, guias.geo, trAristas.geo, trEstelas.geo].forEach((g) => g.dispose());
        [matPuntos, guias.malla.material, trAristas.malla.material, trEstelas.malla.material].forEach((m) => m.dispose());
        renderer.dispose();
      },
    };
    return red;
  }

  let promesaThree = null;
  window.RedNeuronal3D = {
    async crear(canvas, opciones) {
      promesaThree = promesaThree || import('./vendor/three.module.js');
      const THREE = await promesaThree;
      return armarRed(THREE, canvas, opciones || {});
    },
    topologia: (opciones) => topologia(Object.assign({}, PREDET, opciones)),
  };

  /* =====================================================================
     2 · LA APERTURA «El despertar»
     t: segundos desde que se entró a la lámina · u: segundos desde que nació la red
     ===================================================================== */
  if (!window.Experiencias) return;

  const T_CHISPA = 0.45;   // aparece la chispa
  const T_PISTA = 1.4;     // aparece la pista «clic o Enter»
  const T_AUTO = 2.8;      // si nadie toca nada, la red despierta sola
  const U = {
    onda: 3.2,             // primera onda de pulsos (si no la lanzó el relator): llega al fucsia ~5,9
    onda2: 4.5,            // segunda onda, más liviana
    pose0: 6.0, pose1: 8.4, // la red se va al fondo
    fondo: 6.3,            // se encienden las luces de la lámina
    num: 6.5, kicker: 6.8, titulo: 7.05, pregunta: 8.0,
    frena0: 7.6, frena1: 9.8, // el giro se detiene
    fin: 10.0,
  };
  const GIRO = 0.14;       // rad/s
  const HEROE = { x: 0, y: 0.15, z: 0, escala: 1.2, rotY: -0.36, rotX: 0.2 };
  const FONDO = { x: 1.75, y: -1.3, z: -1.0, escala: 1.2, rotY: -0.34, rotX: 0.16 };
  const OP_HEROE = { nodos: 1, aristas: 1, guias: 1, pulsos: 1 };
  const OP_FONDO = { nodos: 0.56, aristas: 0.44, guias: 0.55, pulsos: 0.75 };
  const META_DESTINO = { x: 1160, y: 540 };   // dónde conviene que quede el nodo fucsia al final
  const CLASES_FINAL = ['ve-fondo', 've-num', 've-kicker', 've-titulo', 've-pregunta'];

  /* ángulo de giro exacto en u (sube suave, se mantiene, frena suave): el final siempre es el mismo */
  function giroEn(u) {
    if (u <= 0) return 0;
    const a = 1.8;
    if (u < a) { const x = u / a; return GIRO * a * (x * x * x - (x * x * x * x) / 2); }
    const base = GIRO * a * 0.5;
    if (u < U.frena0) return base + GIRO * (u - a);
    const meseta = base + GIRO * (U.frena0 - a);
    const span = U.frena1 - U.frena0;
    const y = Math.min(1, (u - U.frena0) / span);
    return meseta + GIRO * span * (y - y * y * y + (y * y * y * y) / 2);
  }
  function poseEn(u) {
    const k = curva(tramo(u, U.pose0, U.pose1));
    const p = {};
    Object.keys(HEROE).forEach((c) => { p[c] = mezcla(HEROE[c], FONDO[c], k); });
    p.giro = giroEn(u);
    return p;
  }
  function opacEn(u) {
    const k = curva(tramo(u, U.pose0, U.pose1));
    const o = {};
    Object.keys(OP_HEROE).forEach((c) => { o[c] = mezcla(OP_HEROE[c], OP_FONDO[c], k); });
    return o;
  }
  /* sin puntero, la chispa flota apenas cerca del centro */
  const deriva = (t) => ({ x: ANCHO * 0.5 + 16 * Math.sin(t * 0.55), y: ALTO * 0.47 + 9 * Math.sin(t * 0.4 + 1) });

  function marcar(st, clase) { st.el.classList.add(clase); }

  function medirMando(st) {
    const alt = st.ctx.slide.querySelector(':scope > .alternar-vista');
    const izq = alt && alt.offsetWidth ? alt.offsetLeft + alt.offsetWidth + 10 : 72;
    st.el.style.setProperty('--ap-izq', `${izq}px`);
  }

  /* la salida que se enciende en fucsia: alcanzable desde la chispa y, al final, a la derecha
     del título, lejos de los arcos de la esquina */
  function elegirDestino(red) {
    const posibles = red.salidas.filter((s) => red.camino(red.nodoChispa, s));
    const lista = posibles.length ? posibles : red.salidas;
    red.fijar({ u: Infinity, pose: poseEn(U.fin), opac: opacEn(U.fin) });
    red.dibujar();
    let mejor = lista[0];
    let dist = Infinity;
    lista.forEach((s) => {
      const p = red.proyectar(s);
      const d = Math.hypot(p.x - META_DESTINO.x, p.y - META_DESTINO.y);
      if (d < dist) { dist = d; mejor = s; }
    });
    return mejor;
  }

  function pintarFinal(st) {
    if (!st.red) return;
    st.red.limpiar();
    if (st.destino >= 0) st.red.resaltar(st.destino, -Infinity);
    st.red.fijar({ u: Infinity, pose: poseEn(U.fin), opac: opacEn(U.fin) });
    st.red.dibujar();
  }

  function alFinal(st, inmediato) {
    const el = st.el;
    if (inmediato) el.classList.add('ap-rapido');
    CLASES_FINAL.forEach((c) => el.classList.add(c));
    el.classList.remove('ve-pista', 'ap-sin-cursor');
    el.classList.add('ap-final');
    st.final = true;
    st.primeraOnda = true;
    if (st.tNacer === null) st.tNacer = st.t;
    if (inmediato) pintarFinal(st);
  }

  function nacer(st) {
    if (st.tNacer !== null || !st.red) return;
    st.tNacer = st.t;
    st.red.fijar({ chispa: { x: st.chispa.x, y: st.chispa.y, nivel: 1 }, pose: poseEn(0) });
    st.red.nacer();
    st.el.classList.remove('ve-pista', 'ap-sin-cursor');
    /* un anillo fino que se abre desde la chispa: el «clic» se ve */
    const a = st.anillo;
    a.style.left = `${st.chispa.x.toFixed(1)}px`;
    a.style.top = `${st.chispa.y.toFixed(1)}px`;
    a.classList.remove('activo');
    void a.offsetWidth;
    a.classList.add('activo');
  }

  function lanzarOnda(st, liviana) {
    const red = st.red;
    const primera = !st.primeraOnda;
    const r = red.onda({
      destino: st.destino,
      desde: primera ? red.nodoChispa : null,
      caminos: primera ? 7 : liviana ? 4 : 5,
      ruido: primera ? 10 : liviana ? 5 : 6,
    });
    if (primera) { st.primeraOnda = true; red.resaltar(st.destino, r.llegada); }
    st.ultimaOnda = red.reloj();
  }

  /* clic o Enter: despierta la red; ya armada, envía una señal */
  function accion(st) {
    if (!st.listo || st.fallo || st.ctx.reducido()) return;
    if (st.tNacer === null) { nacer(st); return; }
    const u = st.final ? Infinity : st.t - st.tNacer;
    if (u < 3.0 || st.red.reloj() - st.ultimaOnda < 0.7) return;
    lanzarOnda(st);
    if (st.activa) iniciarBucle(st);
  }

  function avanzar(st, dt) {
    const red = st.red;
    if (!st.final) st.t += dt;
    const t = st.t;
    if (st.tNacer === null) {
      const k = 1 - Math.exp(-dt * 4.5);
      const obj = st.conPuntero ? st.objetivo : deriva(t);
      st.chispa.x += (obj.x - st.chispa.x) * k;
      st.chispa.y += (obj.y - st.chispa.y) * k;
      red.fijar({ u: null, chispa: { x: st.chispa.x, y: st.chispa.y, nivel: suave((t - T_CHISPA) / 1.3) }, pose: poseEn(0), opac: opacEn(0) });
      if (t >= T_PISTA) marcar(st, 've-pista');
      if (t >= T_AUTO) nacer(st);
    }
    if (st.tNacer !== null) {
      if (st.final) {
        red.fijar({ u: Infinity, pose: poseEn(U.fin), opac: opacEn(U.fin) });
      } else {
        const u = t - st.tNacer;
        const uc = Math.min(u, U.fin);
        red.fijar({ u, pose: poseEn(uc), opac: opacEn(uc) });
        if (u >= U.onda && !st.primeraOnda) lanzarOnda(st);
        if (u >= U.onda2 && !st.segundaOnda) {
          st.segundaOnda = true;
          if (st.red.reloj() - st.ultimaOnda > 0.9) lanzarOnda(st, true);
        }
        if (u >= U.fondo) marcar(st, 've-fondo');
        if (u >= U.num) marcar(st, 've-num');
        if (u >= U.kicker) marcar(st, 've-kicker');
        if (u >= U.titulo) marcar(st, 've-titulo');
        if (u >= U.pregunta) marcar(st, 've-pregunta');
        if (u >= U.fin) alFinal(st, false);
      }
    }
    red.paso(dt);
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
      if (st.final && st.red.quieta()) return;   // portadilla quieta: el bucle se detiene
      st.raf = requestAnimationFrame(cuadro);
    };
    st.raf = requestAnimationFrame(cuadro);
  }

  function arrancar(st) {
    if (!st.listo || st.fallo || !st.activa) return;
    st.red.medir();
    if (st.ctx.reducido()) { alFinal(st, true); return; }
    if (st.final) {
      st.red.fijar({ u: Infinity, pose: poseEn(U.fin), opac: opacEn(U.fin) });
      st.red.dibujar();
      if (!st.red.quieta()) iniciarBucle(st);
      return;
    }
    iniciarBucle(st);
  }

  function saltar(st) {
    if (st.final) return;
    detener(st);
    st.anillo.classList.remove('activo');
    alFinal(st, true);
  }

  function repetir(st) {
    if (st.ctx.reducido() || st.fallo) return;   // sin WebGL queda la portadilla en HTML: no hay apertura que repetir
    detener(st);
    const el = st.el;
    el.classList.add('ap-seco');
    el.classList.remove('ap-rapido', 'ap-final', 've-pista', ...CLASES_FINAL);
    el.classList.add('ap-sin-cursor');
    st.anillo.classList.remove('activo');
    void el.offsetWidth;   // aplica el estado oculto sin transiciones
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('ap-seco')));
    Object.assign(st, { t: 0, tNacer: null, final: false, primeraOnda: false, segundaOnda: false, ultimaOnda: -10 });
    st.chispa = st.conPuntero ? { x: st.objetivo.x, y: st.objetivo.y } : deriva(0);
    if (st.red) {
      st.red.reiniciar();
      st.red.fijar({ u: null, chispa: { nivel: 0 }, pose: poseEn(0), opac: opacEn(0) });
      st.red.dibujar();
    }
    iniciarBucle(st);
  }

  /* sin WebGL (o si se pierde el contexto): la portadilla en HTML, sin la red */
  function sinRed(st, err) {
    if (err) console.warn('La apertura se muestra sin la red 3D:', err);
    st.fallo = true;
    detener(st);
    st.lienzo.hidden = true;
    alFinal(st, true);
  }

  Experiencias.registrar('apertura', {
    montar(el, ctx) {
      const st = {
        el, ctx, red: null, lienzo: null, listo: false, fallo: false, activa: false, raf: 0, ultimo: 0,
        t: 0, tNacer: null, final: false, primeraOnda: false, segundaOnda: false, ultimaOnda: -10, destino: -1,
        conPuntero: false, objetivo: deriva(0), chispa: deriva(0),
      };
      ctx.st = st;
      el._apertura = st;   // para revisar en la consola

      el.classList.add('ap', 'ap-sin-cursor');
      const fondo = document.createElement('div');
      fondo.className = 'ap-fondo';
      fondo.setAttribute('aria-hidden', 'true');
      const lienzo = document.createElement('canvas');
      lienzo.className = 'ap-lienzo';
      lienzo.setAttribute('aria-hidden', 'true');
      const velo = document.createElement('div');
      velo.className = 'ap-velo';
      velo.setAttribute('aria-hidden', 'true');
      const anillo = document.createElement('span');
      anillo.className = 'ap-anillo';
      anillo.setAttribute('aria-hidden', 'true');
      el.prepend(fondo, lienzo, velo, anillo);
      st.lienzo = lienzo;
      st.anillo = anillo;
      el.insertAdjacentHTML('beforeend', `
        <p class="ap-pista" aria-hidden="true">Haz clic o presiona <kbd>Enter</kbd> para despertar la red</p>
        <div class="ap-mando solo-web" role="group" aria-label="Apertura">
          <button type="button" class="ap-btn ap-repetir" title="Repetir la apertura (A)"><span aria-hidden="true">↺</span> Repetir <kbd>A</kbd></button>
          <button type="button" class="ap-btn ap-saltar" title="Saltar al final (S)">Saltar <span aria-hidden="true">»</span> <kbd>S</kbd></button>
        </div>`);

      /* el título aparece palabra por palabra (sigue siendo texto real) */
      const h1 = el.querySelector('.ap-titulo');
      if (h1 && !h1.querySelector('.ap-pal')) {
        const palabras = h1.textContent.trim().split(/\s+/);
        h1.textContent = '';
        palabras.forEach((p, i) => {
          if (i) h1.append(' ');
          const s = document.createElement('span');
          s.className = 'ap-pal';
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
      });
      el.addEventListener('pointerleave', () => { st.conPuntero = false; });
      el.addEventListener('click', (e) => { if (!e.target.closest('button, a')) accion(st); });
      const boton = (sel, fn) => el.querySelector(sel).addEventListener('click', (e) => {
        fn(st);
        if (e.detail > 0) e.currentTarget.blur();   // con el mouse, el foco vuelve a la lámina (espacio y Enter)
      });
      boton('.ap-saltar', saltar);
      boton('.ap-repetir', repetir);
      window.addEventListener('resize', () => {
        if (!st.activa || !st.listo || st.fallo) return;
        st.red.medir();
        if (!st.raf) st.red.dibujar();
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => medirMando(st));

      if (ctx.reducido()) alFinal(st, true);

      RedNeuronal3D.crear(lienzo, { semilla: Number(el.dataset.semilla) || SEMILLA }).then((red) => {
        st.red = red;
        st.destino = elegirDestino(red);
        red.reiniciar();
        red.fijar({ u: null, pose: poseEn(0), opac: opacEn(0) });
        lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sinRed(st, 'se perdió el contexto WebGL'); });
        st.listo = true;
        if (st.final) pintarFinal(st); else red.dibujar();
        arrancar(st);
      }).catch((err) => sinRed(st, err));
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
