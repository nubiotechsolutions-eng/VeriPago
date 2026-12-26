import { createHash } from "node:crypto";
import { resumirCredencial } from "./credencial";
import type { LimitadorSolicitudes, RepositorioDispositivos } from "./puertos";

export type Acceso =
  | { tipo: "permitido"; dispositivoId: string }
  | { tipo: "credencial_invalida" }
  | { tipo: "limite" };

export type ControlarAcceso = (credencial: string | null, ip: string) => Promise<Acceso>;

const VENTANA_SEGUNDOS = 60;
const POR_DISPOSITIVO = 60;
// Alto a propósito: muchos celulares del mismo operador comparten una IP.
const POR_IP = 600;
/** 32 bytes en base64url. */
const FORMATO_CREDENCIAL = /^[\w-]{43}$/;

const resumir = (valor: string) => createHash("sha256").update(valor).digest("hex");

export function crearControlarAcceso(
  dispositivos: Pick<RepositorioDispositivos, "buscarVigente">,
  limitador: LimitadorSolicitudes,
): ControlarAcceso {
  return async (credencial, ip) => {
    if (!(await limitador.permitir(`ip:${resumir(ip)}`, POR_IP, VENTANA_SEGUNDOS))) {
      return { tipo: "limite" };
    }
    if (!credencial || !FORMATO_CREDENCIAL.test(credencial)) return { tipo: "credencial_invalida" };

    const dispositivoId = await dispositivos.buscarVigente(resumirCredencial(credencial));
    if (!dispositivoId) return { tipo: "credencial_invalida" };

    return (await limitador.permitir(`dispositivo:${dispositivoId}`, POR_DISPOSITIVO, VENTANA_SEGUNDOS))
      ? { tipo: "permitido", dispositivoId }
      : { tipo: "limite" };
  };
}
