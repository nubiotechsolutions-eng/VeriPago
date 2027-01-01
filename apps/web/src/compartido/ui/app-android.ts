import { PAQUETE_ANDROID } from "../vinculacion/app-android";

const MARCA = "veripago-en-app";

/** Solo la primera página sabe que la abrió la app: se recuerda mientras siga abierta. */
export function enAppAndroid(): boolean {
  try {
    if (document.referrer.startsWith(`android-app://${PAQUETE_ANDROID}`)) sessionStorage.setItem(MARCA, "si");
    return sessionStorage.getItem(MARCA) !== null;
  } catch {
    return false;
  }
}
