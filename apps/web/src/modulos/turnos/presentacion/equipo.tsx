import { Encabezado } from "../../../compartido/ui/encabezado";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import type { Vendedor } from "../dominio/turno";
import { NuevoVendedor, type CrearVendedor } from "./nuevo-vendedor";

type Propiedades = {
  sucursales: { id: string; nombre: string }[]; vendedores: (Vendedor & { sucursalId: string })[];
  acciones: { crear: CrearVendedor; quitar: (id: string) => Promise<{ error: string } | null> };
};

export function Equipo({ sucursales, vendedores, acciones }: Propiedades) {
  return (
    <>
      <Encabezado titulo="Equipo" />
      <p className="text-slate-600">Cada vendedor elige su nombre al abrir turno en la caja. No necesita correo ni contraseña.</p>
      {sucursales.map((s) => {
        const propios = vendedores.filter((v) => v.sucursalId === s.id);
        return (
          <section key={s.id} className={`${TARJETA} mt-4 p-5`}>
            <h2 className="text-lg font-bold text-tinta">{s.nombre}</h2>
            {propios.length === 0 ? <p className="mt-2 text-slate-600">Todavía no hay vendedores. Mientras tanto, el turno lleva el nombre de la caja.</p> : (
              <ul className="mt-2 divide-y divide-borde">
                {propios.map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
                    <span className="min-w-0 break-words">{v.nombre}</span>
                    <Confirmar texto="Quitar" pregunta={`${v.nombre} ya no podrá abrir turnos. Sus cierres se conservan.`} accion={acciones.quitar.bind(null, v.id)} />
                  </li>
                ))}
              </ul>
            )}
            <NuevoVendedor sucursalId={s.id} crear={acciones.crear} />
          </section>
        );
      })}
    </>
  );
}
