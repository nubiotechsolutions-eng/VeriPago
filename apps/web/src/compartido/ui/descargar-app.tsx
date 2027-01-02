"use client";

import { useState, useSyncExternalStore } from "react";
import { BOTON, BOTON_SECUNDARIO } from "./botones";
import { Icono } from "./iconos";
import { escucharInstalacion, instalar, leerInstalacion, marcarInstalada } from "./instalacion";
import { Modal } from "./modal";

/** `descargar` es nulo si la app ya está instalada o no se puede instalar. `ventana` son los pasos para iPhone. */
export function useDescargarApp() {
  const forma = useSyncExternalStore(escucharInstalacion, leerInstalacion, () => null);
  const [pasos, setPasos] = useState(false);
  const descargar = forma && (() => (forma === "directa" ? void instalar() : setPasos(true)));
  const ventana = forma === "iphone" && pasos && (
    <Modal titulo="Descargar app en tu iPhone" cerrar={() => setPasos(false)}>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Toca <strong>Compartir</strong>, el cuadrado con una flecha hacia arriba.</li>
        <li>Elige <strong>Agregar a inicio</strong> y luego <strong>Agregar</strong>.</li>
        <li>Abre la app desde su ícono. Ahí podrás activar las notificaciones.</li>
      </ol>
      <button type="button" onClick={() => setPasos(false)} className={`${BOTON} mt-5 w-full`}>Entendido</button>
      <button type="button" onClick={marcarInstalada} className={`${BOTON_SECUNDARIO} mt-2 w-full`}>Ya la tengo</button>
    </Modal>
  );
  return { descargar, ventana };
}

export function DescargarApp({ className = "" }: { className?: string }) {
  const { descargar, ventana } = useDescargarApp();
  if (!descargar) return null;
  return (
    <>
      <button
        type="button" onClick={descargar}
        className={`${BOTON_SECUNDARIO} ${className}`}
      >
        <span className="flex items-center justify-center gap-2"><Icono nombre="descargar" />Descargar app</span>
      </button>
      {ventana}
    </>
  );
}
