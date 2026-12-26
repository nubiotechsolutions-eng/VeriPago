import { redirect } from "next/navigation";
import { ActualizarPanel, BotonSalir } from "@/composicion/acceso-navegador";
import { crearCodigoCaja } from "@/composicion/panel";
import { leerNegocios } from "@/composicion/negocios";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Panel } from "@/modulos/negocios";

export const metadata = { title: `Panel · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPanel() {
  const negocios = await leerNegocios();
  if (!negocios) redirect("/ingresar");
  return (
    <main className="mx-auto max-w-2xl p-5">
      <header className="flex items-center justify-between">
        <span className="font-semibold text-green-900">{NOMBRE_PRODUCTO}</span>
        <BotonSalir />
      </header>
      <Panel negocios={negocios} crearCodigo={crearCodigoCaja} />
      <ActualizarPanel />
    </main>
  );
}
