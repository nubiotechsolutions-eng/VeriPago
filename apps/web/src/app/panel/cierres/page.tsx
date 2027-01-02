import { redirect } from "next/navigation";
import { abrirCierres } from "@/composicion/negocios";
import { cerrarTurnoSinConteo } from "@/composicion/panel";
import { CON_TURNOS, NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Cierres } from "@/modulos/turnos";

export const metadata = { title: `Cierres de caja · ${NOMBRE_PRODUCTO}` };

export default async function PaginaCierres({ searchParams }: PageProps<"/panel/cierres">) {
  const datos = await abrirCierres(await searchParams);
  // Después de comprobar la sesión: sin ella se va directo al ingreso.
  if (!CON_TURNOS) redirect("/panel");
  return <Cierres {...datos} cerrar={cerrarTurnoSinConteo} />;
}
