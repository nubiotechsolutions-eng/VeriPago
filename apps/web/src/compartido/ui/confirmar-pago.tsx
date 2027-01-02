"use client";

import { BOTON_SECUNDARIO } from "./botones";
import { MensajeError } from "./mensaje-error";
import { useAccion } from "./usar-accion";

export type ConfirmarPago = (id: string) => Promise<{ error: string } | null>;

/** Marca el pago como atendido. Al terminar bien, quien lo muestra se actualiza solo. */
export function BotonConfirmar({ id, confirmar, alTerminar, alEmpezar, className = "" }: {
  id: string; confirmar: ConfirmarPago; alTerminar?: () => void; alEmpezar?: () => void; className?: string;
}) {
  const { ocupado, error, ejecutar } = useAccion("No se pudo confirmar. Intenta otra vez.");
  return (
    <span className={className}>
      <button
        type="button" disabled={ocupado} className={`${BOTON_SECUNDARIO} w-full max-md:min-h-11 md:px-2 md:py-1`}
        onClick={() => {
          alEmpezar?.();
          void ejecutar(() => confirmar(id), alTerminar);
        }}
      >
        {ocupado ? "Confirmando…" : "Confirmar"}
      </button>
      <MensajeError texto={error} className="mt-1 text-sm" />
    </span>
  );
}
