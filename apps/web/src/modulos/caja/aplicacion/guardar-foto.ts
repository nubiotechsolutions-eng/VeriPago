import type { FuenteCaja, LectorFoto } from "./puertos";

/** El pago ya está confirmado: si la foto no se puede guardar, no se molesta al vendedor. */
export async function guardarFoto(fuente: Pick<FuenteCaja, "guardarFoto">, lector: Pick<LectorFoto, "achicar">, intento: string, foto: Blob) {
  try {
    const liviana = await lector.achicar(foto);
    for (let i = 0; i < 3; i++) {
      try {
        return await fuente.guardarFoto(intento, liviana);
      } catch {
        await new Promise((listo) => setTimeout(listo, 3_000 * (i + 1)));
      }
    }
  } catch {
    // Imagen dañada: no hay nada que guardar.
  }
}
