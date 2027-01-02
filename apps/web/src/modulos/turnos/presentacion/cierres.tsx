import { Encabezado } from "../../../compartido/ui/encabezado";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarDia, mostrarHora } from "../../../compartido/fechas/fechas";
import type { Rango } from "../../../compartido/fechas/rango";
import { FiltroFechas, SelectorSucursal } from "../../../compartido/ui/filtro-fechas";
import { Dato, TARJETA, TONO } from "../../../compartido/ui/tarjeta";
import { corrigioConteo, totalVendido, type TurnoPanel } from "../dominio/turno";
import { CerrarSinConteo, type CerrarSinConteoAccion } from "./cerrar-sin-conteo";
import { Diferencia, ListaMovimientos, ResumenCierre } from "./resumen";

type Propiedades = {
  turnos: TurnoPanel[]; maximo: number; rango: Rango; hoy: string; sucursal: string;
  sucursales: { id: string; nombre: string }[]; cerrar: CerrarSinConteoAccion;
};

export function Cierres({ turnos, maximo, rango, hoy, sucursal, sucursales, cerrar }: Propiedades) {
  const cierres = turnos.flatMap((t) => t.cierre ?? []);
  const total = (f: (c: (typeof cierres)[number]) => number) => cierres.reduce((s, c) => s + f(c), 0);
  return (
    <>
      <Encabezado titulo="Cierres de caja" />
      <FiltroFechas ruta="/panel/cierres" rango={rango} hoy={hoy} otros={sucursal ? { sucursal } : {}}>
        <SelectorSucursal sucursales={sucursales} valor={sucursal} />
      </FiltroFechas>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
        <Dato titulo="Total vendido" valor={formatearSoles(total(totalVendido))}>En turnos cerrados</Dato>
        <Dato titulo="Diferencia acumulada" valor={formatearSoles(total((c) => c.diferenciaCentimos ?? 0))}>{cierres.filter((c) => c.diferenciaCentimos).length} sin cuadrar</Dato>
        <Dato titulo="Turnos" valor={String(turnos.length)} className="col-span-2 lg:col-span-1">{turnos.length - cierres.length} abiertos</Dato>
      </div>
      {turnos.length === maximo && <p className="mt-4 font-semibold text-amber-900">Se muestran los {maximo} turnos más recientes. Elige menos días para ver el resto.</p>}
      {turnos.length === 0 ? (
        <p className={`${TARJETA} mt-4 p-8 text-center text-slate-600`}>No hay turnos en estas fechas. Se abren desde la caja, en “Cierre de caja”.</p>
      ) : (
        <ListaTurnos turnos={turnos} variasSucursales={sucursales.length > 1} cerrar={cerrar} />
      )}
    </>
  );
}

export function ListaTurnos({ turnos, variasSucursales, cerrar }: { turnos: TurnoPanel[]; variasSucursales: boolean; cerrar: CerrarSinConteoAccion }) {
  return (
    <ul className="mt-4 space-y-3">
      {turnos.map((t) => (
        <li key={t.id} className={`${TARJETA} p-4`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="break-words font-bold text-tinta">{t.vendedor}</h2>
              <p className="text-sm text-slate-600">
                {variasSucursales && `${t.sucursal} · `}{t.caja} · {mostrarDia(t.abiertoEn)}, {mostrarHora(t.abiertoEn)}
                {t.cierre && ` a ${mostrarDia(t.cierre.cerradoEn) === mostrarDia(t.abiertoEn) ? "" : `${mostrarDia(t.cierre.cerradoEn)}, `}${mostrarHora(t.cierre.cerradoEn)}`}
              </p>
            </div>
            {t.cierre ? <Diferencia centimos={t.cierre.diferenciaCentimos} /> : <span className={`rounded-full px-3 py-1 text-sm font-semibold ${TONO.gris}`}>Abierto</span>}
          </div>
          <div className="mt-3">
            {t.cierre ? <ResumenCierre cierre={t.cierre} /> : <p>Fondo inicial: {formatearSoles(t.fondoCentimos)}</p>}
          </div>
          {corrigioConteo(t) && (
            <p className="mt-2 text-amber-900">Primero contó {formatearSoles(t.primerConteoCentimos!)} y lo cambió después de ver lo esperado.</p>
          )}
          <details className="mt-3 border-t border-borde pt-2">
            <summary className="cursor-pointer py-1 font-semibold text-marca">Movimientos de efectivo ({t.movimientos.length})</summary>
            <ListaMovimientos movimientos={t.movimientos} />
          </details>
          {!t.cierre && <CerrarSinConteo cerrar={cerrar.bind(null, t.id)} />}
        </li>
      ))}
    </ul>
  );
}
