import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import { inicioDeHoy } from "../../../compartido/fechas/fechas";
import type { CajaPanel, NegocioPanel, SucursalPanel } from "../dominio/panel";

type Cliente = SupabaseClient<Database>;

/** Los códigos se agregan aparte: solo el servidor puede calcularlos. */
type NegocioLeido = Omit<NegocioPanel, "sucursales"> & { sucursales: (Omit<SucursalPanel, "codigos" | "cajas"> & { cajas: { id: string; nombre: string }[] })[] };

/** Usa la sesión de la persona: RLS decide qué negocios aparecen. */
export async function leerPanel(cliente: Cliente, usuarioId: string): Promise<NegocioLeido[]> {
  const propios = await cliente.from("miembros").select("negocio_id").eq("usuario_id", usuarioId).eq("rol", "dueno").eq("activo", true);
  if (propios.error) throw new Error(`No se pudo leer el panel (${propios.error.code})`);
  const ids = propios.data.map((m) => m.negocio_id);
  if (ids.length === 0) return [];

  const [negocios, sucursales, lectores, cajas, pagos] = await Promise.all([
    cliente.from("negocios").select("id, nombre").in("id", ids).order("nombre"),
    cliente.from("sucursales").select("id, negocio_id, nombre, nombre_yape").in("negocio_id", ids).order("nombre"),
    cliente.from("dispositivos").select("id, sucursal_id, ultima_senal_en").in("negocio_id", ids).is("revocado_en", null),
    // Incluye las quitadas: sus nombres siguen en los pagos que atendieron.
    cliente.from("terminales").select("id, sucursal_id, nombre, revocado_en").in("negocio_id", ids).order("nombre"),
    cliente.from("pagos").select("id, sucursal_id, pagador, monto_centimos, codigo, recibido_en, estado, atendido_por, foto_en").in("negocio_id", ids)
      .gte("recibido_en", inicioDeHoy(new Date()).toISOString()).order("recibido_en", { ascending: false }).limit(1000),
  ]);
  for (const { error } of [negocios, sucursales, lectores, cajas, pagos]) {
    if (error) throw new Error(`No se pudo leer el panel (${error.code})`);
  }

  return negocios.data!.map((n) => ({
    ...n,
    sucursales: sucursales.data!.filter((s) => s.negocio_id === n.id).map((s) => {
      const lector = lectores.data!.find((l) => l.sucursal_id === s.id);
      return {
        id: s.id,
        negocioId: n.id,
        nombre: s.nombre,
        nombreYape: s.nombre_yape,
        lector: lector ? { id: lector.id, ultimaSenalEn: lector.ultima_senal_en } : null,
        cajas: cajas.data!.filter((c) => c.sucursal_id === s.id && c.revocado_en === null).map((c) => ({ id: c.id, nombre: c.nombre })),
        pagos: pagos.data!.filter((p) => p.sucursal_id === s.id).map((p) => ({
          id: p.id, pagador: p.pagador, montoCentimos: p.monto_centimos, codigo: p.codigo,
          recibidoEn: p.recibido_en, atendido: p.estado === "atendido", conFoto: p.foto_en !== null,
          // Atendido sin caja: lo confirmó el administrador.
          atendidoPor: cajas.data!.find((c) => c.id === p.atendido_por)?.nombre ?? (p.estado === "atendido" ? "Administrador" : null),
        })),
      };
    }),
  }));
}

/** Nombres de los negocios propios que están desactivados. Solo explica: si falla, el panel abre igual. */
export async function leerDesactivados(cliente: Cliente): Promise<string[]> {
  const { data } = await cliente.rpc("negocios_desactivados");
  return data ?? [];
}

/** Devuelve el negocio de la sucursal solo si la persona es su dueña. */
export async function negocioDeSucursalPropia(cliente: Cliente, usuarioId: string, sucursalId: string): Promise<string | null> {
  const sucursal = await cliente.from("sucursales").select("negocio_id").eq("id", sucursalId).maybeSingle();
  if (sucursal.error || !sucursal.data) return null;
  const dueno = await cliente.from("miembros").select("id").eq("negocio_id", sucursal.data.negocio_id)
    .eq("usuario_id", usuarioId).eq("rol", "dueno").eq("activo", true).maybeSingle();
  return dueno.error || !dueno.data ? null : sucursal.data.negocio_id;
}

/** Para los filtros. Con varios negocios, el nombre incluye el del negocio. */
export async function leerSucursalesPropias(cliente: Cliente, usuarioId: string): Promise<{ id: string; nombre: string }[]> {
  const propios = await cliente.from("miembros").select("negocio_id").eq("usuario_id", usuarioId).eq("rol", "dueno").eq("activo", true);
  if (propios.error) throw new Error(`No se pudieron leer las sucursales (${propios.error.code})`);
  const ids = propios.data.map((m) => m.negocio_id);
  if (ids.length === 0) return [];
  const [negocios, sucursales] = await Promise.all([
    cliente.from("negocios").select("id, nombre").in("id", ids),
    cliente.from("sucursales").select("id, negocio_id, nombre").in("negocio_id", ids).order("nombre"),
  ]);
  for (const { error } of [negocios, sucursales]) if (error) throw new Error(`No se pudieron leer las sucursales (${error.code})`);
  return sucursales.data!.map((s) => ({
    id: s.id, nombre: ids.length > 1 ? `${negocios.data!.find((n) => n.id === s.negocio_id)?.nombre} · ${s.nombre}` : s.nombre,
  }));
}

export async function leerUltimosPagos(cliente: Cliente, sucursales: { id: string; nombre: string }[]) {
  if (sucursales.length === 0) return [];
  const { data, error } = await cliente.from("pagos").select("id, sucursal_id, pagador, monto_centimos, codigo, recibido_en")
    .in("sucursal_id", sucursales.map((s) => s.id)).order("recibido_en", { ascending: false }).limit(20);
  if (error) throw new Error(`No se pudieron leer los últimos pagos (${error.code})`);
  return data.map((p) => ({
    id: p.id, pagador: p.pagador, montoCentimos: p.monto_centimos, codigo: p.codigo, recibidoEn: p.recibido_en,
    sucursal: sucursales.find((s) => s.id === p.sucursal_id)?.nombre ?? "",
  }));
}

/** Nula si no está vinculada o no es de una de esas sucursales. */
export async function leerCaja(cliente: Cliente, sucursales: { id: string; nombre: string }[], id: string): Promise<CajaPanel | null> {
  const caja = await cliente.from("terminales").select("id, nombre, sucursal_id").eq("id", id).is("revocado_en", null).maybeSingle();
  if (caja.error) throw new Error(`No se pudo leer la caja (${caja.error.code})`);
  const sucursal = sucursales.find((s) => s.id === caja.data?.sucursal_id);
  if (!caja.data || !sucursal) return null;
  const { nombre } = caja.data;
  const pagos = await cliente.from("pagos").select("id, pagador, monto_centimos, codigo, recibido_en, foto_en").eq("atendido_por", id)
    .gte("recibido_en", inicioDeHoy(new Date()).toISOString()).order("recibido_en", { ascending: false }).limit(1000);
  if (pagos.error) throw new Error(`No se pudo leer la caja (${pagos.error.code})`);
  return {
    id, nombre, sucursal: sucursal.nombre, sucursalId: sucursal.id,
    pagos: pagos.data.map((p) => ({
      id: p.id, pagador: p.pagador, montoCentimos: p.monto_centimos, codigo: p.codigo, recibidoEn: p.recibido_en, atendido: true, atendidoPor: nombre, conFoto: p.foto_en !== null,
    })),
  };
}
