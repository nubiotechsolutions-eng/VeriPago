import { useCallback, useEffect, useRef, useState } from "react";
import type { FuenteCaja } from "../aplicacion/puertos";
import type { DatosCaja } from "../dominio/caja";

const CON_AVISO_EN_VIVO = 20_000;
const SIN_AVISO_EN_VIVO = 4_000;
const DESACTIVADA = 20_000;
const DATOS_VIEJOS = 30_000;

type Fase = "cargando" | "sin_vincular" | "desactivada" | "activa";

export function useCaja(fuente: FuenteCaja) {
  const [fase, setFase] = useState<Fase>("cargando");
  const [datos, setDatos] = useState<DatosCaja | null>(null);
  const [enLinea, setEnLinea] = useState(true);
  const [intento, setIntento] = useState(0);
  const pedirAhora = useRef<() => void>(() => {});

  useEffect(() => {
    let activo = true;
    let enVivo = false;
    let pidiendo = false;
    let repetir = false;
    let ultimaLectura = 0;
    let reloj: ReturnType<typeof setTimeout> | undefined;
    let dejarDeEscuchar: (() => void) | null = null;

    const actualizar = async () => {
      if (!activo) return;
      if (pidiendo) {
        repetir = true;
        return;
      }
      pidiendo = true;
      clearTimeout(reloj);
      let seguir = true;
      let desactivada = false;
      try {
        const leido = await fuente.leer();
        if (!activo) return;
        ultimaLectura = Date.now();
        setEnLinea(true);
        desactivada = leido === "desactivada";
        const nuevos = leido === "desactivada" ? null : leido;
        setDatos(nuevos);
        setFase(desactivada ? "desactivada" : nuevos ? "activa" : "sin_vincular");
        if (nuevos) {
          dejarDeEscuchar ??= fuente.escuchar(nuevos.sucursalId, () => void actualizar(), (valor) => {
            enVivo = valor;
          });
        } else {
          dejarDeEscuchar?.();
          dejarDeEscuchar = null;
          enVivo = false;
          seguir = desactivada;
        }
      } catch {
        if (activo) setEnLinea(false);
      } finally {
        pidiendo = false;
        if (activo && seguir) {
          const espera = repetir ? 0 : desactivada ? DESACTIVADA : enVivo ? CON_AVISO_EN_VIVO : SIN_AVISO_EN_VIVO;
          repetir = false;
          reloj = setTimeout(() => void actualizar(), espera);
        }
      }
    };

    const alPerderRed = () => setEnLinea(false);
    const alVolver = () => {
      if (document.hidden) return;
      // Tras una pausa, lo que hay en pantalla ya no es actual.
      if (ultimaLectura && Date.now() - ultimaLectura > DATOS_VIEJOS) setEnLinea(false);
      void actualizar();
    };

    pedirAhora.current = () => void actualizar();
    void actualizar();
    window.addEventListener("offline", alPerderRed);
    window.addEventListener("online", alVolver);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      activo = false;
      clearTimeout(reloj);
      dejarDeEscuchar?.();
      window.removeEventListener("offline", alPerderRed);
      window.removeEventListener("online", alVolver);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [fuente, intento]);

  const reiniciar = useCallback(() => {
    setFase("cargando");
    setIntento((n) => n + 1);
  }, []);
  const actualizarYa = useCallback(() => pedirAhora.current(), []);

  return { fase, datos, enLinea, reiniciar, actualizarYa };
}

/** Mantiene la pantalla encendida mientras la caja está visible. */
export function usePantallaEncendida(activa: boolean) {
  useEffect(() => {
    if (!activa || !("wakeLock" in navigator)) return;
    let bloqueo: WakeLockSentinel | null = null;
    let montado = true;
    const pedir = async () => {
      if (document.hidden) return;
      try {
        const nuevo = await navigator.wakeLock.request("screen");
        if (montado) bloqueo = nuevo;
        else void nuevo.release();
      } catch {
        // Batería baja o permiso del sistema: la caja funciona igual.
      }
    };
    void pedir();
    document.addEventListener("visibilitychange", pedir);
    return () => {
      montado = false;
      document.removeEventListener("visibilitychange", pedir);
      void bloqueo?.release();
    };
  }, [activa]);
}
