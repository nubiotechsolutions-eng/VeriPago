import { createHash, randomBytes } from "node:crypto";

export const resumirCredencial = (credencial: string) => createHash("sha256").update(credencial).digest("hex");

/** 32 bytes al azar. Se muestra una vez; solo se guarda su hash. */
export function crearCredencial() {
  const credencial = randomBytes(32).toString("base64url");
  return { credencial, hash: resumirCredencial(credencial) };
}
