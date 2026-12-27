import Link from "next/link";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Entrada } from "@/compartido/ui/entrada";

export const metadata = { title: `Página no encontrada · ${NOMBRE_PRODUCTO}` };

export default function NoEncontrada() {
  return (
    <Entrada titulo="No encontramos esta página" texto="El enlace puede estar mal escrito o la página ya no existe.">
      <p className="mt-2 text-sm text-slate-600">Error 404</p>
      <Link href="/" className="mt-6 block rounded-lg bg-marca p-4 text-center text-lg font-semibold text-white hover:bg-marca-fuerte">Ir al ingreso</Link>
    </Entrada>
  );
}
