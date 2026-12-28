import { describe, expect, it } from "vitest";
import { separarTrazos, trazosDelCodigo, trazosDelMonto, type Trazo } from "./trazos";

const ANCHO = 200;
const trazo = (x0: number, x1: number, y0: number, y1: number, inclinado = false): Trazo => {
  const puntos: number[] = [];
  for (let y = y0; y <= y1; y++) puntos.push(y * ANCHO + (inclinado ? Math.round(x1 - ((y - y0) / (y1 - y0)) * (x1 - x0)) : x0));
  return { x0, x1, y0, y1, puntos };
};

describe("trazos de la foto", () => {
  it("separa la tinta del cuadro gris y descarta lo que viene de otra fila", () => {
    const gris = new Uint8Array(ANCHO * 40).fill(255);
    const pintar = (x0: number, x1: number, y0: number, y1: number, tono: number) => {
      for (let y = y0; y <= y1; y++) gris.fill(tono, y * ANCHO + x0, y * ANCHO + x1 + 1);
    };
    pintar(20, 60, 2, 37, 236);
    pintar(35, 42, 10, 30, 30);
    pintar(100, 110, 0, 12, 30);
    expect(separarTrazos(gris, ANCHO).map((t) => [t.x0, t.x1, t.y0, t.y1])).toEqual([[35, 42, 10, 30]]);
  });

  it("el código son tres cifras a la misma distancia", () => {
    const tres = [trazo(10, 20, 5, 25), trazo(50, 60, 5, 25), trazo(90, 100, 5, 25)];
    expect(trazosDelCodigo(tres)).toEqual(tres);
    expect(trazosDelCodigo(tres.slice(1))).toEqual([]);
    expect(trazosDelCodigo([...tres, trazo(130, 140, 5, 25)])).toEqual([]);
    expect(trazosDelCodigo([tres[0]!, tres[1]!, trazo(150, 160, 5, 25)])).toEqual([]);
  });

  it("el monto empieza después de la barra y termina en el primer hueco", () => {
    const s = trazo(0, 12, 5, 25), barra = trazo(14, 24, 5, 27, true), uno = trazo(32, 40, 5, 35), cinco = trazo(44, 58, 5, 35);
    expect(trazosDelMonto([s, barra, uno, cinco, trazo(120, 130, 5, 35)], ANCHO)).toEqual([uno, cinco]);
    // S y barra pegadas en un solo trazo.
    expect(trazosDelMonto([trazo(0, 24, 5, 25), uno], ANCHO)).toEqual([uno]);
    // Una S gruesa con su barra suelta: la barra no es un 1.
    expect(trazosDelMonto([trazo(0, 19, 5, 25), barra, uno], ANCHO)).toEqual([uno]);
    // Sin barra reconocible no se adivina.
    expect(trazosDelMonto([s, uno, cinco], ANCHO)).toEqual([]);
  });
});
