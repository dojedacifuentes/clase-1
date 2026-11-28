// La matemática del mini-GPT, sin three.js: una pasada completa de la red para un texto, con todos los valores
// intermedios que la máquina y los paneles muestran. Es la misma arquitectura que GPT-2 (normalización antes de cada
// etapa, atención causal, MLP con GELU, tabla de letras compartida entre entrada y salida) con los pesos que aprendió
// entrenar/entrenar.py. Una sola entrada lo mueve todo: el texto. Cada indicador de la página sale de forward().
import {W} from './pesos.js';

export const CFG = W.cfg;
export const META = W.meta;
export const VOCAB = [...W.vocab];
const {V, T, D, H, L, M} = CFG;
const DH = D / H;
const EPS = 1e-5;
const GC = Math.sqrt(2 / Math.PI);

export const tokenOf = (ch) => VOCAB.indexOf(ch);
export const textOf = (tokens) => tokens.slice(1).map((t) => VOCAB[t]).join('');
/** GELU con la aproximación de tanh, la de GPT-2 */
export const gelu = (x) => 0.5 * x * (1 + Math.tanh(GC * (x + 0.044715 * x * x * x)));

// los parámetros se cuentan desde los pesos, no se escriben a mano
const count = (a) => (Array.isArray(a) ? a.reduce((s, x) => s + count(x), 0) : 1);
export const PARAMS = count(W.wte) + count(W.wpe) + count(W.lnfg) + count(W.lnfb) + W.bloques.reduce((s, b) => s + Object.values(b).reduce((q, a) => q + count(a), 0), 0);
export const NEURONS = L * M;

function norm(x, g, b) {
  let mu = 0;
  for (let d = 0; d < D; d++) mu += x[d];
  mu /= D;
  let va = 0;
  for (let d = 0; d < D; d++) va += (x[d] - mu) * (x[d] - mu);
  const std = Math.sqrt(va / D + EPS);
  const o = new Float64Array(D);
  for (let d = 0; d < D; d++) o[d] = (g[d] * (x[d] - mu)) / std + b[d];
  return o;
}

/**
 * Una pasada. tokens: ids del texto, el primero siempre 0 (inicio). ablate: null o {b, k}, la neurona k del bloque b
 * apagada (su activación vale 0 en todas las posiciones).
 * Devuelve stream[s][pos][d], s = 0 tras la entrada, 1 tras la atención del bloque 1, 2 tras sus neuronas, 3 y 4 lo
 * mismo en el bloque 2; y por bloque lo que cada etapa leyó, calculó y escribió.
 */
export function forward(tokens, ablate = null) {
  const n = tokens.length;
  let x = tokens.map((t, i) => Float64Array.from({length: D}, (_, d) => W.wte[t][d] + W.wpe[i][d]));
  const stream = [x];
  const blocks = [];
  for (let b = 0; b < L; b++) {
    const P = W.bloques[b];
    const a = x.map((v) => norm(v, P.ln1g, P.ln1b));
    const qkv = a.map((v) => {
      const o = Float64Array.from(P.bqkv);
      for (let d = 0; d < D; d++) {
        const row = P.wqkv[d];
        const vd = v[d];
        for (let j = 0; j < 3 * D; j++) o[j] += vd * row[j];
      }
      return o;
    });
    // att[h][i][j]: cuánto mira la posición i a la posición j ≤ i con el cabezal h
    const att = Array.from({length: H}, () => []);
    const y = Array.from({length: n}, () => new Float64Array(D));
    for (let h = 0; h < H; h++) {
      for (let i = 0; i < n; i++) {
        const s = new Float64Array(i + 1);
        let mx = -Infinity;
        for (let j = 0; j <= i; j++) {
          let dot = 0;
          for (let c = 0; c < DH; c++) dot += qkv[i][h * DH + c] * qkv[j][D + h * DH + c];
          s[j] = dot / Math.sqrt(DH);
          if (s[j] > mx) mx = s[j];
        }
        let sum = 0;
        for (let j = 0; j <= i; j++) {
          s[j] = Math.exp(s[j] - mx);
          sum += s[j];
        }
        for (let j = 0; j <= i; j++) {
          s[j] /= sum;
          for (let c = 0; c < DH; c++) y[i][h * DH + c] += s[j] * qkv[j][2 * D + h * DH + c];
        }
        att[h].push(s);
      }
    }
    const attnOut = y.map((v) => {
      const o = Float64Array.from(P.bo);
      for (let d = 0; d < D; d++) for (let e = 0; e < D; e++) o[e] += v[d] * P.wo[d][e];
      return o;
    });
    const x1 = x.map((v, i) => v.map((q, d) => q + attnOut[i][d]));
    const m = x1.map((v) => norm(v, P.ln2g, P.ln2b));
    const pre = m.map((v) => {
      const o = Float64Array.from(P.bfc);
      for (let d = 0; d < D; d++) {
        const row = P.wfc[d];
        const vd = v[d];
        for (let k = 0; k < M; k++) o[k] += vd * row[k];
      }
      return o;
    });
    const act = pre.map((v) => {
      const o = v.map(gelu);
      if (ablate && ablate.b === b) o[ablate.k] = 0;
      return o;
    });
    const mlpOut = act.map((v) => {
      const o = Float64Array.from(P.bpr);
      for (let k = 0; k < M; k++) {
        const row = P.wpr[k];
        const vk = v[k];
        for (let e = 0; e < D; e++) o[e] += vk * row[e];
      }
      return o;
    });
    const x2 = x1.map((v, i) => v.map((q, d) => q + mlpOut[i][d]));
    blocks.push({a, att, attnOut, x1, m, pre, act, mlpOut, x2});
    stream.push(x1, x2);
    x = x2;
  }
  const f = norm(x[n - 1], W.lnfg, W.lnfb);
  const logits = new Float64Array(V);
  for (let v = 0; v < V; v++) for (let d = 0; d < D; d++) logits[v] += f[d] * W.wte[v][d];
  return {tokens: [...tokens], n, stream, blocks, f, logits};
}

