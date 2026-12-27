import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Estas pruebas crean y borran datos: jamás contra una base remota.
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("Las pruebas de integración solo se ejecutan contra la base local");
}

const opciones = { auth: { persistSession: false, autoRefreshToken: false } };
export const servidor = createClient(url, process.env.SUPABASE_SECRET_KEY!, opciones);

/** Consulta como administrador de la base local. Devuelve una fila por línea. */
export function sql(consulta: string): string[] {
  return execFileSync(
    "docker",
    ["exec", "-i", "supabase_db_veripago", "psql", "-U", "postgres", "-qAt", "-v", "ON_ERROR_STOP=1"],
    { input: consulta, encoding: "utf8" },
  )
    .split(/\r?\n/)
    .filter(Boolean);
}

export async function crearNegocio(prefijo: string) {
  const nombre = `${prefijo} ${randomUUID().slice(0, 8)}`;
  const [negocio, sucursal, dispositivo] = [randomUUID(), randomUUID(), randomUUID()];
  const credencial = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(credencial).digest("hex");
  const dueno = await crearUsuario();
  const caja = await crearUsuario();
  sql(`begin;
    insert into public.negocios (id, nombre) values ('${negocio}', '${nombre}');
    insert into public.sucursales (id, negocio_id, nombre) values ('${sucursal}', '${negocio}', 'S');
    insert into public.miembros (negocio_id, usuario_id, rol) values ('${negocio}', '${dueno.id}', 'dueno');
    insert into public.terminales (negocio_id, sucursal_id, auth_user_id, nombre) values ('${negocio}', '${sucursal}', '${caja.id}', 'Caja');
    insert into public.dispositivos (id, negocio_id, sucursal_id, nombre, credencial_hash)
      values ('${dispositivo}', '${negocio}', '${sucursal}', 'Lector', '\\x${hash}');
    commit;`);
  return { nombre, negocio, sucursal, dispositivo, credencial, dueno, caja };
}
export type Escenario = Awaited<ReturnType<typeof crearNegocio>>;

export async function crearUsuario() {
  const email = `${randomUUID()}@example.com`;
  const password = randomBytes(18).toString("base64url") + "a1";
  const { data, error } = await servidor.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const cliente = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, opciones);
  const sesion = await cliente.auth.signInWithPassword({ email, password });
  if (sesion.error) throw sesion.error;
  await cliente.realtime.setAuth(sesion.data.session.access_token);
  return { id: data.user.id, cliente, email, password };
}

export async function borrarNegocio(e: Escenario) {
  const cajas = sql(`select auth_user_id from public.terminales where negocio_id = '${e.negocio}' and auth_user_id is not null`);
  sql(`begin;
    delete from public.auditoria where negocio_id = '${e.negocio}';
    delete from public.pagos where negocio_id = '${e.negocio}';
    delete from public.movimientos_efectivo where negocio_id = '${e.negocio}';
    delete from public.turnos where negocio_id = '${e.negocio}';
    delete from public.vendedores where negocio_id = '${e.negocio}';
    delete from public.avisos_no_reconocidos where negocio_id = '${e.negocio}';
    delete from public.codigos_vinculacion where negocio_id = '${e.negocio}';
    delete from public.dispositivos where negocio_id = '${e.negocio}';
    delete from public.terminales where negocio_id = '${e.negocio}';
    delete from public.miembros where negocio_id = '${e.negocio}';
    delete from public.sucursales where negocio_id = '${e.negocio}';
    delete from public.negocios where id = '${e.negocio}';
    commit;`);
  for (const u of [e.dueno, e.caja]) {
    await u.cliente.removeAllChannels();
    await servidor.auth.admin.deleteUser(u.id);
  }
  await Promise.all(cajas.filter((id) => id !== e.caja.id).map((id) => servidor.auth.admin.deleteUser(id)));
}

export const textoPago = (codigo: string, monto = "1") =>
  `Persona Eje* te envió un pago por S/ ${monto}. El cód. de seguridad es: ${codigo}`;

export function solicitud(credencial: string | null, cuerpo: string) {
  return new Request("http://local/api", {
    method: "POST",
    headers: credencial ? { Authorization: `Bearer ${credencial}` } : {},
    body: cuerpo,
  });
}
