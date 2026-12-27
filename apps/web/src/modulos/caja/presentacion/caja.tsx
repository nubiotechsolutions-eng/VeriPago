"use client";

import { useState, type ReactNode } from "react";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { estadoLector } from "../../../compartido/lector/senal";
import { filtrarPagos } from "../../../compartido/pagos/resumen";
import { Buscador } from "../../../compartido/ui/buscador";
import { BOTON } from "../../../compartido/ui/campo";
import { Entrada } from "../../../compartido/ui/entrada";
import { GraficoHoras } from "../../../compartido/ui/grafico-horas";
import { Icono } from "../../../compartido/ui/iconos";
import { Marco, type Seccion } from "../../../compartido/ui/marco";
import { TablaPagos } from "../../../compartido/ui/tabla-pagos";
import { Dato, TARJETA, TONO } from "../../../compartido/ui/tarjeta";
import type { FuenteCaja } from "../aplicacion/puertos";
import { avisoIlegible, esReciente, estadoConexion, llegoConRetraso, ordenar, separarDestacado, textoVoz, totalDelDia, type DatosCaja, type PagoCaja } from "../dominio/caja";
import { activarSonido, anunciar } from "./sonido";
import { useCaja, usePantallaEncendida } from "./usar-caja";
import { Vincular } from "./vincular";

/** Siempre presente: a la vista muestra el cierre; si no, solo sus avisos. */
export type Cierre = (p: { activo: boolean; pendientes: number; alIr: () => void }) => ReactNode;

export function Caja({ fuente, cierre }: { fuente: FuenteCaja; cierre?: Cierre }) {
  const [enCierre, setEnCierre] = useState(false);
  const [sonido, setSonido] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const caja = useCaja(fuente, (pago) => {
    setAnuncio(textoVoz(pago));
    if (sonido) anunciar(pago);
  });
  // Debe llamarse dentro de un toque: el navegador no permite sonido sin él.
  const encenderSonido = () => {
    activarSonido();
    setSonido(true);
  };
  usePantallaEncendida(caja.fase === "activa");

  if (caja.fase === "sin_vincular") return <Vincular fuente={fuente} alTocar={encenderSonido} alVincular={caja.reiniciar} />;

  // Sin menú mientras no se sabe si está vinculada: evita un parpadeo al llegar desde el ingreso.
  if (caja.fase === "cargando" && caja.enLinea) return <p role="status" className="p-6 text-center text-slate-600">Abriendo la caja…</p>;
  if (caja.fase === "desactivada") {
    return (
      <Entrada titulo="Caja desactivada" texto="El acceso de este negocio está desactivado. Avisa al dueño.">
        <p className="mt-4">Esta caja sigue vinculada: cuando se reactive, volverá sola. No necesitas otro código.</p>
      </Entrada>
    );
  }

  const estado = estadoConexion(caja.datos, caja.enLinea);
  // Lo que exige verificar ocupa todo el ancho; lo normal es una etiqueta discreta.
  const forma = estado.nivel === "mal"
    ? "order-last w-full rounded-lg bg-alerta p-3 text-white"
    : `order-last w-full rounded-full px-3 py-1.5 text-sm sm:order-none sm:w-auto ${TONO[estado.nivel]}`;
  // Cambiar de sección no recarga: el sonido y los avisos siguen activos.
  const secciones: Seccion[] = [
    { texto: "Pagos en vivo", icono: "pagos", actual: !enCierre, alPulsar: () => setEnCierre(false) },
    { texto: "Cierre de caja", icono: "cierres", ...(cierre && { actual: enCierre, alPulsar: () => setEnCierre(true) }) },
  ];
  const pendientes = caja.datos?.pagos.filter((p) => p.estado === "recibido").length ?? 0;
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
      <h1 className="text-2xl font-bold text-tinta">{caja.datos?.negocio ?? "Caja"}</h1>
      {caja.datos && <p className="text-slate-600">{enCierre ? "Cierre de caja" : "Pagos en vivo"} · {caja.datos.sucursal} · Actualizado {mostrarHora(caja.datos.ahora)}</p>}
      <p aria-live="assertive" className="sr-only">{anuncio}</p>

      {!sonido && caja.datos && (
        <button type="button" onClick={encenderSonido} className="mt-4 w-full rounded-lg bg-amber-300 p-4 text-lg font-semibold text-slate-900">
          Activar sonido y voz
        </button>
      )}
      {caja.datos && cierre?.({ activo: enCierre, pendientes, alIr: () => setEnCierre(true) })}
      {caja.datos && !enCierre && <Pagos fuente={fuente} datos={caja.datos} vigente={caja.enLinea} actualizar={caja.actualizarYa} />}
    </Marco>
  );
}

