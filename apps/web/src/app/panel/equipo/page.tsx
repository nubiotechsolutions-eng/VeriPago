import { abrirEquipo } from "@/composicion/negocios";
import { crearVendedor, quitarVendedor } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Equipo } from "@/modulos/turnos";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Equipo · ${NOMBRE_PRODUCTO}` };

export default async function PaginaEquipo() {
  const { acceso, ...datos } = await abrirEquipo();
  return <MarcoPanel actual="/panel/equipo" acceso={acceso}><Equipo {...datos} acciones={{ crear: crearVendedor, quitar: quitarVendedor }} /></MarcoPanel>;
}
