"use client";

import { useState } from "react";

export type ConfirmarPago = (id: string) => Promise<{ error: string } | null>;

/** Marca el pago como atendido. Al terminar bien, quien lo muestra se actualiza solo. */
export function BotonConfirmar({ id, confirmar, alTerminar, alEmpezar, className = "" }: {
  id: string; confirmar: ConfirmarPago; alTerminar?: () => void; alEmpezar?: () => void; className?: string;
}) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className={className}>
      <button
        type="button" disabled={ocupado} className="w-full rounded-lg border-2 border-marca px-2 py-2 font-semibold text-marca hover:bg-marca-suave disabled:opacity-60 md:py-1"
        onClick={async () => {
          alEmpezar?.();
          setOcupado(true);
          setError("");
          const r = await confirmar(id).catch(() => ({ error: "No se pudo confirmar. Intenta otra vez." }));
          setOcupado(false);
          if (r) setError(r.error);
          else alTerminar?.();
        }}
      >
        {ocupado ? "Confirmando…" : "Confirmar"}
      </button>
      {error && <span role="alert" className="mt-1 block text-sm text-red-800">{error}</span>}
    </span>
  );
}
