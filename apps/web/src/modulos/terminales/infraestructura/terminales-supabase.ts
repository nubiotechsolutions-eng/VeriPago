import { randomBytes, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import { NombreRepetido } from "../../../compartido/errores/nombre-repetido";
import type { RepositorioVinculacion, SesionesCaja } from "../aplicacion/puertos";

type Cliente = SupabaseClient<Database>;
const falla = (paso: string, codigo?: string) => new Error(`Falla al ${paso} (${codigo ?? "sin código"})`);

export function crearVinculacionSupabase(cliente: Cliente): RepositorioVinculacion {
  return {
    async crearCodigo({ id, hash, negocioId, sucursalId, nombre }) {
      // No vence: se anula al usarlo o al pedir otro para la misma caja.
      const { error } = await cliente
        .from("codigos_vinculacion")
        .insert({ id, codigo_hash: `\\x${hash}`, tipo: "terminal", negocio_id: negocioId, sucursal_id: sucursalId, nombre, vence_en: "infinity" });
      if (error?.code === "23505") throw new NombreRepetido();
      if (error) throw falla("crear el código", error.code);
    },
    async leerPendientes(sucursalIds) {
      if (sucursalIds.length === 0) return [];
      const { data, error } = await cliente
        .from("codigos_vinculacion")
        .select("id, sucursal_id, nombre, codigo_hash")
        .in("sucursal_id", sucursalIds)
        .is("usado_en", null)
        .gt("vence_en", new Date().toISOString())
        .order("creado_en", { ascending: false });
      if (error) throw falla("leer los códigos", error.code);
      return data.map((c) => ({ id: c.id, sucursalId: c.sucursal_id, nombre: c.nombre, hash: c.codigo_hash.replace("\\x", "") }));
    },
    async existeVigente(hash) {
      const { data, error } = await cliente
        .from("codigos_vinculacion")
        .select("id")
        .eq("codigo_hash", `\\x${hash}`)
        .is("usado_en", null)
        .gt("vence_en", new Date().toISOString())
        .maybeSingle();
      if (error) throw falla("buscar el código", error.code);
      return data !== null;
    },
    async canjear(hash, usuarioId) {
      const { data, error } = await cliente.rpc("canjear_codigo_caja", {
        p_hash: `\\x${hash}`,
        p_auth_user_id: usuarioId,
      });
      if (error) throw falla("canjear el código", error.code);
      return data;
    },
  };
}

/** `crearPublico` da un cliente nuevo: iniciar sesión en el del servidor le quitaría sus permisos. */
export function crearSesionesSupabase(cliente: Cliente, crearPublico: () => Cliente): SesionesCaja {
  const eliminar = async (usuarioId: string) => {
    const { error } = await cliente.auth.admin.deleteUser(usuarioId);
    if (error) throw falla("eliminar la sesión", error.code);
  };
  return {
    async crear() {
      // Cuenta técnica: nadie conoce su clave, que se descarta aquí mismo.
      const email = `caja-${randomUUID()}@cajas.invalid`;
      const password = `${randomBytes(32).toString("base64url")}a1`;
      const creado = await cliente.auth.admin.createUser({ email, password, email_confirm: true });
      if (creado.error) throw falla("crear la sesión", creado.error.code);

      const { data, error } = await crearPublico().auth.signInWithPassword({ email, password });
      if (error) {
        await eliminar(creado.data.user.id);
        throw falla("abrir la sesión", error.code);
      }
      return {
        usuarioId: creado.data.user.id,
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      };
    },
    eliminar,
  };
}
