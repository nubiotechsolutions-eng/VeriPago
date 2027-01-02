/** Así responde una acción que no se pudo hacer. */
export type Fallo = { error: string };

export const esFallo = (r: unknown): r is Fallo => typeof r === "object" && r !== null && "error" in r;

/** Una falla de red o del servidor se convierte en un mensaje para la persona. */
export async function intentar<R>(accion: () => Promise<R>, siFalla: string): Promise<R | Fallo> {
  try {
    return await accion();
  } catch {
    return { error: siFalla };
  }
}
