"use client";

import { useSyncExternalStore } from "react";
import { BOTON } from "../../../compartido/ui/campo";
import { Entrada } from "../../../compartido/ui/entrada";
import { abrirEnApp, DESCARGA_ANDROID, leerCredencial } from "../../../compartido/vinculacion/app-android";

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
      <ol className="mt-4 list-decimal space-y-4 pl-5">
        <li>
          Si todavía no la tienes, instala la app.
          <a href={DESCARGA_ANDROID} className="mt-1 block font-semibold text-marca underline">Descargar VeriPago para Android</a>
        </li>
        <li>
          Vuelve a esta página y toca:
          <a href={credencial ? abrirEnApp(credencial) : undefined} className={`${BOTON} mt-2 block text-center`}>Vincular este celular</a>
        </li>
      </ol>
    </Entrada>
  );
}
