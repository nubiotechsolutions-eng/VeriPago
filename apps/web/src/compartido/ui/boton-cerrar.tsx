export const BotonCerrar = ({ etiqueta, alPulsar }: { etiqueta: string; alPulsar: () => void }) => (
  <button type="button" onClick={alPulsar} aria-label={etiqueta} className="-mr-2 -mt-2 rounded-lg px-3 py-1 text-2xl leading-none text-slate-600 hover:bg-slate-100">×</button>
);
