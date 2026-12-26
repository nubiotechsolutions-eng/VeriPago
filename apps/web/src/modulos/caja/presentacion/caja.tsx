"use client";

import { useState } from "react";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import type { FuenteCaja } from "../aplicacion/puertos";
import { avisoIlegible, esReciente, estadoConexion, llegoConRetraso, ordenar, textoVoz, type DatosCaja, type EstadoConexion, type PagoCaja } from "../dominio/caja";
import { activarSonido, anunciar } from "./sonido";
import { useCaja, usePantallaEncendida } from "./usar-caja";
import { Vincular } from "./vincular";

const COLOR: Record<EstadoConexion["nivel"], string> = {
  bien: "bg-green-100 text-green-950",
  mal: "bg-red-800 text-white",
  gris: "bg-stone-200 text-stone-900",
};

export function Caja({ fuente }: { fuente: FuenteCaja }) {
  const [sonido, setSonido] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const caja = useCaja(fuente, (pago) => {
    setAnuncio(textoVoz(pago));
    if (sonido) anunciar(pago);
  });
  usePantallaEncendida(caja.fase === "activa");

  if (caja.fase === "sin_vincular") return <Vincular fuente={fuente} alVincular={caja.reiniciar} />;

  const estado = estadoConexion(caja.datos, caja.enLinea);
  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="text-2xl font-bold">{caja.datos?.negocio ?? "Caja"}</h1>
      {caja.datos && <p className="text-stone-600">{caja.datos.sucursal}</p>}
      <p role="status" className={`sticky top-2 z-10 my-3 rounded-lg p-3 font-semibold ${COLOR[estado.nivel]}`}>
        {estado.texto}
      </p>
      <p aria-live="assertive" className="sr-only">{anuncio}</p>

      {!sonido && caja.datos && (
        <button
          type="button"
          onClick={() => {
            activarSonido();
            setSonido(true);
          }}
          className="mb-3 w-full rounded-lg bg-amber-300 p-4 text-lg font-semibold"
        >
          Activar sonido y voz
        </button>
      )}
      {caja.datos && <Lista fuente={fuente} datos={caja.datos} vigente={caja.enLinea} actualizar={caja.actualizarYa} />}
    </main>
  );
}

function Lista({ fuente, datos, vigente, actualizar }: { fuente: FuenteCaja; datos: DatosCaja; vigente: boolean; actualizar: () => void }) {
  const [atendiendo, setAtendiendo] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [descartado, setDescartado] = useState<string | null>(null);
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

  return (
    <>
      {ilegible && (
        <div role="alert" className="mb-3 rounded-lg border-2 border-amber-600 bg-amber-50 p-3">
          <p className="font-semibold">Llegó un aviso que no pudimos leer. Verifica con el dueño.</p>
          <div className="mt-1 flex items-center justify-between">
            <span>{mostrarHora(ilegible)}</span>
            <button type="button" onClick={() => setDescartado(ilegible)} className="p-2 font-semibold underline">Entendido</button>
          </div>
        </div>
      )}
      {mensaje && <p role="alert" className="mb-3 rounded-lg bg-red-100 p-3 font-semibold text-red-900">{mensaje}</p>}
      {!vigente && <p className="mb-2 font-semibold text-red-900">Lista de las {mostrarHora(datos.ahora)}. Puede faltar algún pago.</p>}

      {datos.pagos.length === 0 ? (
        <p className="py-12 text-center text-stone-600">
          Todavía no hay avisos de pago hoy.<br />Si un cliente dice que ya pagó, verifica con el dueño.
        </p>
      ) : (
        <ul className={vigente ? "" : "opacity-60"}>
          {ordenar(datos.pagos).map((pago) => (
            <Pago
              key={pago.id} pago={pago} reciente={vigente && esReciente(pago, datos.ahora)}
              bloqueado={!vigente || atendiendo !== null} atender={() => void atender(pago)}
            />
          ))}
        </ul>
      )}
    </>
  );
}

function Pago({ pago, reciente, bloqueado, atender }: { pago: PagoCaja; reciente: boolean; bloqueado: boolean; atender: () => void }) {
  const atendido = pago.estado === "atendido";
  const fondo = atendido
    ? "border-stone-200 bg-stone-50 text-stone-600"
    : reciente ? "border-green-900 bg-green-900 text-white" : "border-stone-300 bg-white";
  const boton = reciente ? "bg-white text-green-950" : "bg-green-900 text-white";

  return (
    <li className={`mb-3 rounded-lg border p-4 ${fondo}`}>
      <p className="text-sm font-semibold">{reciente ? "Nuevo aviso de pago recibido" : "Aviso de pago recibido"} · Yape</p>
      <div className="mt-1 flex items-end justify-between gap-3 tabular-nums">
        <span className={atendido ? "text-2xl font-bold" : "text-4xl font-bold"}>{formatearSoles(pago.montoCentimos)}</span>
        <span className="text-right">
          <span className="block text-sm">código</span>
          <span className={`font-mono font-bold ${atendido ? "text-2xl" : "text-4xl"}`}>{pago.codigo ?? "—"}</span>
        </span>
      </div>
      <p className="mt-1 break-words">{pago.pagador} · {mostrarHora(pago.recibidoEn)}</p>
      {llegoConRetraso(pago) && <p className="font-semibold">Llegó con retraso</p>}
      {atendido ? (
        <p className="mt-1 font-semibold">Atendido por {pago.atendidoPor}</p>
      ) : (
        <button type="button" disabled={bloqueado} onClick={atender} className={`mt-3 w-full rounded-lg p-3 text-lg font-semibold disabled:opacity-60 ${boton}`}>
          Marcar como atendido
        </button>
      )}
    </li>
  );
}
