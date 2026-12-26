import Link from "next/link";
import { ActualizarPanel, BotonSalir } from "@/composicion/acceso-navegador";
import { abrirPanel } from "@/composicion/negocios";
import { crearCodigoCaja, crearSucursal, revocarCaja, revocarLector, verConexion, vincularLector } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Panel } from "@/modulos/negocios";

export const metadata = { title: `Panel · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPanel() {
  const { negocios, superadmin } = await abrirPanel();
  return (
    <main className="mx-auto max-w-2xl p-5">
      <header className="flex items-center justify-between">
        <span className="font-semibold text-green-900">{NOMBRE_PRODUCTO}</span>
        <span>
          {superadmin && <Link href="/superadmin" className="p-2 font-semibold underline">Superadmin</Link>}
          <BotonSalir />
        </span>
      </header>
      <Panel negocios={negocios} acciones={{ crearCodigoCaja, crearSucursal, vincularLector, verConexion, revocarLector, revocarCaja }} />
      <ActualizarPanel />
    </main>
  );
}
