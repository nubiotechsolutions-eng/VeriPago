// Crea o renueva en la base LOCAL la cuenta del dueño ficticio de seed.sql.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";

process.loadEnvFile("apps/web/.env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  console.error("Este comando solo funciona con la base local.");
  process.exit(1);
}
const correo = "dueno@example.com";
const clave = `${randomBytes(9).toString("base64url")}a1`;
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

const existente = psql(`select id from auth.users where email = '${correo}'`);
const { id } = existente
  ? await api(`/${existente}`, "PUT", { password: clave })
  : await api("", "POST", { email: correo, password: clave, email_confirm: true });
psql(`insert into public.miembros (negocio_id, usuario_id, rol)
  values ('a0000000-0000-4000-8000-000000000001', '${id}', 'dueno')
  on conflict (negocio_id, usuario_id) do nothing`);
console.log(`Acceso local de prueba\n\nCorreo:     ${correo}\nContraseña: ${clave}\n`);
