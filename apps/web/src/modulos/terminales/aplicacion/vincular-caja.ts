import { createHash } from "node:crypto";
import { generarCodigo } from "../../../compartido/vinculacion/codigo";
import type { RepositorioVinculacion, SesionCaja, SesionesCaja } from "./puertos";

const resumir = (codigo: string) => createHash("sha256").update(codigo).digest("hex");

export type VincularCaja = (codigo: string) => Promise<SesionCaja | null>;

/** La sesión se crea solo con un código válido: nadie puede crear usuarios sin él. */
export function crearVincularCaja(repositorio: RepositorioVinculacion, sesiones: SesionesCaja): VincularCaja {
  return async (codigo) => {
    const hash = resumir(codigo);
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

export function crearGenerarCodigoCaja(repositorio: Pick<RepositorioVinculacion, "crearCodigo">) {
  return async (destino: { negocioId: string; sucursalId: string; nombre: string }) => {
    const codigo = generarCodigo();
    const venceEn = await repositorio.crearCodigo({ ...destino, hash: resumir(codigo) });
    return { codigo, venceEn };
  };
}
