import { mostrarHora } from "../../../compartido/fechas/fechas";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import type { NegocioPanel } from "../dominio/panel";
import { NuevaSucursal, type CrearSucursal } from "./nueva-sucursal";
import { VincularLector, type VincularLectorAccion } from "./vincular-lector";
import { VistaLocal } from "./vista-local";

export type AccionesConfiguracion = {
  crearSucursal: CrearSucursal;
  vincularLector: VincularLectorAccion;
  verConexion: VincularLectorAccion;
  revocarLector: (id: string) => Promise<{ error: string } | null>;
};
type Props = { negocios: NegocioPanel[]; local: string | undefined; ahora: string; acciones: AccionesConfiguracion };

/** Lo que se prepara una vez. Lo de todos los días está en Inicio. */
export function Configuracion({ negocios, local, ahora, acciones }: Props) {
  return (
    <VistaLocal negocios={negocios} local={local} ahora={ahora}>
      {(n, s) => (
        <>
          {s && (
            <>
              <h2 className="mt-3 text-lg font-semibold text-slate-700">{s.nombre}</h2>
              <section className={`${TARJETA} mt-3 p-4 lg:p-5`}>
                <h3 className="text-lg font-bold text-tinta">Celular que recibe los Yapes</h3>
                <p>
                  {!s.lector ? "Sin vincular"
                    : s.lector.ultimaSenalEn ? `Última señal: ${mostrarHora(s.lector.ultimaSenalEn)}` : "Vinculado, sin señal todavía"}
                </p>
                <VincularLector sucursalId={s.id} reemplaza={s.lector !== null} vincular={acciones.vincularLector} ver={acciones.verConexion} />
                {s.lector && (
                  <Confirmar texto="Quitar celular" pregunta="Dejarán de llegar avisos a esta sucursal." accion={acciones.revocarLector.bind(null, s.lector.id)} />
                )}
              </section>
            </>
          )}
          <section className={`${TARJETA} mt-4 p-4 lg:p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-tinta">Tus sucursales</h3>
              <NuevaSucursal negocios={negocios.map(({ id, nombre }) => ({ id, nombre }))} actual={n.id} crear={acciones.crearSucursal} />
            </div>
            <ul className="mt-2 divide-y divide-borde">
              {negocios.map((x) => (
                <li key={x.id} className="break-words py-2">
                  {negocios.length > 1 && <span className="block font-semibold">{x.nombre}</span>}
                  <span className="text-slate-600">{x.sucursales.map((y) => y.nombre).join(", ") || "Ninguna todavía"}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </VistaLocal>
  );
}
