import Link from "next/link";
import { BOTON_NEUTRO } from "../../../compartido/ui/botones";
import { Encabezado } from "../../../compartido/ui/encabezado";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { estadoLector } from "../../../compartido/lector/senal";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { FILA, TOCAR_FILA } from "../../../compartido/ui/fila";
import { Icono } from "../../../compartido/ui/iconos";
import { TARJETA, TONO } from "../../../compartido/ui/tarjeta";
import type { NegocioPanel, SucursalPanel } from "../dominio/panel";
import { NombreYape, type GuardarNombreYape } from "./nombre-yape";
import { NuevaSucursal, type CrearSucursal } from "./nueva-sucursal";
import { VincularLector, type VincularLectorAccion } from "./vincular-lector";

const TEXTO = { Activo: "Celular activo", "Sin señal": "Celular sin señal", "Sin vincular": "Falta vincular el celular" };

function EstadoCelular({ sucursal, ahora }: { sucursal: SucursalPanel; ahora: string }) {
  const { nivel, estado } = estadoLector(sucursal.lector, ahora);
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold ${TONO[nivel]}`}>{TEXTO[estado]}</span>;
}

/** Todas a la vista, sin elegir nada antes. Lo que se prepara una vez está dentro de cada una. */
export function Sucursales({ negocios, ahora, crear }: { negocios: NegocioPanel[]; ahora: string; crear: CrearSucursal }) {
  const primero = negocios[0];
  return (
    <>
      <Encabezado titulo="Sucursales">
        {primero && <NuevaSucursal negocios={negocios.map(({ id, nombre }) => ({ id, nombre }))} actual={primero.id} crear={crear} />}
      </Encabezado>
      {!primero && <p className="mt-4 text-lg">Tu cuenta todavía no administra ningún negocio. Escribe a quien te dio el acceso.</p>}
      {negocios.map((n) => (
        <section key={n.id} aria-label={n.nombre} className={`${TARJETA} mt-4 p-4 lg:p-5`}>
          <h2 className="break-words text-lg font-bold text-tinta">{n.nombre}</h2>
          {n.sucursales.length === 0 && <p className="mt-2 text-slate-600">Todavía no tiene sucursales.</p>}
          <ul className="divide-y divide-borde">
            {n.sucursales.map((s) => (
              <li key={s.id} className={`${FILA} -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3`}>
                <span className="min-w-0">
                  <Link href={`/panel/sucursales/${s.id}`} aria-label={`Ver ${s.nombre} de ${n.nombre}`} className={`${TOCAR_FILA} block break-words font-semibold`}>{s.nombre}</Link>
                  <EstadoCelular sucursal={s} ahora={ahora} />
                  <span className="mt-1 block text-sm text-slate-600">{s.cajas.length === 1 ? "1 vendedor vinculado" : `${s.cajas.length} vendedores vinculados`}</span>
                </span>
                <Icono nombre="abrir" className="size-5 text-slate-600" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

export type AccionesSucursal = {
  guardarNombreYape: GuardarNombreYape;
  vincularLector: VincularLectorAccion;
  verConexion: VincularLectorAccion;
  revocarLector: (id: string) => Promise<{ error: string } | null>;
};

export function DetalleSucursal({ negocio, sucursal: s, ahora, acciones }: { negocio: string; sucursal: SucursalPanel; ahora: string; acciones: AccionesSucursal }) {
  return (
    <>
      <Link href="/panel/sucursales" className={`${BOTON_NEUTRO} mb-3`}>Volver a Sucursales</Link>
      <Encabezado titulo={s.nombre} texto={negocio} />
      <section className={`${TARJETA} mt-4 p-4 lg:p-5`}>
        <h2 className="text-lg font-bold text-tinta">Celular que recibe los Yapes</h2>
        <p className="mt-1"><EstadoCelular sucursal={s} ahora={ahora} />{s.lector?.ultimaSenalEn && <span className="ml-2 text-slate-600">Última señal: {mostrarHora(s.lector.ultimaSenalEn)}</span>}</p>
        <VincularLector sucursalId={s.id} reemplaza={s.lector !== null} vincular={acciones.vincularLector} ver={acciones.verConexion} />
        {s.lector && (
          <Confirmar texto="Quitar celular" pregunta="Dejarán de llegar avisos a esta sucursal." accion={acciones.revocarLector.bind(null, s.lector.id)} />
        )}
      </section>
      <section className={`${TARJETA} mt-4 p-4 lg:p-5`}>
        <h2 className="text-lg font-bold text-tinta">Nombre en Yape</h2>
        <NombreYape sucursalId={s.id} actual={s.nombreYape} guardar={acciones.guardarNombreYape} />
      </section>
    </>
  );
}
