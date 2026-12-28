"use client";

import { useState, useSyncExternalStore } from "react";
import { BOTON } from "./campo";
import { Icono } from "./iconos";
import { escucharInstalacion, instalar, leerInstalacion, marcarInstalada } from "./instalacion";
import { Modal } from "./modal";

/** Solo aparece si la app se puede instalar y aún no está instalada. */
export function DescargarApp({ className = "" }: { className?: string }) {
  const forma = useSyncExternalStore(escucharInstalacion, leerInstalacion, () => null);
  const [pasos, setPasos] = useState(false);
  if (!forma) return null;
  return (
    <>
      <button
        type="button" onClick={() => (forma === "directa" ? void instalar() : setPasos(true))}
        className={`flex items-center justify-center gap-2 rounded-lg border-2 border-marca bg-superficie px-4 py-3 font-semibold text-marca hover:bg-marca-suave ${className}`}
      >
        <Icono nombre="descargar" />Descargar app
      </button>
      {pasos && (
        <Modal titulo="Descargar app en tu iPhone" cerrar={() => setPasos(false)}>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Toca <strong>Compartir</strong>, el cuadrado con una flecha hacia arriba.</li>
            <li>Elige <strong>Agregar a inicio</strong> y luego <strong>Agregar</strong>.</li>
            <li>Abre la app desde su ícono. Ahí podrás activar las notificaciones.</li>
          </ol>
          <button type="button" onClick={() => setPasos(false)} className={`${BOTON} mt-5 w-full`}>Entendido</button>
          <button type="button" onClick={marcarInstalada} className="mt-2 w-full p-3 font-semibold text-marca underline">Ya la tengo</button>
        </Modal>
      )}
    </>
  );
}
