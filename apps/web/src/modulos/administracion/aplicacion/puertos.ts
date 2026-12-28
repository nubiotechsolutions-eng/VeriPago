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

/** `correo` es nulo si se probó uno sin cuenta, o si es un código de caja. */
export type BloqueoActivo = { id: string; tipo: "ingreso" | "codigo"; correo: string | null; hasta: string };

/** Lo guardado: el código en sí no está en la base, solo su hash. */
export type AccesosGuardados = {
  id: string;
  nombre: string;
  conCelular: boolean;
  cajas: string[];
  codigos: { id: string; nombre: string; hash: string; vinculado: boolean }[];
};

/** `conexion` y `acceso` son nulos si se crearon de una forma que no se puede volver a mostrar. */
export type AccesosSucursal = Omit<AccesosGuardados, "codigos"> & {
  conexion: { credencial: string; urlAviso: string; urlSenal: string } | null;
  codigos: { id: string; nombre: string; vinculado: boolean; acceso: { codigo: string; enlace: string; qr: string } | null }[];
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
  anularCodigo(actorId: string, id: string): Promise<void>;
  cambiarCodigo(actorId: string, datos: { cajaId: string; id: string; hash: string }): Promise<void>;
  /** Falso si alguien ya lo había atendido. */
  /** Vacío lo quita. */
  guardarNombreYape(actorId: string, datos: { sucursalId: string; nombre: string }): Promise<void>;
  confirmarPago(actorId: string, id: string): Promise<boolean>;
  cerrarTurnoSinConteo(actorId: string, datos: { id: string; motivo: string }): Promise<void>;
  desactivarNegocio(actorId: string, datos: { negocioId: string; motivo: string }): Promise<void>;
  reactivarNegocio(actorId: string, datos: { negocioId: string; motivo: string }): Promise<void>;
  /** Borra todo, también las cuentas que solo servían para ese negocio. Devuelve cuántas fueron. */
  eliminarNegocio(actorId: string, datos: { negocioId: string; nombre: string; motivo: string }): Promise<number>;
  leerAccesos(actorId: string, negocioId: string): Promise<AccesosGuardados[]>;
  listarBloqueos(actorId: string): Promise<BloqueoActivo[]>;
  desbloquear(actorId: string, id: string): Promise<void>;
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
