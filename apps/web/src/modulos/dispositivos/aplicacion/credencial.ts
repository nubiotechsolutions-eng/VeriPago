import { createHash, createHmac } from "node:crypto";

export const resumirCredencial = (credencial: string) => createHash("sha256").update(credencial).digest("hex");

export interface LectoresSucursal {
  /** Cuántos celulares tuvo la sucursal, y el hash del que está vigente. */
  leer(sucursalId: string): Promise<{ total: number; hashVigente: string | null }>;
}

/**
 * La credencial se calcula con el secreto del servidor, así el dueño puede verla
 * cuando quiera sin guardarla: en la base solo está su hash. Cada celular nuevo
 * usa el número siguiente y obtiene una distinta.
 */
function calcular(secreto: string, sucursalId: string, numero: number): string {
  return createHmac("sha256", secreto).update(`veripago:lector:v1:${sucursalId}:${numero}`).digest("base64url");
}

export async function siguienteCredencial(secreto: string, lectores: LectoresSucursal, sucursalId: string) {
  const { total } = await lectores.leer(sucursalId);
  const credencial = calcular(secreto, sucursalId, total);
  return { credencial, hash: resumirCredencial(credencial) };
}

/** Nulo si no hay celular, o si se vinculó con una credencial al azar o con otro secreto. */
export async function credencialVigente(secreto: string, lectores: LectoresSucursal, sucursalId: string) {
  const { total, hashVigente } = await lectores.leer(sucursalId);
  if (!hashVigente) return null;
  const credencial = calcular(secreto, sucursalId, total - 1);
  return resumirCredencial(credencial) === hashVigente ? credencial : null;
}
