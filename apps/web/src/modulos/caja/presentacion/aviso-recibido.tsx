import { useEffect, useState } from "react";
import { BotonCerrar } from "../../../compartido/ui/boton-cerrar";
import { Icono } from "../../../compartido/ui/iconos";
import { activarSonido, anunciarRecibido } from "./sonido";
import { llegoPago, type DatosCaja } from "../dominio/caja";

const DURACION = 10_000;

/** Dice que llegó un pago, pero no cuál: para saberlo hay que validarlo. */
export function AvisoRecibido({ datos }: { datos: DatosCaja }) {
  const [anteriores, setAnteriores] = useState(datos);
  const [aviso, setAviso] = useState<string | null>(null);
  if (anteriores !== datos) {
    setAnteriores(datos);
    if (llegoPago(anteriores, datos)) setAviso(datos.ultimoPagoEn);
  }
  // El primer toque en cualquier parte permite la voz.
  useEffect(() => {
    document.addEventListener("click", activarSonido);
    return () => document.removeEventListener("click", activarSonido);
  }, []);
  useEffect(() => {
    if (!aviso) return;
    anunciarRecibido();
    const reloj = setTimeout(() => setAviso(null), DURACION);
    return () => clearTimeout(reloj);
  }, [aviso]);

  return (
    <section aria-label="Pago recibido" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-50 mx-auto w-full max-w-md px-3">
      {aviso && (
        <div className="pointer-events-auto flex items-start gap-3 rounded-xl border-2 border-marca bg-superficie p-4 shadow-xl">
          <Icono nombre="espera" className="mt-1 size-6 shrink-0 text-marca" />
          <div className="grow">
            <p className="text-lg font-bold text-tinta">Pago recibido</p>
            <p className="text-slate-700">Valídalo con la foto o el código de tu cliente.</p>
          </div>
          <BotonCerrar etiqueta="Cerrar aviso" alPulsar={() => setAviso(null)} />
        </div>
      )}
    </section>
  );
}
