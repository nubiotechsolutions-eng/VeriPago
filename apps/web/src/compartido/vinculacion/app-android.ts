export const PAQUETE_ANDROID = "pe.nubio.veripago";
export const DESCARGA_ANDROID = "/veripago.apk";
const FORMATO = /^[\w-]{43}$/;

/** Lo que lleva el QR. Va tras "#": el navegador no envía esa parte al servidor ni a sus registros. */
export const enlaceLector = (urlApp: string, credencial: string) => `${new URL(urlApp).origin}/conectar#c=${credencial}`;

export function leerCredencial(hash: string): string | null {
  const valor = /^#c=([^&]+)$/.exec(hash)?.[1] ?? "";
  return FORMATO.test(valor) ? valor : null;
}

/** Nombra el paquete: ninguna otra app puede recibir la credencial. */
export const abrirEnApp = (credencial: string) => `intent://vincular?c=${credencial}#Intent;scheme=veripago;package=${PAQUETE_ANDROID};end`;
