"use client";

import { BOTON, BOTON_NEUTRO, BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { Icono, type NombreIcono } from "../../../compartido/ui/iconos";
import { esDefinitivo, mensajeValidacion, type MensajeValidacion, type OtroReceptor } from "../dominio/mensaje-validacion";
import { useCuentaAtras } from "./usar-cuenta-atras";
import type { EstadoValidacion } from "./usar-validacion";

const ASPECTO: Record<MensajeValidacion["nivel"], { tono: string; icono: NombreIcono }> = {
  bien: { tono: "border-exito-vivo bg-exito-suave text-exito", icono: "listo" },
  duda: { tono: "border-amber-600 bg-amber-50 text-amber-900", icono: "espera" },
  mal: { tono: "border-red-300 bg-red-100 text-red-900", icono: "candado" },
};
const SEGUNDOS = 15;

type Props = { estado: EstadoValidacion; otroReceptor: OtroReceptor; repetir: () => void; corregir: () => void; otro: () => void };

export function Resultado({ estado: { pago, buscando, resultado }, otroReceptor, repetir, corregir, otro }: Props) {
  const m = mensajeValidacion(resultado, otroReceptor);
  const { tono, icono } = ASPECTO[m.nivel];
  const cerrado = esDefinitivo(resultado);
  // Solo si salió bien: un problema se queda en pantalla hasta que alguien lo lea.
  const vuelveSolo = m.nivel === "bien";
  const faltan = useCuentaAtras(SEGUNDOS, vuelveSolo, otro);
  return (
    <section aria-label="Resultado" className={`mt-4 max-w-xl rounded-xl border-2 p-5 text-center motion-safe:animate-aparecer ${tono}`}>
      <div role="status">
        <Icono nombre={icono} className={`mx-auto size-16 ${buscando ? "animate-pulse" : ""}`} />
        <h2 className="mt-2 text-3xl font-bold">{m.titulo}</h2>
        <p className="mt-2 text-4xl font-bold tabular-nums">{formatearSoles(pago.montoCentimos)}</p>
        <p className="text-lg">Código {pago.codigo}</p>
        <p className="mt-2 text-lg">{m.texto}</p>
      </div>
      <div className="mt-5 grid gap-3">
        {!buscando && !cerrado && <button type="button" onClick={repetir} className={`${BOTON} text-lg`}>Buscar otra vez</button>}
        {!cerrado && <button type="button" onClick={corregir} className={BOTON_SECUNDARIO}>Corregir los datos</button>}
        <button type="button" onClick={otro} className={cerrado ? `${BOTON} text-lg` : BOTON_NEUTRO}>Validar otro pago</button>
      </div>
      {vuelveSolo && <p className="mt-3 text-sm">Queda en tu lista de hoy. Vuelve solo en {faltan} s.</p>}
    </section>
  );
}
