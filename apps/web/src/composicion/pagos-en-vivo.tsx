"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { formatearSoles } from "../compartido/dinero/dinero";
import { BotonConfirmar } from "../compartido/ui/confirmar-pago";
import { pagosNuevos, type PagoReciente } from "../modulos/pagos/aplicacion/pagos-nuevos";
import { crearClienteNavegador } from "./cliente-navegador";
import { confirmarPago } from "./panel";

const EN_VIVO = 30_000;
const SIN_CONEXION_EN_VIVO = 5_000;
const JUNTAR = 200;
const DURACION_AVISO = 7_000;
const MAXIMO_AVISOS = 3;

const EnVivo = createContext(false);

type Props = { sucursales: string[]; ultimos: PagoReciente[]; ahora: string; children: ReactNode };

/**
 * Vive en el marco del panel: sigue conectado al cambiar de sección.
 * El aviso no trae datos: solo dice que hay algo nuevo y el servidor vuelve a leer
 * con los permisos del dueño. Si la conexión en vivo falla, consulta cada 5 segundos.
 */
export function PagosEnVivo({ sucursales, ultimos, ahora, children }: Props) {
  const router = useRouter();
  const [conectadas, setConectadas] = useState<ReadonlySet<string>>(new Set());
  const [leidos, setLeidos] = useState(ultimos);
  const [avisos, setAvisos] = useState<PagoReciente[]>([]);
  const lista = sucursales.join(",");
  const enVivo = sucursales.length > 0 && sucursales.every((id) => conectadas.has(id));

  if (leidos !== ultimos) {
    setLeidos(ultimos);
    const nuevos = pagosNuevos(leidos, ultimos, ahora);
    if (nuevos.length > 0) setAvisos([...nuevos, ...avisos]);
  }
  const cerrar = useCallback((id: string) => setAvisos((antes) => antes.filter((p) => p.id !== id)), []);

  useEffect(() => {
    if (!lista) return;
    const cliente = crearClienteNavegador();
    let espera: ReturnType<typeof setTimeout> | undefined;
    const alNovedad = () => {
      clearTimeout(espera);
      espera = setTimeout(() => router.refresh(), JUNTAR);
    };
    const canales = lista.split(",").map((id) =>
      cliente
        .channel(`sucursal:${id}`, { config: { private: true } })
        .on("broadcast", { event: "novedad" }, alNovedad)
        .subscribe((estado) => {
          setConectadas((antes) => {
            const nuevas = new Set(antes);
            if (estado === "SUBSCRIBED") nuevas.add(id);
            else nuevas.delete(id);
            return nuevas;
          });
          // Al conectar puede haber llegado algo entre la carga y este momento.
          if (estado === "SUBSCRIBED") alNovedad();
        }),
    );
    return () => {
      clearTimeout(espera);
      canales.forEach((c) => void cliente.removeChannel(c));
    };
  }, [lista, router]);

  useEffect(() => {
    const actualizar = () => !document.hidden && router.refresh();
    const reloj = setInterval(actualizar, enVivo ? EN_VIVO : SIN_CONEXION_EN_VIVO);
    // Al volver a la pestaña, lo que se ve puede ser viejo.
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, [enVivo, router]);

  return (
    <EnVivo value={enVivo}>
      {children}
      <section aria-label="Pagos nuevos" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-50 mx-auto w-full max-w-md space-y-2 px-3">
        {avisos.slice(0, MAXIMO_AVISOS).map((p) => <Aviso key={p.id} pago={p} variasSucursales={sucursales.length > 1} cerrar={cerrar} />)}
      </section>
    </EnVivo>
  );
}

/** Los que no caben esperan su turno: cada uno se ve sus 7 segundos. */
function Aviso({ pago: p, variasSucursales, cerrar }: { pago: PagoReciente; variasSucursales: boolean; cerrar: (id: string) => void }) {
  // Si está confirmando, espera el resultado: un error no debe desaparecer sin leerse.
  const [confirmando, setConfirmando] = useState(false);
  useEffect(() => {
    if (confirmando) return;
    const reloj = setTimeout(() => cerrar(p.id), DURACION_AVISO);
    return () => clearTimeout(reloj);
  }, [p.id, cerrar, confirmando]);

  return (
    <div className="pointer-events-auto rounded-xl border-2 border-exito bg-superficie p-4 shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-exito">Nuevo Yape{variasSucursales && ` · ${p.sucursal}`}</p>
        <button type="button" onClick={() => cerrar(p.id)} aria-label="Cerrar aviso" className="-mr-2 -mt-2 rounded-lg px-3 py-1 text-2xl leading-none text-slate-600 hover:bg-slate-100">×</button>
      </div>
      <p className="text-3xl font-bold text-tinta">{formatearSoles(p.montoCentimos)}</p>
      <p className="break-words text-slate-700">{p.pagador}{p.codigo && ` · Código ${p.codigo}`}</p>
      <div className="mt-3 flex gap-2">
        <Link href="/panel/pagos" onClick={() => cerrar(p.id)} className="grow basis-0 rounded-lg bg-boton px-4 py-2 text-center font-semibold text-white hover:bg-boton-fuerte">Ver pagos</Link>
        <BotonConfirmar id={p.id} confirmar={confirmarPago} alEmpezar={() => setConfirmando(true)} alTerminar={() => cerrar(p.id)} className="grow basis-0" />
      </div>
    </div>
  );
}

export function EstadoEnVivo() {
  const enVivo = useContext(EnVivo);
  return (
    <p role="status" className={`mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${enVivo ? "bg-exito-suave text-exito" : "bg-slate-100 text-slate-700"}`}>
      <span aria-hidden className={`size-2 rounded-full ${enVivo ? "bg-exito-vivo" : "bg-slate-400"}`} />
      {enVivo ? "Pagos en vivo" : "Conectando en vivo…"}
    </p>
  );
}
