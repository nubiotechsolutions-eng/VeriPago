import { Icono } from "./iconos";

export function Buscador({ valor, cambiar, className = "" }: { valor: string; cambiar: (valor: string) => void; className?: string }) {
  return (
    <label className={`relative block ${className}`}>
      <span className="sr-only">Buscar pagos</span>
      <Icono nombre="buscar" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
      <input
        type="search" value={valor} onChange={(e) => cambiar(e.target.value)} placeholder="Pagador o código…"
        className="w-full rounded-lg border border-slate-400 bg-superficie py-2 pl-9 pr-3 placeholder:text-slate-500"
      />
    </label>
  );
}
