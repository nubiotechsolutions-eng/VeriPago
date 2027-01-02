"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BOTON, BOTON_NEUTRO, BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { Encabezado } from "../../../compartido/ui/encabezado";
import { MensajeError } from "../../../compartido/ui/mensaje-error";
import { useAccion } from "../../../compartido/ui/usar-accion";
import { NOMBRE_PRODUCTO } from "../../../compartido/config/producto";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { FILA, TOCAR_FILA } from "../../../compartido/ui/fila";
import { Icono } from "../../../compartido/ui/iconos";
import { SELECTOR } from "../../../compartido/ui/filtro-fechas";
import { Modal } from "../../../compartido/ui/modal";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import { mostrarCodigo } from "../../../compartido/vinculacion/codigo";
import type { NegocioPanel, SucursalVendedores, VendedorPanel } from "../dominio/panel";

export type CrearCodigoCaja = (sucursalId: string, nombre: string) => Promise<{ error: string } | null>;
type Accion = (id: string) => Promise<{ error: string } | null>;
export type AccionesVendedores = { crear: CrearCodigoCaja; quitar: Accion; anular: Accion; cambiar: Accion };
type Local = { sucursal: SucursalVendedores; nombre: string };

const ETIQUETA = "rounded-full px-2.5 py-0.5 text-sm font-semibold";

/** Todos a la vista, por sucursal: quien ya está vinculado y quien tiene su código por usar. */
export function Vendedores({ negocios, acciones }: { negocios: NegocioPanel<SucursalVendedores>[]; acciones: AccionesVendedores }) {
  const [agregando, setAgregando] = useState(false);
  const [viendo, setViendo] = useState<{ sucursalId: string; nombre: string } | null>(null);
  const locales: Local[] = negocios.flatMap((n) => n.sucursales.map((s) => ({ sucursal: s, nombre: negocios.length > 1 ? `${n.nombre} · ${s.nombre}` : s.nombre })));
  const elegida = viendo && locales.find((l) => l.sucursal.id === viendo.sucursalId)?.sucursal;
  const vinculado = elegida?.cajas.find((c) => c.nombre === viendo?.nombre);
  return (
    <>
      <Encabezado titulo="Vendedores">
        {locales.length > 0 && <button type="button" onClick={() => setAgregando(true)} className={BOTON}>+ Agregar vendedor</button>}
      </Encabezado>
      {locales.length === 0 && <div className="mt-4"><p>Primero necesitas una sucursal.</p><Link href="/panel/sucursales" className={`${BOTON_SECUNDARIO} mt-3`}>Agregar una sucursal</Link></div>}
      {locales.map((l) => <Lista key={l.sucursal.id} local={l} ver={(nombre) => setViendo({ sucursalId: l.sucursal.id, nombre })} />)}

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
          <Detalle
            vendedor={vinculado ?? elegida.codigos.find((c) => c.nombre === viendo.nombre)} vinculado={vinculado !== undefined} cerrar={() => setViendo(null)}
            cambiar={() => (vinculado ? acciones.cambiar(vinculado.id) : acciones.crear(viendo.sucursalId, viendo.nombre))}
            quitar={vinculado ? acciones.quitar : acciones.anular}
          />
        </Modal>
      )}
    </>
  );
}

function Lista({ local: { sucursal: s, nombre }, ver }: { local: Local; ver: (nombre: string) => void }) {
  return (
    <section aria-label={nombre} className={`${TARJETA} mt-4 p-4 lg:p-5`}>
      <h2 className="break-words text-lg font-bold text-tinta">{nombre}</h2>
      {s.cajas.length + s.codigos.length === 0 && <p className="mt-2 text-slate-600">Todavía no tiene vendedores. Cada uno se vincula una sola vez y valida los pagos desde su celular.</p>}
      <ul className="divide-y divide-borde">
        {s.codigos.map((c) => <Fila key={c.id} nombre={c.nombre} vinculado={false} ver={ver} />)}
        {s.cajas.map((c) => <Fila key={c.id} nombre={c.nombre} vinculado ver={ver} />)}
      </ul>
    </section>
  );
}

function Fila({ nombre, vinculado, ver }: { nombre: string; vinculado: boolean; ver: (nombre: string) => void }) {
  return (
    <li className={`${FILA} -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3`}>
      <span className="min-w-0">
        <button type="button" aria-label={`Ver vendedor: ${nombre}`} onClick={() => ver(nombre)} className={`${TOCAR_FILA} block w-full break-words font-semibold`}>{nombre}</button>
        <span className={`${ETIQUETA} ${vinculado ? "bg-exito-suave text-exito" : "bg-amber-100 text-amber-900"}`}>{vinculado ? "Vinculado" : "Falta vincular"}</span>
      </span>
      <Icono nombre="abrir" className="size-5 text-slate-600" />
    </li>
  );
}

