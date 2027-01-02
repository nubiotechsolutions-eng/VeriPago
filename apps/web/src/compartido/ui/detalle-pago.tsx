"use client";

import { useState } from "react";
import { formatearSoles } from "../dinero/dinero";
import { mostrarDia, mostrarHora } from "../fechas/fechas";
import { BOTON_SECUNDARIO } from "./botones";
import { BotonConfirmar, type ConfirmarPago } from "./confirmar-pago";
import { Modal } from "./modal";
import type { FilaPago } from "./tabla-pagos";

/** El único lugar del panel donde se actúa sobre un pago de la lista. */
export function DetallePago({ pago: p, confirmar, cerrar }: { pago: FilaPago; confirmar: ConfirmarPago; cerrar: () => void }) {
  return (
    <Modal titulo={`Pago de ${p.pagador}`} cerrar={cerrar}>
      <p className="text-4xl font-bold tabular-nums text-tinta">{formatearSoles(p.montoCentimos)}</p>
      <p className="mt-1 text-slate-600">{p.codigo && `Código ${p.codigo} · `}{mostrarDia(p.recibidoEn)}, {mostrarHora(p.recibidoEn)}</p>
      <p className="mt-1 text-slate-600">{p.atendido ? `Atendido${p.atendidoPor ? ` por ${p.atendidoPor}` : ""}` : "Nadie lo atendió todavía."}</p>
      {p.conFoto && <Foto pagoId={p.id} />}
      {!p.atendido && <BotonConfirmar id={p.id} confirmar={confirmar} alTerminar={cerrar} className="mt-4 block" />}
    </Modal>
  );
}

function Foto({ pagoId }: { pagoId: string }) {
  const [falla, setFalla] = useState(false);
  const ruta = `/panel/pagos/${pagoId}/foto`;
  if (falla) return <p role="alert" className="mt-4 text-red-800">No se pudo abrir la foto. Cierra e intenta otra vez.</p>;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- Es privada: no debe pasar por el optimizador de imágenes. */}
      <img src={ruta} alt="Foto que tomó el vendedor" onError={() => setFalla(true)} className="mx-auto mt-4 max-h-[55dvh] rounded-lg" />
      <a href={`${ruta}?descargar=1`} download className={`${BOTON_SECUNDARIO} mt-4 w-full`}>Descargar foto</a>
    </>
  );
}
