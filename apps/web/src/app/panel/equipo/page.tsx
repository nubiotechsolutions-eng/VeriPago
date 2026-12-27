import { redirect } from "next/navigation";
import { abrirEquipo } from "@/composicion/negocios";
import { crearVendedor, quitarVendedor } from "@/composicion/panel";
import { CON_TURNOS, NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Equipo } from "@/modulos/turnos";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Equipo · ${NOMBRE_PRODUCTO}` };

export default async function PaginaEquipo() {
  const { acceso, ...datos } = await abrirEquipo();
  // Después de comprobar la sesión: sin ella se va directo al ingreso.
  if (!CON_TURNOS) redirect("/panel");
  return <MarcoPanel actual="/panel/equipo" acceso={acceso}><Equipo {...datos} acciones={{ crear: crearVendedor, quitar: quitarVendedor }} /></MarcoPanel>;
}
