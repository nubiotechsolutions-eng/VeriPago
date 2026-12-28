import type { EquipoAvisos, EstadoAvisos } from "../aplicacion/puertos";

const PERMISO: Record<NotificationPermission, EstadoAvisos> = { granted: "activo", denied: "bloqueado", default: "por_activar" };
export type Suscripcion = { destino: string; clave: string; secreto: string };

const aBytes = (base64: string) => Uint8Array.from(atob(base64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const iguales = (a: ArrayBuffer | null, b: Uint8Array) => a !== null && String(new Uint8Array(a)) === String(b);

/** No usa `serviceWorker.ready`: nunca responde si la página se abrió en /ingresar y pasó al panel sin recargar. */
function alActivar({ active, waiting, installing }: ServiceWorkerRegistration): Promise<void> {
  const nuevo = installing ?? waiting;
  if (active || !nuevo) return Promise.resolve();
  return new Promise((listo, fallar) => {
    const revisar = () => {
      if (nuevo.state === "activated") listo();
      if (nuevo.state === "redundant") fallar(new Error("No se pudo preparar el equipo"));
    };
    nuevo.addEventListener("statechange", revisar);
    revisar();
  });
}

/** `alcance` separa al vendedor del administrador si usan el mismo celular: cada uno recibe lo suyo. */
export function crearEquipoNavegador(alcance: "/caja" | "/panel", clavePublica: string, guardar: (s: Suscripcion) => Promise<void>): EquipoAvisos {
  const estado = (): EstadoAvisos => {
    if ("Notification" in window && "PushManager" in window && "serviceWorker" in navigator) return PERMISO[Notification.permission];
    // En iPhone solo existen con la app agregada a la pantalla de inicio.
    return /iPhone|iPad/.test(navigator.userAgent) ? "falta_instalar" : "no_disponible";
  };
  return {
    estado,
    async pedir() {
      await Notification.requestPermission();
      return estado();
    },
    async registrar() {
      const registro = await navigator.serviceWorker.register("/avisos.js", { scope: alcance });
      await alActivar(registro);
      const { pushManager } = registro;
      const clave = aBytes(clavePublica);
      let actual = await pushManager.getSubscription();
      if (actual && !iguales(actual.options.applicationServerKey, clave)) {
        await actual.unsubscribe();
        actual = null;
      }
      actual ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
      const { endpoint, keys } = actual.toJSON();
      await guardar({ destino: endpoint ?? "", clave: keys?.p256dh ?? "", secreto: keys?.auth ?? "" });
    },
  };
}
