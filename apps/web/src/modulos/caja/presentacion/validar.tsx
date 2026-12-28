"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { BOTON, Campo } from "../../../compartido/ui/campo";
import { Icono, type NombreIcono } from "../../../compartido/ui/iconos";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import type { FuenteCaja, LectorFoto } from "../aplicacion/puertos";
import { leerMonto } from "../dominio/comprobante";
import { esOtroReceptor } from "../dominio/receptor";
import type { Validacion } from "../dominio/validacion";
import { activarSonido } from "./sonido";
import { useValidacion, type EstadoValidacion } from "./usar-validacion";

const SECUNDARIO = "rounded-lg border-2 border-marca px-4 py-3 font-semibold text-marca hover:bg-marca-suave";
const enSoles = (centimos: number) => (centimos / 100).toFixed(2);

export function Validar({ fuente, lector, nombreYape, alConfirmar }: { fuente: FuenteCaja; lector: LectorFoto; nombreYape: string | null; alConfirmar: () => void }) {
  const [monto, setMonto] = useState("");
  const [codigo, setCodigo] = useState("");
  const [receptor, setReceptor] = useState<string | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState("");
  const lectura = useRef(0);
  const foto = useRef<Blob | null>(null);
  const guardar = useCallback((intento: string) => {
    alConfirmar();
    const confirmada = foto.current;
    foto.current = null;
    if (confirmada) void guardarFoto(fuente, lector, intento, confirmada);
  }, [fuente, lector, alConfirmar]);
  const { estado, validar, repetir, limpiar } = useValidacion(fuente, guardar);

  const enviar = (m: string, c: string) => {
    const montoCentimos = leerMonto(m.trim());
    if (montoCentimos === null) return setAviso("Escribe el monto. Ejemplo: 25 o 25.50.");
    if (!/^\d{3}$/.test(c)) return setAviso("El código de seguridad tiene 3 números.");
    setAviso("");
    validar({ montoCentimos, codigo: c });
  };

  const alElegir = async (elegida: File | undefined) => {
    if (!elegida) return;
    foto.current = elegida;
    const mia = ++lectura.current;
    setMonto("");
    setCodigo("");
    setReceptor(null);
    setAviso("");
    setLeyendo(true);
    try {
      const leido = await lector.leer(elegida);
      if (lectura.current !== mia) return;
      const m = leido.montoCentimos === null ? "" : enSoles(leido.montoCentimos);
      const c = leido.codigo ?? "";
      setMonto(m);
      setCodigo(c);
      setReceptor(leido.receptor);
      if (m && c) enviar(m, c);
      else setAviso(m ? "No se leyó el código. Escríbelo." : c ? "No se leyó el monto. Escríbelo." : "No se pudo leer la foto. Tómala más cerca y derecha, o escribe los datos.");
    } catch {
      if (lectura.current === mia) setAviso("No se pudo leer la foto. Escribe el monto y el código.");
    }
    if (lectura.current === mia) setLeyendo(false);
  };

  const otro = () => {
    limpiar();
    foto.current = null;
    setMonto("");
    setCodigo("");
    setReceptor(null);
  };

  if (estado) return <Resultado estado={estado} otroReceptor={esOtroReceptor(receptor, nombreYape) ? { leido: receptor!, esperado: nombreYape! } : null} repetir={() => void repetir(estado.pago)} corregir={limpiar} otro={otro} />;
  return (
    <section aria-label="Validar un pago" onPointerDown={activarSonido} onKeyDown={activarSonido} className={`${TARJETA} mt-4 max-w-xl p-5`}>
      <h2 className="text-xl font-bold text-tinta">Validar un pago</h2>
      <p className="text-slate-600">Toma una foto a la pantalla del Yape de tu cliente, de cerca y derecha.</p>
      {leyendo ? (
        <div role="status" className="mt-4 rounded-xl bg-marca-suave p-6 text-center">
          <p className="text-lg font-semibold text-marca">Leyendo la foto…</p>
          <p className="text-slate-700">La primera vez puede tardar un poco más.</p>
          <button type="button" onClick={() => { lectura.current++; setLeyendo(false); }} className="mt-2 p-2 font-semibold text-marca underline">Mejor escribo los datos</button>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2" onPointerDown={() => lector.preparar()}>
          <Foto clase={`${BOTON} text-lg`} camara alElegir={alElegir}>Tomar foto</Foto>
          <Foto clase={SECUNDARIO} alElegir={alElegir}>Elegir una captura</Foto>
        </div>
      )}
      <form
        noValidate className="mt-5 border-t border-borde pt-4"
        onSubmit={(x) => {
          x.preventDefault();
          lectura.current++;
          setLeyendo(false);
          enviar(monto, codigo);
        }}
      >
        <p className="font-semibold">O escribe los datos</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Campo etiqueta="Monto (S/)" value={monto} onChange={(x) => setMonto(x.target.value)} inputMode="decimal" autoComplete="off" placeholder="25.00" maxLength={12} />
          <Campo etiqueta="Código" value={codigo} onChange={(x) => setCodigo(x.target.value.replace(/\D/g, ""))} inputMode="numeric" autoComplete="off" placeholder="3 números" maxLength={3} />
        </div>
        <p role="alert" className="min-h-6 pt-2 font-semibold text-red-800">{aviso}</p>
        <button className={`${BOTON} mt-1 w-full text-lg`}>Validar pago</button>
      </form>
      <p className="mt-3 text-sm text-slate-600">La foto se lee en este equipo. Si el pago se confirma, se guarda 90 días para el administrador.</p>
    </section>
  );
}

