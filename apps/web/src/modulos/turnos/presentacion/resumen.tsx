import { BOTON_PELIGRO } from "../../../compartido/ui/botones";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { TONO } from "../../../compartido/ui/tarjeta";
import { suma, textoDiferencia, TIPOS, totalVendido, type Cierre, type Movimiento } from "../dominio/turno";

export function Diferencia({ centimos }: { centimos: number | null }) {
  const tono = centimos === 0 ? TONO.bien : centimos === null ? TONO.gris : TONO.mal;
  return <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${tono}`}>{textoDiferencia(centimos)}</span>;
}

export function ResumenCierre({ cierre: c }: { cierre: Cierre }) {
  const filas: [string, string][] = [
    ["Fondo inicial", formatearSoles(c.fondoCentimos)],
    ["Ventas en efectivo", formatearSoles(c.ventasCentimos)],
    ["Yapes atendidos", formatearSoles(c.digitalesCentimos)],
    ["Total vendido", formatearSoles(totalVendido(c))],
    ["Efectivo esperado", formatearSoles(c.esperadoCentimos)],
    ["Efectivo contado", c.contadoCentimos === null ? "Sin conteo" : formatearSoles(c.contadoCentimos)],
  ];
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {filas.map(([titulo, valor]) => (
          <div key={titulo}><dt className="text-sm text-slate-600">{titulo}</dt><dd className="font-bold tabular-nums text-tinta">{valor}</dd></div>
        ))}
      </dl>
      {c.observacion && <p className="mt-3 break-words"><strong>Observación:</strong> {c.observacion}</p>}
    </>
  );
}

export function ListaMovimientos({ movimientos, alAnular, ocupado }: { movimientos: Movimiento[]; alAnular?: (id: string) => void; ocupado?: boolean }) {
  if (movimientos.length === 0) return <p className="py-3 text-slate-600">Sin movimientos de efectivo.</p>;
  return (
    <ul className="divide-y divide-borde">
      {movimientos.map((m) => (
        <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-3 py-2">
          <span className="min-w-0 break-words">
            {TIPOS[m.tipo]}{m.motivo && ` · ${m.motivo}`}
            <span className="block text-sm text-slate-600">{mostrarHora(m.creadoEn)}{m.anulado && " · Anulado"}</span>
          </span>
          <span className="ml-auto flex items-center gap-2">
            <span className={`font-bold tabular-nums ${m.anulado ? "text-slate-500 line-through" : suma(m.tipo) ? "text-exito" : "text-red-800"}`}>
              {suma(m.tipo) ? "+" : "−"} {formatearSoles(m.montoCentimos)}
            </span>
            {alAnular && !m.anulado && (
              <button type="button" disabled={ocupado} onClick={() => alAnular(m.id)} aria-label={`Anular ${TIPOS[m.tipo]} de ${formatearSoles(m.montoCentimos)}`} className={BOTON_PELIGRO}>
                Anular
              </button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
