// Crea o renueva en la base LOCAL las cuentas de prueba: superadmin y dueño.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";

process.loadEnvFile("apps/web/.env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  console.error("Este comando solo funciona con la base local.");
  process.exit(1);
}
const api = async (ruta, metodo, cuerpo) => {
  const r = await fetch(`${url}/auth/v1/admin/users${ruta}`, {
    method: metodo,
    headers: { apikey: process.env.SUPABASE_SECRET_KEY, "Content-Type": "application/json" },
    ...(cuerpo && { body: JSON.stringify(cuerpo) }),
  });
  if (!r.ok) throw new Error(`Supabase respondió ${r.status}`);
  return r.json();
};
const psql = (sql) =>
  execFileSync("docker", ["exec", "-i", "supabase_db_veripago", "psql", "-U", "postgres", "-qAt", "-v", "ON_ERROR_STOP=1"], {
    input: sql, encoding: "utf8",
  }).trim();

async function cuenta(correo) {
  const clave = `${randomBytes(9).toString("base64url")}a1`;
  const existente = psql(`select id from auth.users where email = '${correo}'`);
  const datos = { password: clave, app_metadata: { cambiar_clave: false } };
  const { id } = existente
    ? await api(`/${existente}`, "PUT", datos)
    : await api("", "POST", { email: correo, email_confirm: true, ...datos });
  return { correo, clave, id };
}

const superadmin = await cuenta("superadmin@example.com");
const dueno = await cuenta("dueno@example.com");
psql(`insert into public.superadmins (usuario_id) values ('${superadmin.id}') on conflict do nothing;
  insert into public.miembros (negocio_id, usuario_id, rol)
  values ('a0000000-0000-4000-8000-000000000001', '${dueno.id}', 'dueno')
  on conflict (negocio_id, usuario_id) do nothing`);
for (const [rol, c] of [["Superadmin", superadmin], ["Dueño", dueno]]) {
  console.log(`${rol} (local)\n  Correo:     ${c.correo}\n  Contraseña: ${c.clave}\n`);
}
