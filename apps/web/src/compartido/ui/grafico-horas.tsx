import { formatearSoles } from "../dinero/dinero";
import { totalPorHora } from "../pagos/resumen";
import { TARJETA } from "./tarjeta";

const [ALTO, PASO, ANCHO, ROTULO] = [120, 50, 36, 16];
const corto = (centimos: number) => String(Math.round(centimos / 100));

// Medidas en atributos SVG: la política de contenido no permite estilos en línea.
export function GraficoHoras({ pagos }: { pagos: readonly { montoCentimos: number; recibidoEn: string }[] }) {
  const horas = totalPorHora(pagos);
  const maximo = Math.max(1, ...horas.map((h) => h.centimos));
  const total = pagos.reduce((s, p) => s + p.montoCentimos, 0);
  // Con pocas horas, las barras conservan un ancho normal.
  const ancho = Math.max(6, horas.length) * PASO;
  const cada = Math.ceil(horas.length / 8);

  return (
    <section className={`${TARJETA} p-4`}>
      <h3 className="font-bold text-tinta">Soles por hora (hoy)</h3>
      {horas.length === 0 ? <p className="py-10 text-center text-slate-600">Aún sin datos.</p> : (
        <>
          <svg viewBox={`0 ${-ROTULO} ${ancho} ${ALTO + 24 + ROTULO}`} role="img" aria-label="Total recibido en cada hora de hoy" className="mt-4 w-full">
            {horas.map(({ hora, centimos }, i) => {
              const alto = centimos === 0 ? 0 : Math.max(3, (centimos / maximo) * ALTO);
              return (
                <g key={hora}>
                  <title>{`${hora}h: ${formatearSoles(centimos)}`}</title>
                  <rect x={i * PASO} y={0} width={PASO} height={ALTO} fill="transparent" />
                  <rect x={i * PASO + (PASO - ANCHO) / 2} y={ALTO - alto} width={ANCHO} height={alto} rx={3} className="fill-marca" />
                  {centimos > 0 && cada === 1 && <text x={i * PASO + PASO / 2} y={ALTO - alto - 5} textAnchor="middle" fontSize={12} className="fill-slate-700 font-semibold">{corto(centimos)}</text>}
                  {i % cada === 0 && <text x={i * PASO + PASO / 2} y={ALTO + 18} textAnchor="middle" fontSize={12} className="fill-slate-600">{hora}h</text>}
                </g>
              );
            })}
            <line x1={0} x2={ancho} y1={ALTO} y2={ALTO} className="stroke-borde" />
          </svg>
          <p className="mt-3 border-t border-borde pt-3 text-sm text-slate-600"><strong className="text-tinta">Método:</strong> Yape {formatearSoles(total)} ({pagos.length})</p>
        </>
      )}
    </section>
  );
}
