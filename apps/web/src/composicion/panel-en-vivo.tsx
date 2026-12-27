"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { crearClienteNavegador } from "./cliente-navegador";

const EN_VIVO = 30_000;
const SIN_CONEXION_EN_VIVO = 5_000;
const JUNTAR = 200;

/**
 * El aviso no trae datos: solo dice que hay algo nuevo y el servidor vuelve a leer
 * con los permisos del dueño. Si la conexión en vivo falla, consulta cada 5 segundos.
 */
export function PanelEnVivo({ sucursales }: { sucursales: string[] }) {
  const router = useRouter();
  const [conectadas, setConectadas] = useState<ReadonlySet<string>>(new Set());
  const lista = sucursales.join(",");
  const enVivo = sucursales.length > 0 && sucursales.every((id) => conectadas.has(id));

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
    <p role="status" className={`mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${enVivo ? "bg-exito-suave text-exito" : "bg-slate-100 text-slate-700"}`}>
      <span aria-hidden className={`size-2 rounded-full ${enVivo ? "bg-exito-vivo" : "bg-slate-400"}`} />
      {enVivo ? "Pagos en vivo" : "Conectando en vivo…"}
    </p>
  );
}