/** El pago ya está confirmado: si la foto no se puede guardar, no se molesta al vendedor. */
async function guardarFoto(fuente: FuenteCaja, lector: LectorFoto, intento: string, foto: Blob) {
  try {
    const liviana = await lector.achicar(foto);
    for (let i = 0; i < 3; i++) {
      try {
        return await fuente.guardarFoto(intento, liviana);
      } catch {
        await new Promise((listo) => setTimeout(listo, 3_000 * (i + 1)));
      }
    }
  } catch {
    // Imagen dañada: no hay nada que guardar.
  }
}

function Foto({ clase, camara = false, alElegir, children }: { clase: string; camara?: boolean; alElegir: (foto: File | undefined) => void; children: ReactNode }) {
  return (
    <label className={`${clase} flex cursor-pointer items-center justify-center text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-marca`}>
      {children}
      <input
        type="file" accept="image/jpeg,image/png,image/webp" {...(camara && { capture: "environment" as const })} className="sr-only"
        onChange={(x) => {
          alElegir(x.target.files?.[0]);
          // Permite elegir otra vez la misma imagen.
          x.target.value = "";
        }}
      />
    </label>
  );
}

type Mensaje = { tono: string; icono: NombreIcono; titulo: string; texto: string };
const BIEN = "border-exito-vivo bg-exito-suave text-exito";
const DUDA = "border-amber-600 bg-amber-50 text-amber-900";
const MAL = "border-red-300 bg-red-100 text-red-900";

type OtroReceptor = { leido: string; esperado: string } | null;

function mensaje(r: Validacion | "sin_conexion" | null, buscando: boolean, otro: OtroReceptor): Mensaje {
  if (r === null) return { tono: DUDA, icono: "espera", titulo: "Buscando el pago…", texto: "Espera un momento." };
  if (r === "sin_conexion") return { tono: DUDA, icono: "espera", titulo: "Sin conexión", texto: "No se pudo consultar. Revisa el internet o verifica con el administrador." };
  switch (r.estado) {
    case "confirmado": return { tono: BIEN, icono: "listo", titulo: "Pago confirmado", texto: `Llegó a las ${mostrarHora(r.recibidoEn)}, de ${r.pagador}` };
    case "usado": return { tono: MAL, icono: "candado", titulo: "Este pago ya se usó", texto: `No lo aceptes para otra venta. Ya lo confirmó ${r.atendidoPor === "Administrador" ? "el administrador, desde su panel," : r.atendidoPor} a las ${mostrarHora(r.atendidoEn)}` };
    case "antiguo": return { tono: DUDA, icono: "espera", titulo: "Es un pago de hace varias horas", texto: `Llegó a las ${mostrarHora(r.recibidoEn)} y nadie lo confirmó. Verifica con el administrador.` };
    case "bloqueado": return { tono: MAL, icono: "candado", titulo: "Demasiados intentos", texto: `Vuelve a probar en ${r.minutos} min o verifica con el administrador.` };
    case "sin_senal": return { tono: DUDA, icono: "espera", titulo: "No se puede verificar", texto: "El celular del dueño está sin señal. Consulta con el administrador." };
    case "ilegible": return { tono: DUDA, icono: "espera", titulo: "Llegó un aviso que no se pudo leer", texto: "Puede ser este pago. Verifica con el administrador." };
    case "no_llega":
      if (otro) return { tono: MAL, icono: "candado", titulo: "Parece que fue a otra persona", texto: `La foto dice ${otro.leido} y debería decir ${otro.esperado}. Revísalo con el cliente. No entregues el producto aún.` };
      return buscando
      ? { tono: DUDA, icono: "espera", titulo: "Todavía no llega", texto: "Seguimos buscando. No entregues el producto aún." }
      : { tono: MAL, icono: "candado", titulo: "El pago no ha llegado", texto: "Revisa que el monto y el código estén bien. Si lo están, no entregues el producto." };
  }
}

function Resultado({ estado: { pago, buscando, resultado }, otroReceptor, repetir, corregir, otro }: { estado: EstadoValidacion; otroReceptor: OtroReceptor; repetir: () => void; corregir: () => void; otro: () => void }) {
  const m = mensaje(resultado, buscando, otroReceptor);
  const cerrado = resultado !== null && resultado !== "sin_conexion" && (resultado.estado === "confirmado" || resultado.estado === "usado");
  return (
    <section aria-label="Resultado" className={`mt-4 max-w-xl rounded-xl border-2 p-5 text-center ${m.tono}`}>
      <div role="status">
        <Icono nombre={m.icono} className={`mx-auto size-16 ${buscando ? "animate-pulse" : ""}`} />
        <h2 className="mt-2 text-3xl font-bold">{m.titulo}</h2>
        <p className="mt-2 text-4xl font-bold tabular-nums">{formatearSoles(pago.montoCentimos)}</p>
        <p className="text-lg">Código {pago.codigo}</p>
        <p className="mt-2 text-lg">{m.texto}</p>
      </div>
      <div className="mt-5 grid gap-3">
        {!buscando && !cerrado && <button type="button" onClick={repetir} className={`${BOTON} text-lg`}>Buscar otra vez</button>}
        {!cerrado && <button type="button" onClick={corregir} className={`${SECUNDARIO} bg-superficie`}>Corregir los datos</button>}
        <button type="button" onClick={otro} className={cerrado ? `${BOTON} text-lg` : "p-2 font-semibold underline"}>Validar otro pago</button>
      </div>
    </section>
  );
}
