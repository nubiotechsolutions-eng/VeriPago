import { BotonSalir, DosPasosConectado } from "@/composicion/acceso-navegador";
import { abrirSuperadmin } from "@/composicion/negocios";
import { crearNegocio, renovarClave } from "@/composicion/superadmin";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Superadmin } from "@/modulos/administracion";

export const metadata = { title: `Superadmin · ${NOMBRE_PRODUCTO}` };

export default async function PaginaSuperadmin() {
  const datos = await abrirSuperadmin();
  return (
    <main className="mx-auto max-w-3xl p-5">
      <header className="flex items-center justify-between">
        <span className="font-semibold text-green-900">{NOMBRE_PRODUCTO} · Superadmin</span>
        <BotonSalir />
      </header>
      {datos ? <Superadmin {...datos} acciones={{ crear: crearNegocio, renovarClave }} /> : <DosPasosConectado />}
    </main>
  );
}
