export type Punto = { x: number; y: number };
/** Arriba izquierda, arriba derecha, abajo derecha, abajo izquierda. */
export type Esquinas = [Punto, Punto, Punto, Punto];

const PAPEL = 1, MORADO = 2;

function clasificar(r: number, g: number, b: number): number {
  const mayor = Math.max(r, g, b), menor = Math.min(r, g, b);
  if (b > 45 && g < b * 0.72 && g < r * 0.9 && r > b * 0.35 && r < b * 1.25) return MORADO;
  return mayor > 90 && mayor - menor < mayor * 0.28 ? PAPEL : 0;
}

/**
 * La pantalla de pago de Yape es una tarjeta blanca sobre morado. Encontrarla permite recortar y
 * enderezar la foto. Se busca en una copia chica; nulo si no hay ninguna clara.
 */
export function buscarTarjeta(rgba: Uint8ClampedArray, ancho: number, alto: number): Esquinas | null {
  const total = ancho * alto;
  const clase = new Uint8Array(total);
  for (let i = 0; i < total; i++) clase[i] = clasificar(rgba[i * 4]!, rgba[i * 4 + 1]!, rgba[i * 4 + 2]!);

  const visto = new Uint8Array(total);
  const cola = new Int32Array(total);
  let mejor: { area: number; esquinas: Esquinas } | null = null;
  for (let inicio = 0; inicio < total; inicio++) {
    if (visto[inicio] || clase[inicio] !== PAPEL) continue;
    let fin = 1, borde = 0, conMorado = 0;
    cola[0] = inicio;
    visto[inicio] = 1;
    const p0 = { x: inicio % ancho, y: Math.floor(inicio / ancho) };
    const e: Esquinas = [p0, p0, p0, p0];
    for (let k = 0; k < fin; k++) {
      const i = cola[k]!, x = i % ancho, y = Math.floor(i / ancho);
      if (x + y < e[0].x + e[0].y) e[0] = { x, y };
      if (x - y > e[1].x - e[1].y) e[1] = { x, y };
      if (x + y > e[2].x + e[2].y) e[2] = { x, y };
      if (x - y < e[3].x - e[3].y) e[3] = { x, y };
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const a = x + dx, b = y + dy;
        if (a < 0 || b < 0 || a >= ancho || b >= alto) { borde++; continue; }
        const j = b * ancho + a;
        if (clase[j] === PAPEL) {
          if (!visto[j]) { visto[j] = 1; cola[fin++] = j; }
          continue;
        }
        borde++;
        // Entre el blanco y el morado hay un tono intermedio: se mira un poco más allá.
        for (let n = 1; n <= 4; n++) {
          const u = x + dx * n, v = y + dy * n;
          if (u < 0 || v < 0 || u >= ancho || v >= alto) break;
          if (clase[v * ancho + u] === MORADO) { conMorado++; break; }
        }
      }
    }
    if (fin < total * 0.015 || conMorado < borde * 0.3 || fin <= (mejor?.area ?? 0)) continue;
    if (esTarjeta(e, fin)) mejor = { area: fin, esquinas: e };
  }
  return mejor && agrandar(mejor.esquinas, 1.02);
}

const lado = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y);

/** Lados opuestos parecidos, proporción de tarjeta y casi toda blanca. */
function esTarjeta([a, b, c, d]: Esquinas, area: number): boolean {
  const [arriba, derecha, abajo, izquierda] = [lado(a, b), lado(b, c), lado(c, d), lado(d, a)];
  if (Math.min(arriba, abajo) < Math.max(arriba, abajo) * 0.6 || Math.min(derecha, izquierda) < Math.max(derecha, izquierda) * 0.6) return false;
  const proporcion = (derecha + izquierda) / (arriba + abajo);
  const cuadro = Math.abs((c.x - a.x) * (d.y - b.y) - (d.x - b.x) * (c.y - a.y)) / 2;
  return proporcion > 0.6 && proporcion < 1.8 && area > cuadro * 0.6;
}

function agrandar(e: Esquinas, factor: number): Esquinas {
  const cx = e.reduce((s, p) => s + p.x, 0) / 4, cy = e.reduce((s, p) => s + p.y, 0) / 4;
  return e.map((p) => ({ x: cx + (p.x - cx) * factor, y: cy + (p.y - cy) * factor })) as Esquinas;
}

/** Tamaño de la tarjeta ya derecha, con ese ancho. */
export function altoDerecho([a, b, c, d]: Esquinas, ancho: number): number {
  return Math.round((ancho * (lado(b, c) + lado(d, a))) / (lado(a, b) + lado(c, d)));
}

/** Endereza la zona entre las cuatro esquinas, corrigiendo la perspectiva. */
export function enderezar(rgba: Uint8ClampedArray, ancho: number, alto: number, esquinas: Esquinas, salidaAncho: number, salidaAlto: number): Uint8ClampedArray<ArrayBuffer> {
  const [p0, p1, p2, p3] = esquinas;
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
  const d = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d;
  const [ax, bx, ay, by] = [p1.x - p0.x + g * p1.x, p3.x - p0.x + h * p3.x, p1.y - p0.y + g * p1.y, p3.y - p0.y + h * p3.y];
  const salida = new Uint8ClampedArray(salidaAncho * salidaAlto * 4).fill(255);
  for (let y = 0; y < salidaAlto; y++) {
    for (let x = 0; x < salidaAncho; x++) {
      const u = x / (salidaAncho - 1), v = y / (salidaAlto - 1), w = g * u + h * v + 1;
      const fx = (ax * u + bx * v + p0.x) / w, fy = (ay * u + by * v + p0.y) / w;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      if (ix < 0 || iy < 0 || ix >= ancho - 1 || iy >= alto - 1) continue;
      const mx = fx - ix, my = fy - iy, i = (iy * ancho + ix) * 4, j = i + ancho * 4, o = (y * salidaAncho + x) * 4;
      for (let k = 0; k < 3; k++) {
        salida[o + k] = (rgba[i + k]! * (1 - mx) + rgba[i + 4 + k]! * mx) * (1 - my) + (rgba[j + k]! * (1 - mx) + rgba[j + 4 + k]! * mx) * my;
      }
    }
  }
  return salida;
}
