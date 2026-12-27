import { createHash, createHmac } from "node:crypto";
import { codigoDesdeBytes } from "../../../compartido/vinculacion/codigo";

export const resumirCodigo = (codigo: string) => createHash("sha256").update(codigo).digest("hex");

/**
 * Se calcula con el secreto del servidor y el identificador del código: se puede
 * volver a ver mientras no se use, y en la base solo está su hash.
 */
export const calcularCodigo = (secreto: string, id: string) =>
  codigoDesdeBytes(createHmac("sha256", secreto).update(`veripago:caja:v1:${id}`).digest());

/** Nulo si se creó al azar, antes de esta mejora, o con otro secreto. */
export function recuperarCodigo(secreto: string, { id, hash }: { id: string; hash: string }): string | null {
  const codigo = calcularCodigo(secreto, id);
  return resumirCodigo(codigo) === hash ? codigo : null;
}
