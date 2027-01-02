"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { BOTON, BOTON_CHICO } from "../../../compartido/ui/botones";
import { Campo } from "../../../compartido/ui/campo";
import { MensajeError } from "../../../compartido/ui/mensaje-error";
import { formatearSoles, leerSoles } from "../../../compartido/dinero/dinero";
import { mostrarDia, mostrarHora } from "../../../compartido/fechas/fechas";
import { Dato, TARJETA } from "../../../compartido/ui/tarjeta";
import type { FuenteTurno } from "../aplicacion/puertos";
import { textoDiferencia, TIPOS, type Conteo, type EstadoTurno, type TipoMovimiento, type TurnoAbierto } from "../dominio/turno";
import { Diferencia, ListaMovimientos, ResumenCierre } from "./resumen";

const SIN_CONEXION = "No se pudo guardar. Revisa la conexión e intenta otra vez.";
const MONTO_INVALIDO = "Escribe un monto en soles, por ejemplo 25.50.";
const monto = { inputMode: "decimal", autoComplete: "off", placeholder: "0.00" } as const;

/** `activo`: la pestaña está a la vista. Si no, solo recuerda abrir el turno. */
export function TurnoCaja({ fuente, activo, pendientes, alIr }: { fuente: FuenteTurno; activo: boolean; pendientes: number; alIr: () => void }) {
  const [estado, setEstado] = useState<EstadoTurno | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const leer = useCallback(async () => {
    try {
      setEstado(await fuente.leer());
      setError("");
    } catch {
      setError("No se pudo leer el turno. Revisa la conexión.");
    }
  }, [fuente]);

  // Al entrar, y cada vez que cambian los pagos atendidos.
  useEffect(() => {
    const reloj = setTimeout(() => void leer(), 0);
    return () => clearTimeout(reloj);
  }, [leer, activo, pendientes]);

  /** Devuelve si se guardó. Siempre vuelve a leer: el pedido pudo llegar aunque fallara la respuesta. */
  const hacer = async (accion: () => Promise<void>) => {
    setOcupado(true);
    let falla = "";
    await accion().catch(() => { falla = SIN_CONEXION; });
    await leer();
    if (falla) setError(falla);
    setOcupado(false);
    return !falla;
  };

  if (!activo) {
    if (!estado || estado.turno) return null;
    return (
      <p className="mt-4 rounded-xl bg-marca-suave p-3">
        No hay un turno abierto: los pagos que atiendas no entrarán al cierre de caja.{" "}
        <button type="button" onClick={alIr} className={BOTON_CHICO}>Abrir turno</button>
      </p>
    );
  }
  return (
    <div className="mt-4 space-y-4 lg:space-y-5">
      {error && (
        <p role="alert" className="rounded-xl bg-red-100 p-3 font-semibold text-red-900">
          {error} <button type="button" onClick={() => void leer()} className={BOTON_CHICO}>Actualizar</button>
        </p>
      )}
      {!estado ? !error && <p className="py-8 text-center text-slate-600">Cargando…</p>
        : estado.turno
          ? <Abierto key={estado.turno.id} turno={estado.turno} pendientes={pendientes} fuente={fuente} ocupado={ocupado} hacer={hacer} />
          : <SinTurno estado={estado} ocupado={ocupado} abrir={(v, f) => hacer(() => fuente.abrir(v, f))} />}
    </div>
  );
}

function SinTurno({ estado, ocupado, abrir }: { estado: EstadoTurno; ocupado: boolean; abrir: (vendedor: string | null, fondo: number) => Promise<boolean> }) {
  const [error, setError] = useState("");
  const { ultimo, vendedores } = estado;
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const fondo = leerSoles(String(datos.get("fondo")));
    if (fondo === null) return setError(MONTO_INVALIDO);
    setError("");
    void abrir(vendedores.length ? String(datos.get("vendedor")) : null, fondo);
  };
  return (
    <>
      <form onSubmit={enviar} className={`${TARJETA} max-w-lg space-y-4 p-5`}>
        <h2 className="text-lg font-bold text-tinta">Abrir turno</h2>
        {vendedores.length > 0 && (
          <label className="block font-semibold">¿Quién atiende?
            <select name="vendedor" required defaultValue="" className="mt-1 block w-full rounded-lg border-2 border-slate-500 bg-superficie p-3 font-normal">
              <option value="" disabled>Elige tu nombre</option>
              {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nombre}</option>)}
            </select>
          </label>
        )}
        <Campo etiqueta="Efectivo con el que empiezas (S/)" ayuda="Cuenta el sencillo que hay en la caja. Si no hay, escribe 0." name="fondo" required {...monto} />
        <MensajeError texto={error} />
        <button disabled={ocupado} className={`${BOTON} w-full`}>Abrir turno</button>
      </form>
      {ultimo && (
        <section aria-label="Último cierre" className={`${TARJETA} p-5`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-tinta">Último cierre · {ultimo.vendedor} · {mostrarDia(ultimo.cerradoEn)}, {mostrarHora(ultimo.cerradoEn)}</h2>
            <Diferencia centimos={ultimo.diferenciaCentimos} />
          </div>
          <ResumenCierre cierre={ultimo} />
        </section>
      )}
    </>
  );
}

type Hacer = (accion: () => Promise<void>) => Promise<boolean>;

