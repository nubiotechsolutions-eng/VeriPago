import type { ComponentProps } from "react";

export function Campo({ etiqueta, ayuda, ...entrada }: { etiqueta: string; ayuda?: string } & ComponentProps<"input">) {
  return (
    <label className="block font-semibold">
      {etiqueta}
      <input {...entrada} className="mt-1 block w-full rounded-lg border-2 border-stone-500 bg-white p-3 font-normal" />
      {ayuda && <span className="mt-1 block text-sm font-normal text-stone-600">{ayuda}</span>}
    </label>
  );
}

export const BOTON = "rounded-lg bg-green-900 px-4 py-3 font-semibold text-white disabled:opacity-60";
