import { redirect } from "next/navigation";
import { BotonSalir, CambiarClaveConectado } from "@/composicion/acceso-navegador";
import { leerSesion } from "@/composicion/sesion";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";

export const metadata = { title: `Cambiar contraseña · ${NOMBRE_PRODUCTO}` };

export default async function PaginaCambiarClave() {
  const { usuarioId, debeCambiarClave, correo } = await leerSesion();
  if (!usuarioId) redirect("/ingresar");
  if (!debeCambiarClave) redirect("/panel");
  return (
    <main className="mx-auto max-w-md p-6 pt-[10vh]">
      <h1 className="text-3xl font-bold">Crea tu contraseña</h1>
      <p className="mt-2">La que recibiste es temporal. Elige una que solo conozcas tú.</p>
      <CambiarClaveConectado correo={correo} />
      <BotonSalir />
    </main>
  );
}
