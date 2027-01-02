import { useEffect, useState, useSyncExternalStore } from "react";
import { BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { BotonCerrar } from "../../../compartido/ui/boton-cerrar";
import { Icono } from "../../../compartido/ui/iconos";
import { OPCION } from "../../../compartido/ui/opcion-menu";
import type { EstadoAvisos } from "../aplicacion/puertos";
import type { ControlAvisos, VistaAvisos } from "./control";

const AYUDA: Partial<Record<EstadoAvisos, string>> = {
  por_activar: "Recibe una notificación cuando llegue un Yape, aunque la app esté cerrada.",
  bloqueado: "Las notificaciones están bloqueadas. Permítelas en los ajustes de este equipo para enterarte cuando llegue un Yape.",
};
const FALLA = "No se pudieron activar las notificaciones en este equipo. Revisa tu conexión e intenta otra vez.";
const SIN_LEER: VistaAvisos = { estado: null, ocupado: false, falla: false };
const useVista = (control: ControlAvisos) => useSyncExternalStore(control.escuchar, control.leer, () => SIN_LEER);

/** No ocupa lugar cuando ya están activas o el equipo no las admite. */
export function ActivarAvisos({ control }: { control: ControlAvisos }) {
  const { estado, ocupado, falla } = useVista(control);
  const [oculto, setOculto] = useState(false);
  useEffect(() => void control.revisar(), [control]);

  if (!estado || oculto || (!falla && !AYUDA[estado])) return null;
  const conBoton = falla || estado === "por_activar";
  return (
    <section aria-label="Notificaciones" className="mb-4 rounded-xl border border-marca bg-superficie p-4">
      <div className="flex items-start justify-between gap-3 sm:items-center">
        <div className="flex grow flex-wrap items-center justify-between gap-3">
          <p role={falla ? "alert" : undefined} className="min-w-0 basis-64 grow">{falla ? FALLA : AYUDA[estado]}</p>
          {conBoton && <button type="button" onClick={() => void control.activar()} disabled={ocupado} className={BOTON_SECUNDARIO}>{ocupado ? "Activando…" : "Activar notificaciones"}</button>}
        </div>
        <BotonCerrar etiqueta="Ocultar" alPulsar={() => setOculto(true)} />
      </div>
    </section>
  );
}

/** En el menú de la cuenta. Desaparece cuando ya están activas, igual que "Descargar app". */
export function OpcionAvisos({ control }: { control: ControlAvisos }) {
  const { estado, ocupado, falla } = useVista(control);
  const [recien, setRecien] = useState(false);
  useEffect(() => control.mirar(), [control]);

  if (recien) return <p role="status" className="flex items-center gap-3 px-4 py-3 font-semibold text-exito"><Icono nombre="listo" />Notificaciones activadas</p>;
  if (!falla && estado === "bloqueado") return <p className="flex gap-3 px-4 py-3 text-sm text-slate-600"><Icono nombre="campana" />{AYUDA.bloqueado}</p>;
  if (!falla && estado !== "por_activar") return null;
  return (
    <>
      <button type="button" disabled={ocupado} onClick={async () => setRecien(await control.activar())} className={OPCION}>
        <Icono nombre="campana" />{ocupado ? "Activando…" : "Activar notificaciones"}
      </button>
      {falla && <p role="alert" className="px-4 pb-3 text-sm text-red-800">{FALLA}</p>}
    </>
  );
}
