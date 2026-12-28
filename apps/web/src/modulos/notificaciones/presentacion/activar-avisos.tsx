import { useEffect, useState } from "react";
import { BOTON } from "../../../compartido/ui/campo";
import type { EquipoAvisos, EstadoAvisos } from "../aplicacion/puertos";

const AYUDA: Partial<Record<EstadoAvisos, string>> = {
  por_activar: "Recibe una notificación cuando llegue un Yape, aunque la app esté cerrada.",
  bloqueado: "Las notificaciones están bloqueadas. Permítelas en los ajustes de este equipo para enterarte cuando llegue un Yape.",
  falta_instalar: "Para recibir notificaciones en tu iPhone: toca Compartir, luego Agregar a inicio, y abre la app desde ese ícono.",
};

/** No ocupa lugar cuando ya están activas o el equipo no las admite. */
export function ActivarAvisos({ equipo }: { equipo: EquipoAvisos }) {
  const [estado, setEstado] = useState<EstadoAvisos | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [falla, setFalla] = useState(false);
  const [oculto, setOculto] = useState(false);

  useEffect(() => {
    let montado = true;
    void (async () => {
      const inicial = equipo.estado();
      // Con el permiso ya dado se anota en cada visita: la sesión o la clave pueden haber cambiado.
      const bien = inicial !== "activo" || (await equipo.registrar().then(() => true, () => false));
      if (!montado) return;
      setEstado(inicial);
      setFalla(!bien);
    })();
    return () => { montado = false; };
  }, [equipo]);

  const activar = async () => {
    setOcupado(true);
    setFalla(false);
    try {
      const nuevo = await equipo.pedir();
      if (nuevo === "activo") await equipo.registrar();
      setEstado(nuevo);
    } catch {
      setFalla(true);
    } finally {
      setOcupado(false);
    }
  };

  if (!estado || oculto || (!falla && !AYUDA[estado])) return null;
  const conBoton = falla || estado === "por_activar";
  return (
    <section aria-label="Notificaciones" className="mb-4 rounded-xl border border-marca bg-superficie p-4">
      <div className="flex items-start justify-between gap-2">
        <p role={falla ? "alert" : undefined}>{falla ? "No se pudieron activar las notificaciones en este equipo. Revisa tu conexión e intenta otra vez." : AYUDA[estado]}</p>
        <button type="button" onClick={() => setOculto(true)} aria-label="Ocultar" className="-mr-2 -mt-2 rounded-lg px-3 py-1 text-2xl leading-none text-slate-600 hover:bg-slate-100">×</button>
      </div>
      {conBoton && <button type="button" onClick={() => void activar()} disabled={ocupado} className={`${BOTON} mt-3`}>{ocupado ? "Activando…" : "Activar notificaciones"}</button>}
    </section>
  );
}
