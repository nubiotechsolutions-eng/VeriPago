import { NOMBRE_PRODUCTO } from "../config/producto";

/* eslint-disable @next/next/no-img-element -- imágenes propias, pequeñas y de tamaño fijo */

export function Marca() {
  return (
    <span className="flex items-center gap-2.5 text-xl font-bold text-tinta">
      <img src="/icono-marca.webp" alt="" width={36} height={36} className="size-9 rounded-lg" />
      {NOMBRE_PRODUCTO}
    </span>
  );
}

/** El logo completo, para las pantallas de entrada. */
export function Logo() {
  return <img src="/icono-logo.webp" alt="" width={112} height={112} className="size-28 rounded-3xl shadow-lg shadow-marca/20" />;
}

/** Tarjeta y ondas del logo. La última onda es verde, salvo sobre fondo azul. */
export function Ondas({ enBlanco = false, className }: { enBlanco?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 104 76" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <g strokeWidth="3.500" transform="rotate(-12 28 42)">
        <rect x="5" y="26" width="46" height="32" rx="5" />
        <path strokeWidth="2.500" d="M27 38q3 4 0 8M31.500 36q4.500 6 0 12M36 34q6 8 0 16" />
      </g>
      <g strokeWidth="5.500">
        <path d="M61 29q8 10 0 21M69 21q14 18 0 37M77 13q20 26 0 53" />
        <path d="M86 5q26 34 0 69" className={enBlanco ? undefined : "stroke-exito-logo"} />
      </g>
    </svg>
  );
}

/** Logo sin fondo, para superficies blancas. */
export function LogoAbierto() {
  return (
    <span role="img" aria-label={NOMBRE_PRODUCTO} className="inline-flex flex-col items-center text-marca">
      <Ondas className="h-20" />
      <span aria-hidden className="flex items-end text-4xl font-bold leading-none tracking-tight">
        <svg viewBox="0 0 40 44" fill="currentColor" className="-mr-0.5 h-11"><path d="M1 19l7-3 7 15C20 19 28 8 38 1l2 3C31 14 24 27 18 42c-1 2-6 2-7 0z" /></svg>
        eri<span className="text-exito-logo">Pago</span>
      </span>
    </span>
  );
}