function Abierto({ turno: t, pendientes, fuente, ocupado, hacer }: { turno: TurnoAbierto; pendientes: number; fuente: FuenteTurno; ocupado: boolean; hacer: Hacer }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
        <Dato titulo="Turno de" valor={t.vendedor} className="col-span-2 lg:col-span-1">Desde {mostrarDia(t.abiertoEn)}, {mostrarHora(t.abiertoEn)} · Fondo {formatearSoles(t.fondoCentimos)}</Dato>
        <Dato titulo="Ventas en efectivo" valor={formatearSoles(t.ventasCentimos)}>Las que registres aquí</Dato>
        <Dato titulo="Yapes atendidos" valor={formatearSoles(t.digitalesCentimos)}>{t.digitales} en este turno</Dato>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
        <NuevoMovimiento fuente={fuente} ocupado={ocupado} hacer={hacer} />
        <section className={`${TARJETA} p-5`}>
          <h2 className="font-bold text-tinta">Movimientos del turno</h2>
          <ListaMovimientos movimientos={t.movimientos} ocupado={ocupado} alAnular={(id) => void hacer(() => fuente.anular(id))} />
        </section>
      </div>
      <Cerrar turno={t} pendientes={pendientes} fuente={fuente} ocupado={ocupado} hacer={hacer} />
    </>
  );
}

function NuevoMovimiento({ fuente, ocupado, hacer }: { fuente: FuenteTurno; ocupado: boolean; hacer: Hacer }) {
  const [tipo, setTipo] = useState<TipoMovimiento>("venta");
  const [error, setError] = useState("");
  // El mismo id al reintentar evita registrarlo dos veces; si algo cambia, es otro movimiento.
  const id = useRef<string | null>(null);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formulario = e.currentTarget;
    const datos = new FormData(formulario);
    const montoCentimos = leerSoles(String(datos.get("monto")));
    const motivo = String(datos.get("motivo") ?? "").trim();
    if (!montoCentimos) return setError(MONTO_INVALIDO);
    if (tipo !== "venta" && !motivo) return setError("Escribe el motivo.");
    setError("");
    const actual = (id.current ??= crypto.randomUUID());
    if (await hacer(() => fuente.registrar({ id: actual, tipo, montoCentimos, motivo }))) {
      id.current = null;
      formulario.reset();
    }
  };
  return (
    <form onSubmit={(e) => void enviar(e)} onChange={() => { id.current = null; }} className={`${TARJETA} space-y-4 p-5`}>
      <h2 className="font-bold text-tinta">Registrar efectivo</h2>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">Tipo de movimiento</legend>
        {(Object.keys(TIPOS) as TipoMovimiento[]).map((t) => (
          <label key={t} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-2 px-2 text-center font-semibold has-focus-visible:outline-3 has-focus-visible:outline-celeste ${tipo === t ? "border-marca bg-marca-suave text-marca" : "border-slate-400"}`}>
            {/* Sin "name": al limpiar el formulario se conserva el tipo elegido. */}
            <input type="radio" checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />{TIPOS[t]}
          </label>
        ))}
      </fieldset>
      <Campo etiqueta="Monto (S/)" name="monto" required {...monto} />
      <Campo etiqueta={tipo === "venta" ? "Detalle (opcional)" : "Motivo"} name="motivo" maxLength={200} required={tipo !== "venta"} autoComplete="off" />
      <MensajeError texto={error} />
      <button disabled={ocupado} className={`${BOTON} w-full`}>Registrar</button>
    </form>
  );
}

function Cerrar({ turno, pendientes, fuente, ocupado, hacer }: { turno: TurnoAbierto; pendientes: number; fuente: FuenteTurno; ocupado: boolean; hacer: Hacer }) {
  const [conteo, setConteo] = useState<Conteo | null>(null);
  const [error, setError] = useState("");
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const contado = leerSoles(String(datos.get("contado")));
    if (contado === null) return setError(MONTO_INVALIDO);
    setError("");
    void hacer(async () => {
      const r = await fuente.cerrar(turno.id, contado, String(datos.get("observacion") ?? ""));
      setConteo(r.cerrado ? null : r);
    });
  };
  return (
    <form onSubmit={enviar} className={`${TARJETA} space-y-4 p-5`}>
      <h2 className="text-lg font-bold text-tinta">Cerrar turno</h2>
      {pendientes > 0 && (
        <p className="rounded-lg bg-amber-100 p-3 font-semibold text-amber-900">
          {pendientes === 1 ? "Queda 1 pago sin atender." : `Quedan ${pendientes} pagos sin atender.`} Si son de este turno, márcalos antes de cerrar.
        </p>
      )}
      <Campo etiqueta="Efectivo contado (S/)" ayuda="Cuenta todos los billetes y monedas de la caja. No incluyas los Yapes." name="contado" required {...monto} />
      {conteo && (
        <div role="alert" className="space-y-3 rounded-lg border-2 border-red-800 p-4">
          <p className="text-lg font-bold text-red-800">{textoDiferencia(conteo.diferenciaCentimos)}</p>
          <p>Contaste {formatearSoles(conteo.contadoCentimos)} y se esperaban {formatearSoles(conteo.esperadoCentimos)}. Revisa si falta registrar algo. Si el conteo es correcto, explica la diferencia.</p>
          <Campo etiqueta="Observación" name="observacion" maxLength={500} autoComplete="off" />
        </div>
      )}
      <MensajeError texto={error} />
      <button disabled={ocupado} className={`${BOTON} w-full sm:w-auto`}>Cerrar turno</button>
      <p className="text-sm text-slate-600">Un turno cerrado ya no se puede cambiar.</p>
    </form>
  );
}
