"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BOTON, BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { Campo } from "../../../compartido/ui/campo";
import { Icono } from "../../../compartido/ui/iconos";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import { guardarFoto } from "../aplicacion/guardar-foto";
import type { FuenteCaja, LectorFoto } from "../aplicacion/puertos";
import { leerMonto } from "../dominio/comprobante";
import { esOtroReceptor } from "../dominio/receptor";
import { ElegirFoto } from "./elegir-foto";
import { Resultado } from "./resultado";
import { activarSonido } from "./sonido";
import { useValidacion } from "./usar-validacion";

const enSoles = (centimos: number) => (centimos / 100).toFixed(2);

export function Validar({ fuente, lector, nombreYape, alConfirmar }: { fuente: FuenteCaja; lector: LectorFoto; nombreYape: string | null; alConfirmar: () => void }) {
  const [monto, setMonto] = useState("");
  const [codigo, setCodigo] = useState("");
  const [receptor, setReceptor] = useState<string | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState("");
  const lectura = useRef(0);
  // Se descarga al abrir la pantalla: así ya está listo cuando se toma la foto.
  useEffect(() => lector.preparar(), [lector]);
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

  const otro = useCallback(() => {
    limpiar();
    foto.current = null;
    setMonto("");
    setCodigo("");
    setReceptor(null);
  }, [limpiar]);

  if (estado) return <Resultado estado={estado} otroReceptor={esOtroReceptor(receptor, nombreYape) ? { leido: receptor!, esperado: nombreYape! } : null} repetir={() => void repetir(estado.pago)} corregir={limpiar} otro={otro} />;
  return (
    <section aria-label="Validar un pago" onPointerDown={activarSonido} onKeyDown={activarSonido} className={`${TARJETA} mt-4 max-w-xl p-5`}>
      <h2 className="text-xl font-bold text-tinta">Validar un pago</h2>
      <p className="text-slate-600">Toma una foto a la pantalla del Yape de tu cliente, de cerca y derecha.</p>
      {leyendo ? (
        <div role="status" className="mt-4 rounded-xl bg-marca-suave p-6 text-center">
          <p className="text-lg font-semibold text-marca">Leyendo la foto…</p>
          <p className="text-slate-700">Busca el monto y el código, y valida solo.</p>
          <div aria-hidden className="mx-auto mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-borde"><div className="h-full w-1/3 rounded-full bg-boton motion-safe:animate-avanzar" /></div>
          <button type="button" onClick={() => { lectura.current++; setLeyendo(false); }} className={`${BOTON_SECUNDARIO} mt-3`}>Mejor escribo los datos</button>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <ElegirFoto clase={`${BOTON} gap-2 py-5 text-xl`} camara alElegir={alElegir}><Icono nombre="camara" className="size-7" />Tomar foto</ElegirFoto>
          <ElegirFoto clase={`${BOTON_SECUNDARIO} py-3`} alElegir={alElegir}>Elegir una captura</ElegirFoto>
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
