import { randomUUID } from "node:crypto";
import { calcularCodigo, resumirCodigo } from "./codigo-caja";
import type { RepositorioVinculacion, SesionCaja, SesionesCaja } from "./puertos";

export type VincularCaja = (codigo: string) => Promise<SesionCaja | null>;

/** La sesión se crea solo con un código válido: nadie puede crear usuarios sin él. */
export function crearVincularCaja(repositorio: RepositorioVinculacion, sesiones: SesionesCaja): VincularCaja {
  return async (codigo) => {
    const hash = resumirCodigo(codigo);
    if (!(await repositorio.existeVigente(hash))) return null;

    const { usuarioId, ...sesion } = await sesiones.crear();
    try {
      if (await repositorio.canjear(hash, usuarioId)) return sesion;
    } catch (error) {
      await sesiones.eliminar(usuarioId);
      throw error;
    }
    await sesiones.eliminar(usuarioId);
    return null;
  };
}

export function nuevoCodigo(secreto: string) {
  const id = randomUUID();
  const codigo = calcularCodigo(secreto, id);
  return { id, codigo, hash: resumirCodigo(codigo) };
}

export function crearGenerarCodigoCaja(secreto: string, repositorio: Pick<RepositorioVinculacion, "crearCodigo">) {
  return async (destino: { negocioId: string; sucursalId: string; nombre: string }) => {
    const { id, codigo, hash } = nuevoCodigo(secreto);
    await repositorio.crearCodigo({ ...destino, id, hash });
    return codigo;
  };
}
