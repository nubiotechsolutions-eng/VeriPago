import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import { NombreRepetido, SinPermiso, type Cuentas, type RepositorioAdministracion } from "../aplicacion/puertos";

type Cliente = SupabaseClient<Database>;

type Respuesta<T> = { data: T; error: { code?: string | undefined } | null };

function exigir<T>({ data, error }: Respuesta<T>): T {
  if (error?.code === "42501") throw new SinPermiso();
  if (error?.code === "23505") throw new NombreRepetido();
  if (error) throw new Error(`Falla de administración (${error.code ?? "sin código"})`);
  return data;
}

const esquemaLista = z.array(
  z.object({
    id: z.string(), nombre: z.string(), rubro: z.string().nullable(), estado: z.string(), creadoEn: z.string(),
    duenos: z.array(z.object({ id: z.string(), correo: z.string() })),
    sucursales: z.int(), cajas: z.int(), lectores: z.int(), ultimaSenalEn: z.string().nullable(),
  }),
);

const esquemaAccesos = z.array(
  z.object({
    id: z.string(), nombre: z.string(), conCelular: z.boolean(), cajas: z.array(z.string()),
    codigos: z.array(z.object({ id: z.string(), nombre: z.string(), hash: z.string(), vinculado: z.boolean() })),
  }),
);

const esquemaBloqueos = z.array(
  z.object({ id: z.string(), tipo: z.enum(["ingreso", "codigo"]), correo: z.string().nullable(), hasta: z.string() }),
);

export function crearAdministracionSupabase(cliente: Cliente): RepositorioAdministracion {
  return {
    esSuperadmin: async (usuarioId) => exigir(await cliente.rpc("es_superadmin", { p_usuario_id: usuarioId })) === true,
    listarNegocios: async (actor) => esquemaLista.parse(exigir(await cliente.rpc("listar_negocios", { p_actor: actor }))),
    crearNegocio: async (actor, d) =>
      exigir(
        await cliente.rpc("crear_negocio", {
          p_actor: actor, p_dueno_id: d.duenoId, p_nombre: d.nombre, p_rubro: d.rubro as string, p_sucursal: d.sucursal,
        }),
      )!,
    async crearSucursal(actor, d) {
      exigir(await cliente.rpc("crear_sucursal", {
        p_actor: actor, p_negocio_id: d.negocioId, p_nombre: d.nombre, p_direccion: d.direccion as string,
      }));
    },
    async vincularLector(actor, d) {
      exigir(await cliente.rpc("vincular_lector", {
        p_actor: actor, p_sucursal_id: d.sucursalId, p_nombre: d.nombre, p_hash: `\\x${d.hash}`,
      }));
    },
    async revocarLector(actor, id) {
      exigir(await cliente.rpc("revocar_lector", { p_actor: actor, p_id: id }));
    },
    async revocarCaja(actor, id) {
      exigir(await cliente.rpc("revocar_caja", { p_actor: actor, p_id: id }));
    },
    async crearVendedor(actor, d) {
      exigir(await cliente.rpc("crear_vendedor", { p_actor: actor, p_sucursal_id: d.sucursalId, p_nombre: d.nombre }));
    },
    async quitarVendedor(actor, id) {
      exigir(await cliente.rpc("quitar_vendedor", { p_actor: actor, p_id: id }));
    },
    async anularCodigo(actor, id) {
      exigir(await cliente.rpc("anular_codigo", { p_actor: actor, p_id: id }));
    },
    async cambiarCodigo(actor, d) {
      exigir(await cliente.rpc("cambiar_codigo", { p_actor: actor, p_terminal_id: d.cajaId, p_nuevo_id: d.id, p_hash: `\\x${d.hash}` }));
    },
    async guardarNombreYape(actor, d) {
      exigir(await cliente.rpc("guardar_nombre_yape", { p_actor: actor, p_sucursal_id: d.sucursalId, p_nombre: d.nombre }));
    },
    confirmarPago: async (actor, id) => exigir(await cliente.rpc("confirmar_pago", { p_actor: actor, p_id: id })) === true,
    async cerrarTurnoSinConteo(actor, d) {
      exigir(await cliente.rpc("cerrar_turno_sin_conteo", { p_actor: actor, p_id: d.id, p_observacion: d.motivo }));
    },
    async desactivarNegocio(actor, d) {
      exigir(await cliente.rpc("desactivar_negocio", { p_actor: actor, p_id: d.negocioId, p_motivo: d.motivo }));
    },
    async reactivarNegocio(actor, d) {
      exigir(await cliente.rpc("reactivar_negocio", { p_actor: actor, p_id: d.negocioId, p_motivo: d.motivo }));
    },
    eliminarNegocio: async (actor, d) =>
      exigir(await cliente.rpc("eliminar_negocio", { p_actor: actor, p_id: d.negocioId, p_nombre: d.nombre, p_motivo: d.motivo }))!,
    leerAccesos: async (actor, id) => esquemaAccesos.parse(exigir(await cliente.rpc("accesos_negocio", { p_actor: actor, p_id: id }))),
    listarBloqueos: async (actor) => esquemaBloqueos.parse(exigir(await cliente.rpc("listar_bloqueos", { p_actor: actor }))),
    async desbloquear(actor, id) {
      exigir(await cliente.rpc("desbloquear", { p_actor: actor, p_id: id }));
    },
    async autorizarNuevaClave(actor, d) {
      exigir(await cliente.rpc("autorizar_nueva_clave", { p_actor: actor, p_negocio_id: d.negocioId, p_dueno_id: d.duenoId }));
    },
  };
}

// app_metadata solo lo cambia el servidor; user_metadata lo puede editar la persona.
const marca = (temporal: boolean) => ({ cambiar_clave: temporal });

export function crearCuentasSupabase(cliente: Cliente): Cuentas {
  return {
    buscarPorCorreo: async (correo) => exigir(await cliente.rpc("usuario_por_correo", { p_correo: correo })),
    async crear(correo, claveTemporal) {
      const r = await cliente.auth.admin.createUser({
        email: correo, password: claveTemporal, email_confirm: true, app_metadata: marca(true),
      });
      return exigir<{ user: { id: string } | null }>(r).user!.id;
    },
    async eliminar(usuarioId) {
      exigir<unknown>(await cliente.auth.admin.deleteUser(usuarioId));
    },
    async cambiarClave(usuarioId, clave, temporal) {
      exigir<unknown>(await cliente.auth.admin.updateUserById(usuarioId, { password: clave, app_metadata: marca(temporal) }));
    },
  };
}
