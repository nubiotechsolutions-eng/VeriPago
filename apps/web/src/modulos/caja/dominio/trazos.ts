/** Un trazo oscuro separado de los demás: una letra, una cifra o un punto. */
export type Trazo = { x0: number; y0: number; x1: number; y1: number; puntos: number[] };

const alto = (t: Trazo) => t.y1 - t.y0 + 1;
const ancho = (t: Trazo) => t.x1 - t.x0 + 1;

/** Umbral que mejor separa tinta y papel (Otsu). El gris claro de los cuadros queda como papel. */
function umbral(gris: Uint8Array): number {
  const cuenta = new Array<number>(256).fill(0);
  for (const g of gris) cuenta[g]!++;
  const suma = cuenta.reduce((s, n, g) => s + n * g, 0);
  let mejor = -1, corte = 0, n0 = 0, s0 = 0;
  for (let g = 0; g < 255; g++) {
    n0 += cuenta[g]!;
    s0 += cuenta[g]! * g;
    const n1 = gris.length - n0;
    if (!n0 || !n1) continue;
    const entre = n0 * n1 * (s0 / n0 - (suma - s0) / n1) ** 2;
    if (entre > mejor) [mejor, corte] = [entre, g];
  }
  return corte;
}

/** Trazos de izquierda a derecha. Los que tocan el borde de arriba o abajo son de otra fila. */
export function separarTrazos(gris: Uint8Array, anchoImagen: number): Trazo[] {
  const corte = umbral(gris);
  const altoImagen = gris.length / anchoImagen;
  const visto = new Uint8Array(gris.length);
  const trazos: Trazo[] = [];
  for (let i = 0; i < gris.length; i++) {
    if (visto[i] || gris[i]! > corte) continue;
    const t: Trazo = { x0: anchoImagen, y0: altoImagen, x1: 0, y1: 0, puntos: [i] };
    visto[i] = 1;
    for (let k = 0; k < t.puntos.length; k++) {
      const x = t.puntos[k]! % anchoImagen, y = Math.floor(t.puntos[k]! / anchoImagen);
      t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x); t.y0 = Math.min(t.y0, y); t.y1 = Math.max(t.y1, y);
      for (let b = Math.max(0, y - 1); b <= Math.min(altoImagen - 1, y + 1); b++)
        for (let a = Math.max(0, x - 1); a <= Math.min(anchoImagen - 1, x + 1); a++) {
          const j = b * anchoImagen + a;
          if (!visto[j] && gris[j]! <= corte) { visto[j] = 1; t.puntos.push(j); }
        }
    }
    if (t.y0 > 0 && t.y1 < altoImagen - 1 && t.puntos.length > 8) trazos.push(t);
  }
  return trazos.sort((a, b) => a.x0 - b.x0);
}

/** Las tres cifras del código: del mismo alto y a la misma distancia. Con otra cosa, nada. */
export function trazosDelCodigo(trazos: Trazo[]): Trazo[] {
  const mayor = Math.max(0, ...trazos.map(alto));
  const c = trazos.filter((t) => alto(t) > mayor * 0.6);
  if (c.length !== 3 || c.some((t) => ancho(t) > alto(t) * 1.1)) return [];
  const centro = (t: Trazo) => (t.x0 + t.x1) / 2;
  const [a, b] = [centro(c[1]!) - centro(c[0]!), centro(c[2]!) - centro(c[1]!)];
  return Math.max(a, b) < Math.min(a, b) * 1.6 ? c : [];
}

/** Lo que sigue a "S/". La barra se reconoce por su inclinación; puede venir pegada a la S. */
export function trazosDelMonto(trazos: Trazo[], anchoImagen: number): Trazo[] {
  const [s, barra] = trazos;
  if (!s || !barra) return [];
  // Una S gruesa sola es casi tan ancha como alta; con la barra pegada, siempre más ancha.
  const pegada = ancho(s) > alto(s) * 1.05;
  if (!pegada && !esBarra(barra, anchoImagen)) return [];
  const resto = trazos.slice(pegada ? 1 : 2);
  const mayor = Math.max(0, ...resto.map(alto));
  const cifras: Trazo[] = [];
  for (const t of resto) {
    const previo = cifras.at(-1);
    if (previo && t.x0 - previo.x1 > mayor * 0.8) break;
    cifras.push(t);
  }
  return cifras;
}

function esBarra(t: Trazo, anchoImagen: number): boolean {
  const media = (desde: number, hasta: number) => {
    const xs = t.puntos.filter((p) => { const y = Math.floor(p / anchoImagen); return y >= desde && y <= hasta; }).map((p) => p % anchoImagen);
    return xs.reduce((s, x) => s + x, 0) / xs.length;
  };
  const cuarto = alto(t) / 4;
  return ancho(t) < alto(t) * 0.7 && media(t.y0, t.y0 + cuarto) - media(t.y1 - cuarto, t.y1) > alto(t) * 0.08;
}
