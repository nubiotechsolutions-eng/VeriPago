import { CuentaConectada } from "@/composicion/acceso-navegador";
import { abrirSuperadmin } from "@/composicion/negocios";
import { crearCodigoNegocio, crearNegocio, desactivarNegocio, desbloquear, eliminarNegocio, reactivarNegocio, renovarClave, verAccesos } from "@/composicion/superadmin";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Marco } from "@/compartido/ui/marco";
import { Superadmin } from "@/modulos/administracion";

export const metadata = { title: `Superadmin · ${NOMBRE_PRODUCTO}` };

export default async function PaginaSuperadmin() {
  const datos = await abrirSuperadmin();
  return (
    <Marco
      secciones={[{ texto: "Negocios", icono: "sucursal", destino: "/superadmin", actual: true }]}
      barra={<><span className="text-slate-600 lg:mr-auto">Superadmin</span><CuentaConectada correo="" /></>}
    >
      <Superadmin {...datos} acciones={{
        crear: crearNegocio, renovarClave, verAccesos, desbloquear, crearCodigo: crearCodigoNegocio,
        desactivar: desactivarNegocio, reactivar: reactivarNegocio, eliminar: eliminarNegocio,
      }} />
    </Marco>
  );
}
