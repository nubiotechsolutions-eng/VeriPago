export const PAQUETE_ANDROID = "pe.nubio.veripago";
export const DESCARGA_ANDROID = "/veripago.apk";
const FORMATO = /^[\w-]{43}$/;
const FALTA = "&falta";

/** Lo que lleva el QR. Va tras "#": el navegador no envía esa parte al servidor ni a sus registros. */
export const enlaceLector = (urlApp: string, credencial: string) => `${new URL(urlApp).origin}/conectar#c=${credencial}`;

export function leerCredencial(hash: string): string | null {
  const valor = /^#c=([^&]+)(?:&falta)?$/.exec(hash)?.[1] ?? "";
  return FORMATO.test(valor) ? valor : null;
}

/** El navegador volvió aquí porque la app no está instalada o es una versión que no sabe vincularse. */
export const faltaLaApp = (hash: string) => hash.endsWith(FALTA);

/**
 * Nombra el paquete: ninguna otra app puede recibir la credencial.
 * Sin la dirección de vuelta, Chrome buscaría la app en Play Store, donde no está.
 */
export const abrirEnApp = (urlApp: string, credencial: string) =>
  `intent://vincular?c=${credencial}#Intent;scheme=veripago;package=${PAQUETE_ANDROID};S.browser_fallback_url=${encodeURIComponent(enlaceLector(urlApp, credencial) + FALTA)};end`;

/** La pantalla del lector en la app. Solo la ofrece el panel del administrador. */
export const abrirLector = (urlApp: string) =>
  `intent://lector#Intent;scheme=veripago;package=${PAQUETE_ANDROID};S.browser_fallback_url=${encodeURIComponent(`${new URL(urlApp).origin}/panel/sucursales`)};end`;
