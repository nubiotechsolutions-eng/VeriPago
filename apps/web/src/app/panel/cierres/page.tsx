import { abrirCierres } from "@/composicion/negocios";
import { cerrarTurnoSinConteo } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Cierres } from "@/modulos/turnos";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Cierres de caja · ${NOMBRE_PRODUCTO}` };

export default async function PaginaCierres({ searchParams }: PageProps<"/panel/cierres">) {
  const { correo, superadmin, ...datos } = await abrirCierres(await searchParams);
  return <MarcoPanel actual="/panel/cierres" correo={correo} superadmin={superadmin}><Cierres {...datos} cerrar={cerrarTurnoSinConteo} /></MarcoPanel>;
}
