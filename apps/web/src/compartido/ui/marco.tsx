import Link from "next/link";
import type { ReactNode } from "react";
import { BotonTema } from "./boton-tema";
import { Icono, type NombreIcono } from "./iconos";
import { Marca } from "./marca";

/** Sin destino, la sección todavía no existe y se muestra como "Pronto". */
export type Seccion = { texto: string; icono: NombreIcono; destino?: string; actual?: boolean; alPulsar?: () => void };

/** Estructura común: menú a la izquierda en PC, barra inferior en celular, al alcance del pulgar. */
export function Marco({ secciones, barra, children }: { secciones: Seccion[]; barra: ReactNode; children: ReactNode }) {
  const visibles = secciones.filter((s) => s.destino ?? s.alPulsar);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[215px_minmax(0,1fr)]">
      <aside className="hidden border-r border-borde bg-superficie lg:block">
        <div className="sticky top-0">
          <div className="flex h-[70px] items-center border-b border-borde px-5"><Marca /></div>
          <nav aria-label="Secciones" className="space-y-1 py-4 pr-3">
            {secciones.map((s) => <Enlace key={`${s.texto}${s.destino}`} seccion={s} />)}
          </nav>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex min-h-[70px] flex-wrap items-center gap-x-3 gap-y-2 border-b border-borde bg-superficie px-4 py-3 lg:px-7">
          <span className="mr-auto lg:hidden"><Marca /></span>
          <BotonTema />
          {barra}
        </header>
        {visibles.length > 1 && (
          <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-borde bg-superficie px-1 shadow-[0_-4px_16px_rgb(15_27_61/0.08)] lg:hidden">
            {visibles.map((s) => <Pestana key={s.texto} seccion={s} />)}
          </nav>
        )}
        <main className={`mx-auto max-w-6xl p-4 lg:p-7 ${visibles.length > 1 ? "max-lg:pb-24" : ""}`}>{children}</main>
      </div>
    </div>
  );
}

function Enlace({ seccion: s }: { seccion: Seccion }) {
  const base = "flex items-center gap-2.5 rounded-r-lg border-l-4 py-2 pl-4 pr-1 text-sm";
  if (!s.destino && !s.alPulsar) {
    return (
      <span className={`${base} border-transparent text-slate-500`}>
        <Icono nombre={s.icono} />{s.texto}
        <span className="ml-auto rounded-full bg-slate-100 px-1.5 text-xs">Pronto</span>
      </span>
    );
  }
  return (
    <Pulsable seccion={s} className={`${base} w-full ${s.actual ? "border-marca bg-marca-suave font-semibold text-marca" : "border-transparent text-slate-700 hover:bg-slate-50"}`}>
      <Icono nombre={s.icono} />{s.texto}
    </Pulsable>
  );
}

const Pestana = ({ seccion: s }: { seccion: Seccion }) => (
  <Pulsable seccion={s} className={`flex min-w-fit flex-1 flex-col items-center gap-1 whitespace-nowrap border-t-4 px-1 pb-2 pt-1.5 text-[11px] font-semibold sm:text-sm ${s.actual ? "border-marca text-marca" : "border-transparent text-slate-700"}`}>
    <Icono nombre={s.icono} />{s.texto}
  </Pulsable>
);

function Pulsable({ seccion: s, className, children }: { seccion: Seccion; className: string; children: ReactNode }) {
  const comun = { className, "aria-current": s.actual ? ("page" as const) : undefined };
  return s.alPulsar
    ? <button type="button" onClick={s.alPulsar} {...comun}>{children}</button>
    : <Link href={s.destino!} {...comun}>{children}</Link>;
}
