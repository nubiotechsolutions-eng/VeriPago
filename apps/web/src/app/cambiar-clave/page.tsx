import { redirect } from "next/navigation";
import { BotonSalir, CambiarClaveConectado } from "@/composicion/acceso-navegador";
import { leerSesion } from "@/composicion/sesion";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Entrada } from "@/compartido/ui/entrada";

export const metadata = { title: `Cambiar contraseña · ${NOMBRE_PRODUCTO}` };

export default async function PaginaCambiarClave() {
  const { usuarioId, debeCambiarClave, correo } = await leerSesion();
  if (!usuarioId) redirect("/ingresar");
  if (!debeCambiarClave) redirect("/panel");
  return (
    <Entrada titulo="Crea tu contraseña" texto="La que recibiste es temporal. Elige una que solo conozcas tú.">
      <CambiarClaveConectado correo={correo} />
      <div className="mt-3"><BotonSalir /></div>
    </Entrada>
  );
}
