import { redirect } from "next/navigation";
import { Ingreso } from "@/composicion/acceso-navegador";
import { leerSesion } from "@/composicion/sesion";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";

export const metadata = { title: `Ingresar · ${NOMBRE_PRODUCTO}` };

export default async function PaginaIngresar() {
  if ((await leerSesion()).usuarioId) redirect("/panel");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <p className="font-semibold text-green-900">{NOMBRE_PRODUCTO}</p>
      <h1 className="text-3xl font-bold">Ingresa a tu negocio</h1>
      <Ingreso />
    </main>
  );
}
