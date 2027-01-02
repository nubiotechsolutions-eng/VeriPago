import { redirect } from "next/navigation";
import { abrirEquipo } from "@/composicion/negocios";
import { crearVendedor, quitarVendedor } from "@/composicion/panel";
import { CON_TURNOS, NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Equipo } from "@/modulos/turnos";

export const metadata = { title: `Equipo · ${NOMBRE_PRODUCTO}` };

export default async function PaginaEquipo() {
  const datos = await abrirEquipo();
  // Después de comprobar la sesión: sin ella se va directo al ingreso.
  if (!CON_TURNOS) redirect("/panel");
  return <Equipo {...datos} acciones={{ crear: crearVendedor, quitar: quitarVendedor }} />;
}
