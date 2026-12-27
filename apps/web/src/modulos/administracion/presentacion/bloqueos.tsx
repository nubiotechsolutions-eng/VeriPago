"use client";

import { mostrarHora } from "../../../compartido/fechas/fechas";
import { Confirmar } from "../../../compartido/ui/confirmar";
import type { BloqueoActivo } from "../aplicacion/puertos";

export type Desbloquear = (id: string) => Promise<{ error: string } | null>;

export function Bloqueos({ bloqueos, desbloquear }: { bloqueos: BloqueoActivo[]; desbloquear: Desbloquear }) {
  if (bloqueos.length === 0) return null;
  return (
    <section aria-label="Accesos bloqueados" className="mt-4 rounded-xl border-2 border-amber-600 bg-amber-50 p-5">
      <h2 className="text-xl font-bold">Accesos bloqueados</h2>
      <p>Por 5 intentos fallidos. Se desbloquean solos a la hora indicada. Antes de desbloquear, confirma que era la persona correcta.</p>
      <ul>
        {bloqueos.map((b) => (
          <li key={b.id} className="mt-2 flex flex-wrap items-center justify-between gap-x-4 border-t border-amber-300 pt-2">
            <span className="break-all">
              <strong>{b.tipo === "codigo" ? "Código de vendedor" : (b.correo ?? "Correo sin cuenta")}</strong> · hasta las {mostrarHora(b.hasta)}
            </span>
            <Confirmar texto="Desbloquear" pregunta="Podrá intentar otra vez ahora." accion={() => desbloquear(b.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
