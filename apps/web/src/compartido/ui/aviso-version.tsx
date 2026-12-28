"use client";

import { useEffect, useRef, useState } from "react";
import { BOTON } from "./campo";
// Va en todas las páginas: así no se pierde la oferta de instalar que Chrome hace al cargar.
import "./instalacion";

const CADA = 30 * 60_000;
const PAUSA = 60_000;
/** Fuera este tiempo ya no se estaba usando. La cámara también la oculta, pero mucho menos. */
const AUSENCIA = 5 * 60_000;

async function hayOtra(): Promise<boolean> {
  try {
    const respuesta = await fetch("/api/v1/version", { cache: "no-store" });
    if (!respuesta.ok) return false;
    const { version } = (await respuesta.json()) as { version?: string };
    return Boolean(version) && version !== process.env.VERSION_WEB;
  } catch {
    return false;
  }
}

/** Si se publicó otra versión: en uso, pregunta; al volver tras un rato, se actualiza sola. */
export function AvisoVersion() {
  const [disponible, setDisponible] = useState(false);
  const callarHasta = useRef(0);

  useEffect(() => {
    let ultima = Date.now();
    let oculta = 0;
    const revisar = async (sola: boolean) => {
      ultima = Date.now();
      if (!(await hayOtra())) return;
      if (sola) location.reload();
      else if (Date.now() >= callarHasta.current) setDisponible(true);
    };
    const alCambiar = () => {
      if (document.hidden) {
        oculta = Date.now();
        return;
      }
      const ausente = oculta > 0 && Date.now() - oculta > AUSENCIA;
      if (ausente || Date.now() - ultima > PAUSA) void revisar(ausente);
    };
    const reloj = setInterval(() => !document.hidden && void revisar(false), CADA);
    document.addEventListener("visibilitychange", alCambiar);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alCambiar);
    };
  }, []);

  if (!disponible) return null;
  return (
    <section role="status" aria-label="Versión nueva" className="fixed inset-x-0 bottom-20 z-50 mx-auto w-full max-w-md px-3 lg:bottom-4">
      <div className="rounded-xl border-2 border-marca bg-superficie p-4 shadow-xl">
        <p className="font-semibold text-tinta">Hay una versión nueva</p>
        <p className="text-slate-700">Actualiza para usar los últimos cambios.</p>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => location.reload()} className={`${BOTON} grow basis-0`}>Actualizar</button>
          <button type="button" onClick={() => { callarHasta.current = Date.now() + CADA - PAUSA; setDisponible(false); }} className="grow basis-0 rounded-lg border border-slate-400 px-4 py-2 font-semibold text-tinta hover:bg-slate-50">Después</button>
        </div>
      </div>
    </section>
  );
}
