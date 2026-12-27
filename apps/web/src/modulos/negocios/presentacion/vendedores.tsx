"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NOMBRE_PRODUCTO } from "../../../compartido/config/producto";
import { BOTON } from "../../../compartido/ui/campo";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { Copiable } from "../../../compartido/ui/copiable";
import { SELECTOR } from "../../../compartido/ui/filtro-fechas";
import { Modal } from "../../../compartido/ui/modal";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import { mostrarCodigo } from "../../../compartido/vinculacion/codigo";
import type { NegocioPanel, SucursalPanel, VendedorPanel } from "../dominio/panel";

export type CrearCodigoCaja = (sucursalId: string, nombre: string) => Promise<{ error: string } | null>;
type Accion = (id: string) => Promise<{ error: string } | null>;
export type AccionesVendedores = { crear: CrearCodigoCaja; quitar: Accion; anular: Accion; cambiar: Accion };
type Local = { sucursal: SucursalPanel; nombre: string };

const SECUNDARIO = "rounded-lg border-2 border-marca px-4 py-1.5 font-semibold text-marca hover:bg-marca-suave";
const ETIQUETA = "rounded-full px-2.5 py-0.5 text-sm font-semibold";

/** Todos a la vista, por sucursal: quien ya está vinculado y quien tiene su código por usar. */
export function Vendedores({ negocios, acciones }: { negocios: NegocioPanel[]; acciones: AccionesVendedores }) {
  const [agregando, setAgregando] = useState(false);
  const [viendo, setViendo] = useState<{ sucursalId: string; nombre: string } | null>(null);
  const locales: Local[] = negocios.flatMap((n) => n.sucursales.map((s) => ({ sucursal: s, nombre: negocios.length > 1 ? `${n.nombre} · ${s.nombre}` : s.nombre })));
  const elegida = viendo && locales.find((l) => l.sucursal.id === viendo.sucursalId)?.sucursal;
  const vinculado = elegida?.cajas.find((c) => c.nombre === viendo?.nombre);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-tinta">Vendedores</h1>
        {locales.length > 0 && <button type="button" onClick={() => setAgregando(true)} className={BOTON}>+ Agregar vendedor</button>}
      </div>
      {locales.length === 0 && <p className="mt-4">Primero <Link href="/panel/sucursales" className="font-semibold text-marca underline">agrega una sucursal</Link>.</p>}
      {locales.map((l) => <Lista key={l.sucursal.id} local={l} acciones={acciones} ver={(nombre) => setViendo({ sucursalId: l.sucursal.id, nombre })} />)}
      {locales.length > 0 && <a href="/caja" target="_blank" rel="noreferrer" className="mt-3 inline-block p-2 pl-0 font-semibold text-marca underline">Abrir la pantalla del vendedor</a>}

      {agregando && (
        <Modal titulo="Agregar vendedor" cerrar={() => setAgregando(false)}>
          <Formulario locales={locales} crear={acciones.crear} alCrear={(sucursalId, nombre) => {
            setAgregando(false);
            setViendo({ sucursalId, nombre });
          }} />
        </Modal>
      )}
      {viendo && elegida && (
        <Modal titulo={viendo.nombre} cerrar={() => setViendo(null)}>
          <Codigo
            vendedor={vinculado ?? elegida.codigos.find((c) => c.nombre === viendo.nombre)} vinculado={vinculado !== undefined} cerrar={() => setViendo(null)}
            cambiar={() => (vinculado ? acciones.cambiar(vinculado.id) : acciones.crear(viendo.sucursalId, viendo.nombre))}
          />
        </Modal>
      )}
    </>
  );
}

