import type { EquipoAvisos, EstadoAvisos } from "../aplicacion/puertos";

export type VistaAvisos = { estado: EstadoAvisos | null; ocupado: boolean; falla: boolean };

/** Lo comparten el recuadro de Inicio y el menú de la cuenta: activar en uno se ve en el otro. */
export function crearControlAvisos(equipo: EquipoAvisos) {
  let vista: VistaAvisos = { estado: null, ocupado: false, falla: false };
  const oyentes = new Set<() => void>();
  const cambiar = (parte: Partial<VistaAvisos>) => {
    vista = { ...vista, ...parte };
    oyentes.forEach((f) => f());
  };
  return {
    escuchar(alCambiar: () => void) {
      oyentes.add(alCambiar);
      return () => void oyentes.delete(alCambiar);
    },
    leer: () => vista,
    mirar: () => cambiar({ estado: equipo.estado() }),
    /** Con el permiso ya dado se anota en cada visita: la sesión o la clave pueden haber cambiado. */
    async revisar() {
      const estado = equipo.estado();
      const bien = estado !== "activo" || (await equipo.registrar().then(() => true, () => false));
      cambiar({ estado, falla: !bien });
    },
    /** Debe llamarse desde un toque. Devuelve si quedaron activas. */
    async activar(): Promise<boolean> {
      cambiar({ ocupado: true, falla: false });
      try {
        const estado = await equipo.pedir();
        if (estado === "activo") await equipo.registrar();
        cambiar({ estado, ocupado: false });
        return estado === "activo";
      } catch {
        cambiar({ ocupado: false, falla: true });
        return false;
      }
    },
  };
}

export type ControlAvisos = ReturnType<typeof crearControlAvisos>;