function Formulario({ locales, crear, alCrear }: { locales: Local[]; crear: CrearCodigoCaja; alCrear: (sucursalId: string, nombre: string) => void }) {
  const { ocupado, error, avisar, ejecutar } = useAccion("No se pudo crear el código. Intenta otra vez.");
  return (
    <form onSubmit={(x) => {
      x.preventDefault();
      const datos = new FormData(x.currentTarget);
      const nombre = String(datos.get("nombre")).trim();
      const sucursalId = String(datos.get("sucursal") ?? locales[0]!.sucursal.id);
      if (!nombre) return avisar("Escribe un nombre.");
      void ejecutar(() => crear(sucursalId, nombre), () => alCrear(sucursalId, nombre));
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
      <MensajeError texto={error} className="mt-2" />
      <button disabled={ocupado} className={`${BOTON} mt-4 w-full`}>{ocupado ? "Creando…" : "Crear código"}</button>
    </form>
  );
}

const enlaceWhatsapp = (nombre: string, { codigo, enlace }: { codigo: string; enlace: string }) =>
  `https://wa.me/?text=${encodeURIComponent(`Abre ${NOMBRE_PRODUCTO} para "${nombre}": ${enlace}\nCódigo: ${mostrarCodigo(codigo)}\nSirve para un solo equipo.`)}`;

const REVISAR = 4_000;

type PropsDetalle = { vendedor: VendedorPanel | undefined; vinculado: boolean; cambiar: () => Promise<{ error: string } | null>; quitar: Accion; cerrar: () => void };

/** El único lugar donde se actúa sobre un vendedor. */
function Detalle({ vendedor: c, vinculado, cambiar, quitar, cerrar }: PropsDetalle) {
  const router = useRouter();
  // Mientras falta vincular, comprueba si el vendedor ya lo usó.
  useEffect(() => {
    if (vinculado) return;
    const reloj = setInterval(() => !document.hidden && router.refresh(), REVISAR);
    return () => clearInterval(reloj);
  }, [vinculado, router]);

  if (!c) return <p role="status">Cargando el código…</p>;
  const codigo = <Codigo vendedor={c} vinculado={vinculado} cambiar={cambiar} />;
  return (
    <>
      <p role="status" className={`text-center ${vinculado ? "rounded-lg bg-exito-suave p-2 font-semibold text-exito" : "text-slate-600"}`}>
        {vinculado ? "Ya está vinculado y puede validar pagos." : "Esperando al vendedor… Que escanee el QR, o envíaselo."}
      </p>
      {vinculado ? (
        <>
          <Link href={`/panel/caja/${c.id}`} className={`${BOTON} mt-4 block`}>Ver sus pagos</Link>
          <details className="mt-4 rounded-lg border border-borde p-3">
            <summary className="cursor-pointer font-semibold text-tinta">Código para otro celular</summary>
            {codigo}
          </details>
        </>
      ) : codigo}
      <div className="mt-4 border-t border-borde pt-4 text-center">
        <Confirmar
          texto={vinculado ? "Quitar vendedor" : "Quitar código"}
          pregunta={vinculado ? `${c.nombre} ya no podrá validar pagos y su código dejará de servir.` : `El código de ${c.nombre} dejará de servir.`}
          accion={async () => {
            const falla = await quitar(c.id);
            if (!falla) cerrar();
            return falla;
          }}
        />
      </div>
    </>
  );
}

function Codigo({ vendedor: c, vinculado, cambiar }: { vendedor: VendedorPanel; vinculado: boolean; cambiar: PropsDetalle["cambiar"] }) {
  return (
    <div className="mt-2 text-center">
      {c.acceso ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
          <img src={c.acceso.qr} alt="Código QR para vincular al vendedor" width={210} height={210} className="mx-auto my-2" />
          <p className="font-mono text-3xl font-bold tracking-widest text-tinta">{mostrarCodigo(c.acceso.codigo)}</p>
          <p className="mt-1 text-sm text-slate-600">No vence. Si lo usa en otro celular, el anterior se desconecta.</p>
          <a href={enlaceWhatsapp(c.nombre, c.acceso)} target="_blank" rel="noreferrer" className={`${vinculado ? BOTON_SECUNDARIO : BOTON} mt-4 w-full ${vinculado ? "" : "block"}`}>Enviar por WhatsApp</a>
          <a href={c.acceso.enlace} target="_blank" rel="noreferrer" className={`${BOTON_NEUTRO} mt-3 w-full`}>Abrirlo en este equipo</a>
        </>
      ) : <p className="mt-3">Su código es de una versión anterior y no se puede mostrar. Pulsa Cambiar código y desde entonces lo verás siempre.</p>}
      {/* Sin usar, el código no vence: cambiarlo no aporta nada. */}
      {(vinculado || !c.acceso) && <div className="mt-3"><Confirmar texto="Cambiar código" pregunta={vinculado ? "El código actual dejará de servir. Su celular seguirá vinculado." : "El código actual dejará de servir."} accion={cambiar} /></div>}
    </div>
  );
}
