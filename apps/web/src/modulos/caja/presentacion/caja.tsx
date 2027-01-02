"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Encabezado } from "../../../compartido/ui/encabezado";
import { DescargarApp } from "../../../compartido/ui/descargar-app";
import { Entrada } from "../../../compartido/ui/entrada";
import { Icono } from "../../../compartido/ui/iconos";
import { recordarSeccion } from "../../../compartido/ui/seccion-inicial";
import { Marco, type Seccion } from "../../../compartido/ui/marco";
import { TablaPagos } from "../../../compartido/ui/tabla-pagos";
import { TONO } from "../../../compartido/ui/tarjeta";
import type { FuenteCaja, LectorFoto } from "../aplicacion/puertos";
import { estadoConexion } from "../dominio/caja";
import { AvisoRecibido } from "./aviso-recibido";
import { useCaja, usePantallaEncendida } from "./usar-caja";
import { Validar } from "./validar";
import { Vincular } from "./vincular";

/** Siempre presente: a la vista muestra el cierre; si no, solo sus avisos. */
export type Cierre = (p: { activo: boolean; pendientes: number; alIr: () => void }) => ReactNode;

/** El vendedor no ve los pagos del local: pregunta por uno y solo guarda a la vista los que confirmó. */
export function Caja({ fuente, lector, avisos, cierre }: { fuente: FuenteCaja; lector: LectorFoto; avisos?: ReactNode; cierre?: Cierre }) {
  const [enCierre, setEnCierre] = useState(false);
  const caja = useCaja(fuente);
  usePantallaEncendida(caja.fase === "activa");
  useEffect(() => {
    if (caja.fase === "activa") recordarSeccion("caja");
  }, [caja.fase]);

  if (caja.fase === "sin_vincular") return <Vincular fuente={fuente} alVincular={caja.reiniciar} />;

  // Sin menú mientras no se sabe si está vinculada: evita un parpadeo al llegar desde el ingreso.
  if (caja.fase === "cargando" && caja.enLinea) return <p role="status" className="p-6 text-center text-slate-600">Abriendo…</p>;
  if (caja.fase === "desactivada") {
    return (
      <Entrada titulo="Acceso desactivado" texto="El acceso de este negocio está desactivado. Avisa al dueño.">
        <p className="mt-4">Este equipo sigue vinculado: cuando se reactive, volverá solo. No necesitas otro código.</p>
      </Entrada>
    );
  }

  const estado = estadoConexion(caja.datos, caja.enLinea);
  // Lo que exige verificar ocupa todo el ancho; lo normal es una etiqueta discreta.
  const forma = estado.nivel === "mal"
    ? "order-last w-full rounded-lg bg-alerta p-3 text-white"
    : `order-last w-full rounded-full px-3 py-1.5 text-sm sm:order-none sm:w-auto ${TONO[estado.nivel]}`;
  const secciones: Seccion[] = [
    { texto: "Validar pago", icono: "listo", actual: !enCierre, alPulsar: () => setEnCierre(false) },
    { texto: "Cierre de caja", icono: "cierres", ...(cierre && { actual: enCierre, alPulsar: () => setEnCierre(true) }) },
  ];
  return (
    <Marco
      secciones={secciones}
      barra={
        <>
          {caja.datos && (
            <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700 sm:flex lg:mr-auto">
              <Icono nombre="sucursal" className="size-4" />Sucursal {caja.datos.sucursal}
            </span>
          )}
          <p role="status" className={`font-semibold ${forma}`}>{estado.texto}</p>
        </>
      }
    >
      {caja.datos && <AvisoRecibido datos={caja.datos} />}
      <Encabezado titulo={caja.datos?.negocio ?? "Vendedor"} texto={caja.datos ? `${enCierre ? "Cierre de caja" : "Validar pago"} · ${caja.datos.sucursal}` : ""} />

      {caja.datos && <DescargarApp className="mt-4 w-full sm:w-auto" />}
      {caja.datos && avisos && <div className="mt-4">{avisos}</div>}
      {caja.datos && cierre?.({ activo: enCierre, pendientes: 0, alIr: () => setEnCierre(true) })}
      {caja.datos && (
        <div hidden={enCierre}>
          <Validar fuente={fuente} lector={lector} nombreYape={caja.datos.nombreYape} alConfirmar={caja.actualizarYa} />
          <div className="mt-6">
            <TablaPagos
              titulo="Pagos que confirmaste hoy" vacio="Todavía no confirmaste pagos hoy."
              filas={caja.datos.pagos.map((p) => ({ ...p, atendido: true }))}
            />
          </div>
        </div>
      )}
    </Marco>
  );
}
