import Link from "next/link";
import { BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { Icono } from "../../../compartido/ui/iconos";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import { primerosPasos } from "../dominio/primeros-pasos";

/** Guía para un local nuevo. Se marca y desaparece sola. */
export function PrimerosPasos({ sucursal }: { sucursal: Parameters<typeof primerosPasos>[0] }) {
  const pasos = primerosPasos(sucursal);
  if (pasos.length === 0) return null;
  const siguiente = pasos.find((p) => !p.listo);
  return (
    <section aria-label="Primeros pasos" className={`${TARJETA} p-4 motion-safe:animate-aparecer lg:p-5`}>
      <h3 className="text-lg font-bold text-tinta">Deja listo este local</h3>
      <p className="text-slate-600">{pasos.filter((p) => p.listo).length} de {pasos.length} pasos listos. Se marcan solos.</p>
      <ol className="mt-3 divide-y divide-borde">
        {pasos.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
            <Icono nombre={p.listo ? "listo" : "espera"} className={`size-7 ${p.listo ? "text-exito" : "text-slate-500"}`} />
            <span className="min-w-0 grow basis-52">
              <span className={`block font-semibold ${p.listo ? "text-slate-600" : "text-tinta"}`}>{p.titulo}<span className="sr-only">{p.listo ? ": listo" : ": pendiente"}</span></span>
              {!p.listo && <span className="block text-sm text-slate-600">{p.ayuda}</span>}
            </span>
            {p === siguiente && p.accion && <Link href={p.accion.destino} className={BOTON_SECUNDARIO}>{p.accion.texto}</Link>}
          </li>
        ))}
      </ol>
    </section>
  );
}
