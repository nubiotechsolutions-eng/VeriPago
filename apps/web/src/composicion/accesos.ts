import QRCode from "qrcode";
import { enlaceCaja } from "../compartido/vinculacion/codigo";
import { entorno } from "./servidor";

/** Lo que se copia en el celular que recibe los Yapes. */
export function conexion(credencial: string) {
  const base = new URL(entorno.NEXT_PUBLIC_APP_URL).origin;
  return { credencial, urlAviso: `${base}/api/v1/macrodroid`, urlSenal: `${base}/api/v1/senal` };
}

export async function mostrarAcceso(codigo: string) {
  const enlace = enlaceCaja(entorno.NEXT_PUBLIC_APP_URL, codigo);
  return { codigo, enlace, qr: await QRCode.toDataURL(enlace, { width: 480, margin: 2 }) };
}
