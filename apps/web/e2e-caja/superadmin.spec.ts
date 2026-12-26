import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { crearUsuario, servidor, sql } from "../pruebas/integracion/escenario";

// Cada equipo simulado carga este archivo aparte: los nombres no se repiten.
const negocio = `Alta ${randomUUID().slice(0, 8)}`;
const correo = `${randomUUID()}@example.com`;
let admin: Awaited<ReturnType<typeof crearUsuario>>;

test.beforeEach(async () => {
  admin = await crearUsuario();
  sql(`insert into public.superadmins (usuario_id) values ('${admin.id}')`);
});
test.afterEach(async () => {
  const ids = `(select id from public.negocios where nombre = '${negocio}')`;
  sql(["auditoria", "dispositivos", "miembros", "sucursales"].map((t) => `delete from public.${t} where negocio_id in ${ids};`).join("") +
    `delete from public.negocios where nombre = '${negocio}'`);
  await servidor.auth.admin.deleteUser(admin.id);
  for (const id of sql(`select id from auth.users where email = '${correo}'`)) await servidor.auth.admin.deleteUser(id);
});

async function ingresar(page: Page, email: string, clave: string) {
  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Ingresar" }).click();
}
const copiado = (page: Page, etiqueta: string) =>
  page.getByRole("button", { name: `Copiar ${etiqueta}` }).locator("xpath=preceding-sibling::code").innerText();

test("el superadmin da de alta un negocio y el dueño lo deja listo sin tocar la base", async ({ page, browser }) => {
  await ingresar(page, admin.email, admin.password);
  await page.getByLabel("Nombre del negocio").fill(negocio);
  await page.getByLabel("Correo del dueño").fill(correo);
  await page.getByRole("button", { name: "Crear negocio" }).click();
  const temporal = await copiado(page, "Contraseña temporal");
  await expect(page.getByRole("heading", { name: negocio })).toBeVisible();

  // La contraseña sigue visible al recargar, hasta confirmar que se copió.
  await page.reload();
  expect(await copiado(page, "Contraseña temporal")).toBe(temporal);
  await page.getByRole("button", { name: "Ya la copié" }).click();
  await expect(page.getByText(temporal)).toHaveCount(0);

  // El formulario queda vacío, y repetir el nombre no crea otro.
  await expect(page.getByLabel("Nombre del negocio")).toHaveValue("");
  await page.getByLabel("Nombre del negocio").fill(` ${negocio.toUpperCase()} `);
  await page.getByLabel("Correo del dueño").fill(`otro-${correo}`);
  await page.getByRole("button", { name: "Crear negocio" }).click();
  await expect(page.getByText("Ya existe uno con ese nombre. Usa otro.")).toBeVisible();
  expect(sql(`select count(*) from auth.users where email = 'otro-${correo}'`)).toEqual(["0"]);

  // El dueño entra y debe cambiar la contraseña antes de ver nada.
  const dueno = await (await browser.newContext()).newPage();
  await ingresar(dueno, correo, temporal);
  await expect(dueno.getByRole("heading", { name: "Crea tu contraseña" })).toBeVisible();
  await dueno.goto("/panel");
  await expect(dueno).toHaveURL(/cambiar-clave$/);
  const propia = `clave-propia-${randomUUID()}`.slice(0, 40);
  await dueno.getByLabel("Contraseña nueva").fill(propia);
  await dueno.getByLabel("Repite la contraseña").fill(propia);
  await dueno.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(dueno.getByRole("heading", { name: negocio })).toBeVisible();
  expect((await dueno.goto("/superadmin"))!.status()).toBe(404);

  // Vincula el celular y la credencial funciona.
  await dueno.goto("/panel");
  await dueno.getByRole("button", { name: "Vincular celular" }).click();
  await dueno.getByRole("button", { name: "Continuar" }).click();
  let autorizacion = await copiado(dueno, "Encabezado Authorization");
  const senal = await copiado(dueno, "Dirección para la señal, cada 5 minutos (POST)");
  const enviar = () => dueno.request.post(senal, { headers: { Authorization: autorizacion } });
  expect((await enviar()).status()).toBe(200);
  await dueno.getByRole("button", { name: "Cerrar", exact: true }).click();
  await dueno.reload();
  await expect(dueno.getByText(/Última señal:/)).toBeVisible();
  // La credencial se puede ver otra vez y es la misma; solo cambia si el dueño lo pide.
  await expect(dueno.getByText(autorizacion)).toHaveCount(0);
  await dueno.getByRole("button", { name: "Ver datos de conexión" }).click();
  expect(await copiado(dueno, "Encabezado Authorization")).toBe(autorizacion);
  expect((await enviar()).status()).toBe(200);
  await dueno.getByRole("button", { name: "Cerrar", exact: true }).click();
  await dueno.getByRole("button", { name: "Cambiar celular" }).click();
  await dueno.getByRole("button", { name: "Continuar" }).click();
  const nueva = await copiado(dueno, "Encabezado Authorization");
  expect(nueva).not.toBe(autorizacion);
  expect((await enviar()).status()).toBe(401);
  autorizacion = nueva;
  expect((await enviar()).status()).toBe(200);
  await dueno.getByRole("button", { name: "Cerrar", exact: true }).click();

  await dueno.getByRole("button", { name: "Agregar sucursal" }).click();
  await dueno.getByLabel("Nombre de la sucursal").fill("Segundo local");
  await dueno.getByRole("button", { name: "Crear sucursal" }).click();
  await expect(dueno.getByRole("heading", { name: "Segundo local" })).toBeVisible();

  await dueno.getByRole("button", { name: "Quitar celular" }).click();
  await dueno.getByRole("button", { name: "Sí, quitar celular" }).click();
  await expect(dueno.getByRole("button", { name: "Quitar celular" })).toHaveCount(0);
  expect((await enviar()).status()).toBe(401);

  // Contraseña olvidada: la anterior deja de servir.
  await page.reload();
  const fila = page.getByRole("listitem").filter({ hasText: negocio });
  await fila.getByRole("button", { name: "Dar contraseña temporal" }).click();
  await fila.getByRole("button", { name: "Sí, dar contraseña temporal" }).click();
  expect(await copiado(page, "Contraseña temporal")).not.toBe(temporal);
  const otra = await (await browser.newContext()).newPage();
  await ingresar(otra, correo, propia);
  await expect(otra.getByText("Correo o contraseña incorrectos.")).toBeVisible();
});
