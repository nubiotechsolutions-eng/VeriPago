import { TARJETA } from "@/compartido/ui/tarjeta";

/** Sale al tocar el menú, mientras llegan los datos. No cubre los detalles: ahí una dirección ajena debe responder 404. */
export default function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse space-y-4 motion-reduce:animate-none">
      <div className="h-8 w-44 rounded-lg bg-slate-200" />
      {[0, 1].map((i) => (
        <div key={i} className={`${TARJETA} space-y-3 p-5`}>
          <div className="h-5 w-1/3 rounded bg-slate-200" />
          <div className="h-4 w-2/3 rounded bg-slate-100" />
          <div className="h-4 w-1/2 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
