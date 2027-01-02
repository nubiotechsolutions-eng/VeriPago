import Link from "next/link";
import { BOTON_NEUTRO } from "../../../compartido/ui/botones";
import { Encabezado } from "../../../compartido/ui/encabezado";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarDia } from "../../../compartido/fechas/fechas";
import type { ConfirmarPago } from "../../../compartido/ui/confirmar-pago";
import { FiltroFechas, SELECTOR, SelectorSucursal } from "../../../compartido/ui/filtro-fechas";
import { TablaPagos } from "../../../compartido/ui/tabla-pagos";
import { Dato, TARJETA } from "../../../compartido/ui/tarjeta";
import { escribirFiltros, POR_PAGINA, type FiltrosPagos, type Historial } from "../dominio/historial";

const RUTA = "/panel/pagos";

export function HistorialPagos({ historial: h, filtros: f, hoy, sucursales, confirmar }: { confirmar: ConfirmarPago; historial: Historial; filtros: FiltrosPagos; hoy: string; sucursales: { id: string; nombre: string }[] }) {
  const paginas = Math.max(1, Math.ceil(h.cantidad / POR_PAGINA));
  const unDia = f.desde === f.hasta;
  const otros = Object.fromEntries(Object.entries({ sucursal: f.sucursal, estado: f.estado, buscar: f.buscar }).filter(([, v]) => v !== ""));
  return (
    <>
      <Encabezado titulo="Pagos" texto={unDia ? `${f.desde === hoy ? "Hoy, " : ""}${dia(f.desde)}` : `Del ${dia(f.desde)} al ${dia(f.hasta)}`}>
        {h.cantidad > 0 && <a href={`${RUTA}/csv?${escribirFiltros(f, 1)}`} download className={BOTON_NEUTRO}>Descargar para Excel</a>}
      </Encabezado>

      <FiltroFechas ruta={RUTA} rango={f} hoy={hoy} otros={otros}>
        <SelectorSucursal sucursales={sucursales} valor={f.sucursal} />
        <label className="font-semibold">Estado
          <select name="estado" defaultValue={f.estado} className={SELECTOR}>
            <option value="">Todos</option><option value="recibido">Sin atender</option><option value="atendido">Atendidos</option>
          </select>
        </label>
        <label className="font-semibold">Pagador o código<input type="search" name="buscar" defaultValue={f.buscar} maxLength={80} className={SELECTOR} /></label>
      </FiltroFechas>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
        <Dato icono="pagos" titulo="Total recibido" valor={formatearSoles(h.totalCentimos)}>Solo Yape</Dato>
        <Dato icono="campana" titulo="Avisos de pago" valor={String(h.cantidad)}>{h.sinAtender} sin atender</Dato>
        <Dato icono="cierres" titulo="Promedio por pago" valor={formatearSoles(h.cantidad ? Math.round(h.totalCentimos / h.cantidad) : 0)} className="col-span-2 lg:col-span-1" />
      </div>

      <div className={`mt-4 grid items-start gap-4 lg:gap-5 ${h.porDia.length > 1 ? "xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}>
        <div className="min-w-0">
          <TablaPagos
            titulo="Lista de pagos" vacio="No hay pagos con estos filtros." completa conFecha={!unDia} confirmar={confirmar}
            filas={h.pagos}
          />
          {paginas > 1 && (
            <nav aria-label="Páginas" className="mt-3 flex items-center justify-between gap-3">
              {f.pagina > 1 ? <Link href={`${RUTA}?${escribirFiltros(f, f.pagina - 1)}`} className={BOTON_NEUTRO}>Anterior</Link> : <span />}
              <span>Página {f.pagina} de {paginas}</span>
              {f.pagina < paginas ? <Link href={`${RUTA}?${escribirFiltros(f, f.pagina + 1)}`} className={BOTON_NEUTRO}>Siguiente</Link> : <span />}
            </nav>
          )}
        </div>
        {h.porDia.length > 1 && (
          <section className={`${TARJETA} p-4`}>
            <h2 className="font-bold text-tinta">Total por día</h2>
            <ul className="mt-2 max-h-96 divide-y divide-borde overflow-y-auto">
              {h.porDia.map((d) => (
                <li key={d.dia} className="flex justify-between gap-3 py-2 tabular-nums">
                  <span>{dia(d.dia)} <span className="text-sm text-slate-600">({d.cantidad})</span></span>
                  <span className="font-semibold text-tinta">{formatearSoles(d.totalCentimos)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

const dia = (texto: string) => mostrarDia(`${texto}T12:00:00-05:00`);
