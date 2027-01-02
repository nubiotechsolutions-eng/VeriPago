import type { ReactNode } from "react";

/** Abre la cámara o la galería del equipo. */
export function ElegirFoto({ clase, camara = false, alElegir, children }: { clase: string; camara?: boolean; alElegir: (foto: File | undefined) => void; children: ReactNode }) {
  return (
    <label className={`${clase} flex cursor-pointer items-center justify-center text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-marca`}>
      {children}
      <input
        type="file" accept="image/jpeg,image/png,image/webp" {...(camara && { capture: "environment" as const })} className="sr-only"
        onChange={(x) => {
          alElegir(x.target.files?.[0]);
          // Permite elegir otra vez la misma imagen.
          x.target.value = "";
        }}
      />
    </label>
  );
}
