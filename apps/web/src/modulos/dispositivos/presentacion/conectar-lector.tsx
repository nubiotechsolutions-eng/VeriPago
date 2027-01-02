"use client";

import { useSyncExternalStore } from "react";
import { BOTON, BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { Entrada } from "../../../compartido/ui/entrada";
import { abrirEnApp, DESCARGA_ANDROID, faltaLaApp, leerCredencial } from "../../../compartido/vinculacion/app-android";

function escuchar(alCambiar: () => void) {
  window.addEventListener("hashchange", alCambiar);
  return () => window.removeEventListener("hashchange", alCambiar);
}

/** A donde lleva el QR del panel, en el celular que recibe los Yapes. */
export function ConectarLector() {
  const hash = useSyncExternalStore(escuchar, () => location.hash, () => null);
  const android = useSyncExternalStore(escuchar, () => /Android/.test(navigator.userAgent), () => true);
  const credencial = hash === null ? null : leerCredencial(hash);
  if (hash !== null && !credencial) {
    return <Entrada titulo="Enlace incompleto" texto="Vuelve al panel, abre Sucursales y escanea otra vez el QR." />;
  }
  if (!android) {
    return <Entrada titulo="Ábrelo en un Android" texto="Escanea el QR con el celular Android que recibe los Yapes." />;
  }
  return (
    <Entrada titulo="Vincular este celular" texto="Hazlo en el celular que recibe los Yapes.">
      {hash !== null && faltaLaApp(hash) && (
        <p role="alert" className="mt-4 rounded-lg border border-borde p-3 font-semibold">
          Este celular no tiene la app VeriPago o tiene una versión antigua. Descárgala e instálala en el paso 1 y vuelve a tocar Vincular.
        </p>
      )}
      <ol className="mt-4 list-decimal space-y-4 pl-5">
        <li>
          Si todavía no la tienes, o no sabes si es la última, instala la app.
          <a href={DESCARGA_ANDROID} className={`${BOTON_SECUNDARIO} mt-2 w-full`}>Descargar VeriPago para Android</a>
        </li>
        <li>
          Vuelve a esta página y toca:
          <a href={credencial ? abrirEnApp(location.origin, credencial) : undefined} className={`${BOTON} mt-2 block text-center`}>Vincular este celular</a>
        </li>
      </ol>
    </Entrada>
  );
}
