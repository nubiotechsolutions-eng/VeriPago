import { redirect } from "next/navigation";
import { abrirCierres } from "@/composicion/negocios";
import { cerrarTurnoSinConteo } from "@/composicion/panel";
import { CON_TURNOS, NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Cierres } from "@/modulos/turnos";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Cierres de caja · ${NOMBRE_PRODUCTO}` };

export default async function PaginaCierres({ searchParams }: PageProps<"/panel/cierres">) {
  if (!CON_TURNOS) redirect("/panel");
  const { acceso, ...datos } = await abrirCierres(await searchParams);
  return <MarcoPanel actual="/panel/cierres" acceso={acceso}><Cierres {...datos} cerrar={cerrarTurnoSinConteo} /></MarcoPanel>;
}
