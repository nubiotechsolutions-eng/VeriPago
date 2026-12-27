import { redirect } from "next/navigation";
import { abrirCierres } from "@/composicion/negocios";
import { cerrarTurnoSinConteo } from "@/composicion/panel";
import { CON_TURNOS, NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Cierres } from "@/modulos/turnos";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Cierres de caja · ${NOMBRE_PRODUCTO}` };

export default async function PaginaCierres({ searchParams }: PageProps<"/panel/cierres">) {
  const { acceso, ...datos } = await abrirCierres(await searchParams);
  // Después de comprobar la sesión: sin ella se va directo al ingreso.
  if (!CON_TURNOS) redirect("/panel");
  return <MarcoPanel actual="/panel/cierres" acceso={acceso}><Cierres {...datos} cerrar={cerrarTurnoSinConteo} /></MarcoPanel>;
}
