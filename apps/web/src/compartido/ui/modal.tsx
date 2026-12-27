"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

const ENFOCABLES = "a[href], button:not(:disabled), input:not(:disabled), select, textarea";

/** No usa <dialog>: taparía el aviso de un pago nuevo, que debe verse y poder pulsarse. */
export function Modal({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  const id = useId();
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const anterior = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    (caja.current?.querySelector<HTMLElement>("input") ?? caja.current)?.focus();
    return () => {
      document.body.style.overflow = overflow;
      if (anterior instanceof HTMLElement) anterior.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 sm:items-center sm:p-4" onPointerDown={(x) => x.target === x.currentTarget && cerrar()}>
      <div
        ref={caja} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-superficie p-5 shadow-2xl outline-none sm:max-w-md sm:rounded-2xl"
        onKeyDown={(x) => {
          if (x.key === "Escape") cerrar();
          if (x.key !== "Tab") return;
          const todos = [...x.currentTarget.querySelectorAll<HTMLElement>(ENFOCABLES)];
          const [primero, ultimo] = [todos[0], todos.at(-1)];
          const desde = document.activeElement;
          if (x.shiftKey && (desde === primero || desde === x.currentTarget)) { x.preventDefault(); ultimo?.focus(); }
          else if (!x.shiftKey && desde === ultimo) { x.preventDefault(); primero?.focus(); }
        }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={id} className="min-w-0 break-words text-xl font-bold text-tinta">{titulo}</h2>
          <button type="button" onClick={cerrar} aria-label="Cerrar ventana" className="-mr-2 -mt-1 rounded-lg px-3 py-1 text-2xl leading-none text-slate-600 hover:bg-slate-100">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