function Lista({ local: { sucursal: s, nombre }, acciones, ver }: { local: Local; acciones: AccionesVendedores; ver: (nombre: string) => void }) {
  return (
    <section aria-label={nombre} className={`${TARJETA} mt-4 p-4 lg:p-5`}>
      <h2 className="break-words text-lg font-bold text-tinta">{nombre}</h2>
      {s.cajas.length + s.codigos.length === 0 && <p className="mt-2 text-slate-600">Todavía no tiene vendedores. Cada uno se vincula una sola vez y valida los pagos desde su celular.</p>}
      <ul className="divide-y divide-borde">
        {s.codigos.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="min-w-0">
              <span className="block break-words font-semibold">{c.nombre}</span>
              <span className={`${ETIQUETA} bg-amber-100 text-amber-900`}>Falta vincular</span>
            </span>
            <span className="flex flex-wrap items-center gap-3">
              <button type="button" aria-label={`Ver código: ${c.nombre}`} onClick={() => ver(c.nombre)} className={SECUNDARIO}>Ver código</button>
              <Confirmar texto="Quitar código" pregunta={`El código de ${c.nombre} dejará de servir.`} accion={acciones.anular.bind(null, c.id)} />
            </span>
          </li>
        ))}
        {s.cajas.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="min-w-0">
              <span className="block break-words font-semibold">{c.nombre}</span>
              <span className={`${ETIQUETA} bg-exito-suave text-exito`}>Vinculado</span>
            </span>
            <span className="flex flex-wrap items-center gap-3">
              <button type="button" aria-label={`Ver código: ${c.nombre}`} onClick={() => ver(c.nombre)} className={SECUNDARIO}>Ver código</button>
              <Link href={`/panel/caja/${c.id}`} aria-label={`Ver pagos de ${c.nombre}`} className={SECUNDARIO}>Ver pagos</Link>
              <Confirmar texto="Quitar vendedor" pregunta={`${c.nombre} ya no podrá validar pagos y su código dejará de servir.`} accion={acciones.quitar.bind(null, c.id)} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Formulario({ locales, crear, alCrear }: { locales: Local[]; crear: CrearCodigoCaja; alCrear: (sucursalId: string, nombre: string) => void }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  return (
    <form onSubmit={async (x) => {
      x.preventDefault();
      const datos = new FormData(x.currentTarget);
      const nombre = String(datos.get("nombre")).trim();
      const sucursalId = String(datos.get("sucursal") ?? locales[0]!.sucursal.id);
      if (!nombre) return setError("Escribe un nombre.");
      setOcupado(true);
      setError("");
      const r = await crear(sucursalId, nombre).catch(() => ({ error: "No se pudo crear el código. Intenta otra vez." }));
      setOcupado(false);
      if (r) setError(r.error);
      else alCrear(sucursalId, nombre);
    }}>
      <label className="block font-semibold">
        Nombre del vendedor
        <input name="nombre" placeholder="Ejemplo: Ana" required maxLength={80} autoComplete="off" className="mt-1 block w-full rounded-lg border-2 border-slate-400 bg-superficie p-3 text-lg font-normal" />
      </label>
      {locales.length > 1 && (
        <label className="mt-3 block font-semibold">
          ¿En qué sucursal trabaja?
          <select name="sucursal" className={SELECTOR}>
            {locales.map((l) => <option key={l.sucursal.id} value={l.sucursal.id}>{l.nombre}</option>)}
          </select>
        </label>
      )}
      <p className="mt-2 text-slate-600">Uno por cada celular o computadora. Podrá validar pagos, sin ver los demás.</p>
      {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
      <button disabled={ocupado} className={`${BOTON} mt-4 w-full`}>{ocupado ? "Creando…" : "Crear código"}</button>
    </form>
  );
}

const enlaceWhatsapp = (nombre: string, { codigo, enlace }: { codigo: string; enlace: string }) =>
  `https://wa.me/?text=${encodeURIComponent(`Abre ${NOMBRE_PRODUCTO} para "${nombre}": ${enlace}\nCódigo: ${mostrarCodigo(codigo)}\nSirve para un solo equipo.`)}`;

const REVISAR = 4_000;

function Codigo({ vendedor: c, vinculado, cambiar, cerrar }: { vendedor: VendedorPanel | undefined; vinculado: boolean; cambiar: () => Promise<{ error: string } | null>; cerrar: () => void }) {
  const router = useRouter();
  // Mientras falta vincular, comprueba si el vendedor ya lo usó.
  useEffect(() => {
    if (vinculado) return;
    const reloj = setInterval(() => !document.hidden && router.refresh(), REVISAR);
    return () => clearInterval(reloj);
  }, [vinculado, router]);

  if (!c) return <p role="status">Cargando el código…</p>;
  return (
    <div className="text-center">
      <p role="status" className={vinculado ? "rounded-lg bg-exito-suave p-2 font-semibold text-exito" : "text-slate-600"}>
        {vinculado ? "Ya está vinculado y puede validar pagos." : "Esperando al vendedor… Que escanee el QR, o envíaselo."}
      </p>
      {c.acceso ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
          <img src={c.acceso.qr} alt="Código QR para vincular al vendedor" width={210} height={210} className="mx-auto my-2" />
          <p className="font-mono text-3xl font-bold tracking-widest text-tinta">{mostrarCodigo(c.acceso.codigo)}</p>
          <p className="mt-1 text-sm text-slate-600">No vence. Si lo usa en otro celular, el anterior se desconecta.</p>
          <a href={enlaceWhatsapp(c.nombre, c.acceso)} target="_blank" rel="noreferrer" className={`${BOTON} mt-4 block`}>Enviar por WhatsApp</a>
          <div className="text-left"><Copiable etiqueta="Enlace para el vendedor" valor={c.acceso.enlace} /></div>
          <a href={c.acceso.enlace} target="_blank" rel="noreferrer" className="mt-1 inline-block p-2 font-semibold text-marca underline">Abrirlo en este equipo</a>
        </>
      ) : <p className="mt-3">Su código es de una versión anterior y no se puede mostrar. Pulsa Cambiar código y desde entonces lo verás siempre.</p>}
      <div className="mt-2 border-t border-borde pt-2">
        <Confirmar texto="Cambiar código" pregunta={vinculado ? "El código actual dejará de servir. Su celular seguirá vinculado." : "El código actual dejará de servir."} accion={cambiar} />
      </div>
      <button type="button" onClick={cerrar} className="p-2 font-semibold underline">Cerrar</button>
    </div>
  );
}
