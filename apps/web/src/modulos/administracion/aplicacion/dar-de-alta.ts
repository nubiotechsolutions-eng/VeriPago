import { generarCodigo } from "../../../compartido/vinculacion/codigo";
import { SinPermiso, type Cuentas, type RepositorioAdministracion } from "./puertos";

/** Fácil de dictar: 15 símbolos sin letras confusas, con al menos un número y una letra. */
export function crearClaveTemporal(): string {
  for (;;) {
    const clave = (generarCodigo() + generarCodigo()).slice(0, 15);
    if (/\d/.test(clave) && /[A-Z]/.test(clave)) return clave.match(/.{5}/g)!.join("-");
  }
}

export type DatosAlta = { correo: string; nombre: string; rubro: string | null; sucursal: string };

/** `claveTemporal` es nula si el dueño ya tenía cuenta: conserva la suya. */
export function crearDarDeAlta(repositorio: RepositorioAdministracion, cuentas: Cuentas) {
  return async (actorId: string, { correo, ...negocio }: DatosAlta): Promise<{ claveTemporal: string | null }> => {
    // Antes de crear una cuenta; la base lo comprueba otra vez.
    if (!(await repositorio.esSuperadmin(actorId))) throw new SinPermiso();

    const existente = await cuentas.buscarPorCorreo(correo);
    if (existente) {
      await repositorio.crearNegocio(actorId, { ...negocio, duenoId: existente });
      return { claveTemporal: null };
    }
    const claveTemporal = crearClaveTemporal();
    const duenoId = await cuentas.crear(correo, claveTemporal);
    try {
      await repositorio.crearNegocio(actorId, { ...negocio, duenoId });
    } catch (error) {
      await cuentas.eliminar(duenoId);
      throw error;
    }
    return { claveTemporal };
  };
}

export function crearRenovarClave(repositorio: RepositorioAdministracion, cuentas: Cuentas) {
  return async (actorId: string, datos: { negocioId: string; duenoId: string }) => {
    await repositorio.autorizarNuevaClave(actorId, datos);
    const claveTemporal = crearClaveTemporal();
    await cuentas.cambiarClave(datos.duenoId, claveTemporal, true);
    return { claveTemporal };
  };
}
