import { describe, expect, it } from "vitest";
import { altoDerecho, buscarTarjeta, enderezar, type Esquinas } from "./tarjeta";

const [ANCHO, ALTO] = [200, 260];

/** Mesa gris, pantalla morada y tarjeta blanca inclinada. */
function foto(conMorado = true) {
  const p = new Uint8ClampedArray(ANCHO * ALTO * 4).fill(255);
  for (let y = 0; y < ALTO; y++) {
    for (let x = 0; x < ANCHO; x++) {
      const u = x - y * 0.1, i = (y * ANCHO + x) * 4;
      const tarjeta = u >= 50 && u < 130 && y >= 80 && y < 180;
      const pantalla = u >= 30 && u < 150 && y >= 20 && y < 240;
      p.set(tarjeta ? [240, 238, 242] : pantalla && conMorado ? [100, 10, 128] : [60, 55, 50], i);
    }
  }
  return p;
}

describe("tarjeta de Yape en la foto", () => {
  it("encuentra sus esquinas y la endereza", () => {
    const e = buscarTarjeta(foto(), ANCHO, ALTO)!;
    const esperadas: Esquinas = [{ x: 58, y: 80 }, { x: 137, y: 80 }, { x: 147, y: 179 }, { x: 68, y: 179 }];
    e.forEach((p, i) => {
      expect(Math.abs(p.x - esperadas[i]!.x)).toBeLessThan(4);
      expect(Math.abs(p.y - esperadas[i]!.y)).toBeLessThan(4);
    });
    const alto = altoDerecho(e, 80);
    const recta = enderezar(foto(), ANCHO, ALTO, e, 80, alto);
    for (const [x, y] of [[6, 6], [73, 6], [6, alto - 7], [73, alto - 7]] as const) expect(recta[(y * 80 + x) * 4]).toBeGreaterThan(200);
  });

  it("un papel blanco sin fondo morado no es la tarjeta", () => {
    expect(buscarTarjeta(foto(false), ANCHO, ALTO)).toBeNull();
  });
});
