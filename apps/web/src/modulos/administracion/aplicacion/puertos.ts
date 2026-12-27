export type NegocioAdmin = {
  id: string;
  nombre: string;
  rubro: string | null;
  estado: string;
  creadoEn: string;
  duenos: { id: string; correo: string }[];
  sucursales: number;
  cajas: number;
  lectores: number;
  ultimaSenalEn: string | null;
};

/** `actorId` es quien realiza la acción. La base comprueba su permiso. */
export interface RepositorioAdministracion {
  esSuperadmin(usuarioId: string): Promise<boolean>;
  listarNegocios(actorId: string): Promise<NegocioAdmin[]>;
  crearNegocio(actorId: string, datos: { duenoId: string; nombre: string; rubro: string | null; sucursal: string }): Promise<string>;
  crearSucursal(actorId: string, datos: { negocioId: string; nombre: string; direccion: string | null }): Promise<void>;
  vincularLector(actorId: string, datos: { sucursalId: string; nombre: string; hash: string }): Promise<void>;
  revocarLector(actorId: string, id: string): Promise<void>;
  revocarCaja(actorId: string, id: string): Promise<void>;
  crearVendedor(actorId: string, datos: { sucursalId: string; nombre: string }): Promise<void>;
  quitarVendedor(actorId: string, id: string): Promise<void>;
  cerrarTurnoSinConteo(actorId: string, datos: { id: string; motivo: string }): Promise<void>;
  autorizarNuevaClave(actorId: string, datos: { negocioId: string; duenoId: string }): Promise<void>;
}

export interface Cuentas {
  buscarPorCorreo(correo: string): Promise<string | null>;
  /** La cuenta queda obligada a cambiar la contraseña al ingresar. */
  crear(correo: string, claveTemporal: string): Promise<string>;
  eliminar(usuarioId: string): Promise<void>;
  cambiarClave(usuarioId: string, clave: string, temporal: boolean): Promise<void>;
}

export { NombreRepetido } from "../../../compartido/errores/nombre-repetido";

/** La base rechazó la acción por falta de permiso. */
export class SinPermiso extends Error {}
