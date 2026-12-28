import { createECDH, createHmac } from "node:crypto";

export type ClavesPush = { publica: string; privada: string };

/**
 * Las claves que identifican al servidor ante Google y Apple salen de la clave
 * secreta: no hay otra que configurar ni perder. Si la secreta cambia, cada
 * equipo se vuelve a anotar solo al abrir la app.
 */
export function derivarClaves(secreta: string): ClavesPush {
  const curva = createECDH("prime256v1");
  for (let i = 0; ; i++) {
    try {
      curva.setPrivateKey(createHmac("sha256", secreta).update(`veripago-push:${i}`).digest());
      return { publica: curva.getPublicKey("base64url"), privada: curva.getPrivateKey().toString("base64url").padStart(43, "A") };
    } catch {
      // Casi imposible: ese número no sirve como clave. Se prueba el siguiente.
    }
  }
}