/** probabilidades de cada letra; temp 0 elige siempre la más probable */
export function probsOf(logits, temp = 1) {
  const p = new Float64Array(V);
  if (temp < 0.02) {
    let best = 0;
    for (let v = 1; v < V; v++) if (logits[v] > logits[best]) best = v;
    p[best] = 1;
    return p;
  }
  let mx = -Infinity;
  for (let v = 0; v < V; v++) mx = Math.max(mx, logits[v] / temp);
  let sum = 0;
  for (let v = 0; v < V; v++) {
    p[v] = Math.exp(logits[v] / temp - mx);
    sum += p[v];
  }
  for (let v = 0; v < V; v++) p[v] /= sum;
  return p;
}

/** la letra que toca con un número al azar u en [0, 1) */
export function sample(p, u) {
  let acc = 0;
  for (let v = 0; v < V; v++) {
    acc += p[v];
    if (u < acc) return v;
  }
  return V - 1;
}

const cache = new Map();
/** forward() con memoria: la página pide la misma pasada muchas veces por segundo */
export function pass(tokens, ablate = null) {
  const key = tokens.join(',') + (ablate ? `|${ablate.b}:${ablate.k}` : '');
  let tr = cache.get(key);
  if (!tr) {
    if (cache.size > 400) cache.clear();
    tr = forward(tokens, ablate);
    cache.set(key, tr);
  }
  return tr;
}

/** lo que hace la neurona k del bloque b en la última posición: lee 16 números, los pesa, suma, activa y escribe 16 */
export function neuronView(tr, b, k) {
  const P = W.bloques[b];
  const B = tr.blocks[b];
  const pos = tr.n - 1;
  const x = B.m[pos];
  const w = Float64Array.from({length: D}, (_, d) => P.wfc[d][k]);
  const prod = x.map((v, d) => v * w[d]);
  const z = B.pre[pos][k];
  const a = B.act[pos][k];
  const wout = Float64Array.from(P.wpr[k]);
  return {x, w, prod, bias: P.bfc[k], z, a, wout, write: wout.map((v) => v * a)};
}

/** pesos de entrada y de salida de las 64 neuronas de un bloque, para dibujar los cables */
export const weightsOf = (b) => ({wfc: W.bloques[b].wfc, wpr: W.bloques[b].wpr});
export const EMB = W.wte;

// escalas para los colores, medidas una vez sobre unos textos de muestra
export const SCALE = (() => {
  let s = 0;
  let a = 0;
  let m = 0;
  for (const txt of ['', 'mar', 'valen', 'cristin', 'josefina']) {
    const tr = forward([0, ...[...txt].map(tokenOf)]);
    for (const st of tr.stream) for (const v of st) for (const q of v) s = Math.max(s, Math.abs(q));
    for (const B of tr.blocks) {
      for (const v of B.act) for (const q of v) a = Math.max(a, q);
      for (const v of B.m) for (const q of v) m = Math.max(m, Math.abs(q));
    }
  }
  let w = 0;
  for (const P of W.bloques) for (const row of P.wfc) for (const q of row) w = Math.max(w, Math.abs(q));
  let e = 0;
  for (const row of W.wte) for (const q of row) e = Math.max(e, Math.abs(q));
  return {stream: s, act: a, ln: m, w, emb: e};
})();
