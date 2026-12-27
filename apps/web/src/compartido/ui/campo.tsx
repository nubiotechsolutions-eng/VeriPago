import type { ComponentProps } from "react";

export function Campo({ etiqueta, ayuda, ...entrada }: { etiqueta: string; ayuda?: string } & ComponentProps<"input">) {
  return (
    <label className="block font-semibold">
      {etiqueta}
      <input
        // Un nombre hecho solo de espacios no vale.
        {...(entrada.required && (entrada.type ?? "text") === "text" && { pattern: ".*\\S.*", title: "Escribe al menos una letra o número." })}
        {...entrada}
        className="mt-1 block w-full rounded-lg border-2 border-slate-500 bg-superficie p-3 font-normal"
      />
      {ayuda && <span className="mt-1 block text-sm font-normal text-slate-600">{ayuda}</span>}
    </label>
  );
}

export const BOTON = "rounded-lg bg-boton px-4 py-3 font-semibold text-white disabled:opacity-60";
