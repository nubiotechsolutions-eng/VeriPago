import QRCode from "qrcode";
import { enlaceLector } from "../compartido/vinculacion/app-android";
import { enlaceCaja } from "../compartido/vinculacion/codigo";
import { recuperarCodigo } from "../modulos/terminales/aplicacion/codigo-caja";
import { entorno } from "./servidor";

/** Lo que necesita el celular que recibe los Yapes: el QR para la app, o los datos para MacroDroid. */
export async function conexion(credencial: string) {
  const base = new URL(entorno.NEXT_PUBLIC_APP_URL).origin;
  const enlace = enlaceLector(base, credencial);
  return { credencial, enlace, qr: await QRCode.toDataURL(enlace, { width: 480, margin: 2 }), urlAviso: `${base}/api/v1/macrodroid`, urlSenal: `${base}/api/v1/senal` };
}

async function mostrarAcceso(codigo: string) {
  const enlace = enlaceCaja(entorno.NEXT_PUBLIC_APP_URL, codigo);
  return { codigo, enlace, qr: await QRCode.toDataURL(enlace, { width: 480, margin: 2 }) };
}

/** Nunca muestra uno que no coincida con el hash guardado. */
export async function mostrarCodigoVendedor(c: { id: string; nombre: string; hash: string }) {
  const codigo = recuperarCodigo(entorno.SUPABASE_SECRET_KEY, c);
  return { id: c.id, nombre: c.nombre, acceso: codigo ? await mostrarAcceso(codigo) : null };
}
