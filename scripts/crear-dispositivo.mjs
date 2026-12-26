// Crea en la base LOCAL la credencial de un celular de prueba para el negocio
// ficticio de seed.sql. Revoca la anterior. La credencial se muestra una vez.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";

const NEGOCIO = "a0000000-0000-4000-8000-000000000001";
const SUCURSAL = "a0000000-0000-4000-8000-000000000011";
const credencial = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(credencial).digest("hex");

const sql = `begin;
update public.dispositivos set revocado_en = now() where sucursal_id = '${SUCURSAL}' and revocado_en is null;
insert into public.dispositivos (negocio_id, sucursal_id, nombre, credencial_hash)
values ('${NEGOCIO}', '${SUCURSAL}', 'Celular de prueba', '\\x${hash}');
commit;`;

try {
  execFileSync(
    "docker",
    ["exec", "-i", "supabase_db_veripago", "psql", "-U", "postgres", "-q", "-v", "ON_ERROR_STOP=1"],
    { input: sql, stdio: ["pipe", "ignore", "pipe"] },
  );
} catch {
  console.error("No se pudo crear. ¿Está encendida la base local? Ejecuta: pnpm db:start");
  process.exit(1);
}
console.log(`Credencial del celular de prueba. Cópiala ahora, no se guarda:\n\n${credencial}\n`);
