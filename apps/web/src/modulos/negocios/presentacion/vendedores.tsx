"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NOMBRE_PRODUCTO } from "../../../compartido/config/producto";
import { BOTON } from "../../../compartido/ui/campo";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { Copiable } from "../../../compartido/ui/copiable";
import { Modal } from "../../../compartido/ui/modal";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import { mostrarCodigo } from "../../../compartido/vinculacion/codigo";
import { nombreLibre, type CodigoPendiente } from "../dominio/panel";

export type CrearCodigoCaja = (sucursalId: string, nombre: string) => Promise<{ error: string } | null>;
type Accion = (id: string) => Promise<{ error: string } | null>;
type Props = { sucursalId: string; cajas: { id: string; nombre: string }[]; codigos: CodigoPendiente[]; crear: CrearCodigoCaja; quitar: Accion; anular: Accion };

const SECUNDARIO = "rounded-lg border-2 border-marca px-4 py-1.5 font-semibold text-marca hover:bg-marca-suave";
const ETIQUETA = "rounded-full px-2.5 py-0.5 text-sm font-semibold";

/** Una sola lista: quien ya está vinculado y quien todavía tiene su código por usar. */
export function Vendedores({ sucursalId, cajas, codigos, crear, quitar, anular }: Props) {
  // "" abre el formulario; un nombre, su código.
  const [viendo, setViendo] = useState<string | null>(null);
  const cerrar = () => setViendo(null);
  return (
    <section aria-label="Vendedores y cajas" className={`${TARJETA} p-4 lg:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-tinta">Vendedores y cajas</h3>
        <button type="button" onClick={() => setViendo("")} className={BOTON}>+ Agregar vendedor</button>
      </div>
      {cajas.length + codigos.length === 0 && <p className="mt-3 text-slate-600">Agrega a cada vendedor para que vea los pagos de este local en su celular. Se vincula una sola vez.</p>}
      <ul className="mt-2 divide-y divide-borde">
        {codigos.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="min-w-0">
              <span className="block break-words font-semibold">{c.nombre}</span>
              <span className={`${ETIQUETA} bg-amber-100 text-amber-900`}>Falta vincular</span>
            </span>
            <span className="flex flex-wrap items-center gap-3">
              <button type="button" aria-label={`Ver código: ${c.nombre}`} onClick={() => setViendo(c.nombre)} className={SECUNDARIO}>Ver código</button>
              <Confirmar texto="Quitar código" pregunta={`El código de ${c.nombre} dejará de servir.`} accion={anular.bind(null, c.id)} />
            </span>
          </li>
        ))}
        {cajas.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="min-w-0">
              <span className="block break-words font-semibold">{c.nombre}</span>
              <span className={`${ETIQUETA} bg-exito-suave text-exito`}>Vinculado</span>
            </span>
            <span className="flex flex-wrap items-center gap-3">
              <Link href={`/panel/caja/${c.id}`} aria-label={`Ver caja: ${c.nombre}`} className={SECUNDARIO}>Ver caja</Link>
              <Confirmar texto="Quitar caja" pregunta={`${c.nombre} dejará de ver los pagos.`} accion={quitar.bind(null, c.id)} />
            </span>
          </li>
        ))}
      </ul>
      <a href="/caja" target="_blank" rel="noreferrer" className="mt-2 inline-block p-2 pl-0 font-semibold text-marca underline">Ir a la caja</a>

      {viendo === "" && (
        <Modal titulo="Agregar vendedor" cerrar={cerrar}>
          <Formulario sugerido={nombreLibre([...cajas, ...codigos])} crear={crear.bind(null, sucursalId)} alCrear={setViendo} />
        </Modal>
      )}
      {viendo && (
        <Modal titulo={viendo} cerrar={cerrar}>
          <Codigo pendiente={codigos.find((c) => c.nombre === viendo)} vinculado={cajas.some((c) => c.nombre === viendo)} cerrar={cerrar} />
        </Modal>
      )}
    </section>
  );
}

function Formulario({ sugerido, crear, alCrear }: { sugerido: string; crear: (nombre: string) => Promise<{ error: string } | null>; alCrear: (nombre: string) => void }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  return (
    <form onSubmit={async (x) => {
      x.preventDefault();
      const nombre = String(new FormData(x.currentTarget).get("nombre")).trim();
      if (!nombre) return setError("Escribe un nombre.");
      setOcupado(true);
      setError("");
      const r = await crear(nombre).catch(() => ({ error: "No se pudo crear el código. Intenta otra vez." }));
      setOcupado(false);
      if (r) setError(r.error);
      else alCrear(nombre);
    }}>
      <label className="block font-semibold">
        Nombre del vendedor o de la caja
        <input name="nombre" defaultValue={sugerido} onFocus={(x) => x.target.select()} required maxLength={80} autoComplete="off" className="mt-1 block w-full rounded-lg border-2 border-slate-400 bg-superficie p-3 text-lg font-normal" />
      </label>
      <p className="mt-2 text-slate-600">Uno por cada celular o computadora. Verá los pagos de este local.</p>
      {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
      <button disabled={ocupado} className={`${BOTON} mt-4 w-full`}>{ocupado ? "Creando…" : "Crear código"}</button>
    </form>
  );
}

const enlaceWhatsapp = (nombre: string, { codigo, enlace }: { codigo: string; enlace: string }) =>
  `https://wa.me/?text=${encodeURIComponent(`Abre ${NOMBRE_PRODUCTO} para "${nombre}": ${enlace}\nCódigo: ${mostrarCodigo(codigo)}\nSirve para un solo equipo.`)}`;

const REVISAR = 4_000;

function Codigo({ pendiente: c, vinculado, cerrar }: { pendiente: CodigoPendiente | undefined; vinculado: boolean; cerrar: () => void }) {
  const router = useRouter();
  const listo = !c && vinculado;
  // Mientras se muestra, comprueba si el vendedor ya lo usó.
  useEffect(() => {
    if (listo) return;
    const reloj = setInterval(() => !document.hidden && router.refresh(), REVISAR);
    return () => clearInterval(reloj);
  }, [listo, router]);

  if (listo) {
    return (
      <div role="status" className="text-center">
        <p className="rounded-xl bg-exito-suave p-5 text-lg font-bold text-exito">¡Listo! Ya está vinculado y puede ver los pagos.</p>
        <button type="button" onClick={cerrar} className={`${BOTON} mt-4 w-full`}>Cerrar</button>
      </div>
    );
  }
  if (!c) return <p role="status">Cargando el código…</p>;
  if (!c.acceso) return <p>Se creó con una versión anterior y no se puede mostrar. Agrega otro con el mismo nombre: lo reemplaza.</p>;
  return (
    <div className="text-center">
      <p>Que el vendedor escanee el QR con su celular, o envíaselo.</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
      <img src={c.acceso.qr} alt="Código QR para vincular la caja" width={210} height={210} className="mx-auto my-2" />
      <p className="font-mono text-3xl font-bold tracking-widest text-tinta">{mostrarCodigo(c.acceso.codigo)}</p>
      <p role="status" className="mt-1 text-sm text-slate-600">Esperando al vendedor… No vence y sirve para un solo equipo.</p>
      <a href={enlaceWhatsapp(c.nombre, c.acceso)} target="_blank" rel="noreferrer" className={`${BOTON} mt-4 block`}>Enviar por WhatsApp</a>
      <div className="text-left"><Copiable etiqueta="Enlace para el vendedor" valor={c.acceso.enlace} /></div>
      <a href={c.acceso.enlace} target="_blank" rel="noreferrer" className="mt-1 inline-block p-2 font-semibold text-marca underline">Abrir la caja en este equipo</a>
    </div>
  );
}
