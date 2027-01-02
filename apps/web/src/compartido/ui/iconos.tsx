const TRAZOS = {
  inicio: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  pagos: "M3 5h18v14H3zM3 10h18M7 15h4",
  cierres: "M6 4h12v17H6zM9 2.5h6V6H9zM9 13l2 2 4-4",
  sucursal: "M4 10v11h16V10M3 10l2-6h14l2 6zM9 21v-6h6v6",
  equipo: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5a6 6 0 0 1 3.5 5.5",
  plan: "M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.200 9.400l6.100-.8z",
  ajustes: "M3 7h9M18 7h3M3 17h3M12 17h9M15 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M9 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  luna: "M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z",
  sol: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M5 19l1.700-1.700M17.300 6.700L19 5",
  buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5",
  salir: "M14 4H5v16h9M10 12h11M17 8l4 4-4 4",
  descargar: "M12 3v12M7 10l5 5 5-5M4 20h16",
  campana: "M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21.5h4",
  listo: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8 12l3 3 5-6",
  espera: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2",
  persona: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0",
  camara: "M3 8h4l2-3h6l2 3h4v12H3zM12 17a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7",
  abrir: "M9 5l7 7-7 7",
  filtros: "M3 6h18M6 12h12M10 18h4",
  candado: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  ojo: "M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7-10-7-10-7M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  ojoCerrado: "M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7-10-7-10-7M4 3l16 18",
  escudo: "M12 3l8 3v6c0 4.500-3.300 7.800-8 9-4.700-1.200-8-4.500-8-9V6zM8.500 12l2.500 2.500 4.500-5",
} as const;

export type NombreIcono = keyof typeof TRAZOS;

export function Icono({ nombre, className = "size-5" }: { nombre: NombreIcono; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