function Pagos({ fuente, datos, vigente, actualizar }: { fuente: FuenteCaja; datos: DatosCaja; vigente: boolean; actualizar: () => void }) {
  const [atendiendo, setAtendiendo] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [descartado, setDescartado] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const ilegible = avisoIlegible(datos, descartado);

  const atender = async (pago: PagoCaja) => {
    setAtendiendo(pago.id);
    setMensaje("");
    try {
      if (!(await fuente.atender(pago.id))) setMensaje("Ese pago ya fue atendido. No lo uses para otra venta.");
      actualizar();
    } catch {
      setMensaje("No se pudo marcar. Revisa la conexión e intenta otra vez.");
    }
    setAtendiendo(null);
  };

  const buscando = busqueda.trim() !== "";
  // Al buscar, todo va a la tabla para que el resultado esté en un solo lugar.
  const { destacado, resto } = buscando
    ? { destacado: null, resto: filtrarPagos(ordenar(datos.pagos), busqueda) }
    : separarDestacado(datos.pagos);
  const lector = estadoLector(datos.lector, datos.ahora);
  const sinAtender = datos.pagos.filter((p) => p.estado === "recibido").length;
  const boton = (pago: PagoCaja, clase: string) => (
    <button type="button" disabled={!vigente || atendiendo !== null} onClick={() => void atender(pago)} className={clase}>
      Marcar como atendido
    </button>
  );

  return (
    <div className="mt-4 space-y-4 lg:space-y-5">
      {ilegible && (
        <div role="alert" className="rounded-xl border-2 border-amber-600 bg-amber-50 p-3">
          <p className="font-semibold">Llegó un aviso que no pudimos leer. Verifica con el dueño.</p>
          <div className="mt-1 flex items-center justify-between">
            <span>{mostrarHora(ilegible)}</span>
            <button type="button" onClick={() => setDescartado(ilegible)} className="p-2 font-semibold text-marca underline">Entendido</button>
          </div>
        </div>
      )}
      {mensaje && <p role="alert" className="rounded-xl bg-red-100 p-3 font-semibold text-red-900">{mensaje}</p>}
      {!vigente && <p className="font-semibold text-red-900">Lista de las {mostrarHora(datos.ahora)}. Puede faltar algún pago.</p>}

      <div className={`grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5 ${vigente ? "" : "opacity-60"}`}>
        <Dato titulo="Total recibido hoy" valor={formatearSoles(totalDelDia(datos.pagos))}>Solo Yape</Dato>
        <Dato titulo="Avisos de pago" valor={String(datos.pagos.length)}>{sinAtender} sin atender</Dato>
        <Dato titulo="Estado del lector" valor={vigente ? lector.estado : "Sin conexión"} className="hidden lg:block">
          {datos.lector?.ultimaSenalEn ? `Última señal: ${mostrarHora(datos.lector.ultimaSenalEn)}` : "Todavía no envía señal"}
        </Dato>
      </div>

      {destacado && (
        <Destacado pago={destacado} reciente={vigente && esReciente(destacado, datos.ahora)} vigente={vigente}>
          {boton(destacado, `${BOTON} min-h-12 w-full lg:w-auto`)}
        </Destacado>
      )}

      <div className={`grid items-start gap-4 lg:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] ${vigente ? "" : "opacity-60"}`}>
        <TablaPagos
          titulo={destacado ? "Otros pagos de hoy" : "Pagos de hoy"}
          vacio={buscando ? "Ningún pago de hoy coincide." : destacado ? "No hay otros pagos hoy." : "Todavía no hay Yapes hoy."}
          herramienta={datos.pagos.length > 0 && <Buscador valor={busqueda} cambiar={setBusqueda} className="w-full sm:w-64" />}
          filas={resto.map((p) => ({
            ...p, atendido: p.estado === "atendido", retraso: llegoConRetraso(p), destacado: vigente && esReciente(p, datos.ahora),
          }))}
          accion={(fila) => {
            const pago = resto.find((p) => p.id === fila.id);
            return pago && boton(pago, "min-h-11 w-full rounded-lg border-2 border-marca bg-superficie px-2 py-1 font-semibold text-marca hover:bg-marca-suave disabled:opacity-60 md:text-sm");
          }}
        />
        <GraficoHoras pagos={datos.pagos} />
      </div>
    </div>
  );
}

function Destacado({ pago, reciente, vigente, children }: { pago: PagoCaja; reciente: boolean; vigente: boolean; children: ReactNode }) {
  return (
    <section
      aria-label="Último pago sin atender"
      className={`${TARJETA} border-l-4 p-4 lg:flex lg:items-center lg:gap-8 lg:p-5 ${reciente ? "border-l-exito-vivo" : "border-l-marca"} ${vigente ? "" : "opacity-60"}`}
    >
      <div className="min-w-0 grow">
        <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${reciente ? "bg-exito-suave text-exito" : "bg-marca-suave text-marca"}`}>
          <Icono nombre={reciente ? "listo" : "espera"} className="size-4" />{reciente ? "Nuevo aviso de pago" : "Sin atender"}
        </p>
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 lg:justify-start">
          <span className="text-4xl font-bold tabular-nums text-exito">{formatearSoles(pago.montoCentimos)}</span>
          <span className="text-3xl font-bold tabular-nums slashed-zero text-tinta"><span className="text-lg">Cód:</span> {pago.codigo ?? "—"}</span>
          <span className="w-full min-w-0 break-words lg:w-auto">{pago.pagador} · {mostrarHora(pago.recibidoEn)}</span>
        </div>
        {llegoConRetraso(pago) && <p className="font-semibold text-amber-900">Llegó con retraso</p>}
      </div>
      <div className="mt-3 shrink-0 lg:mt-0">{children}</div>
    </section>
  );
}
