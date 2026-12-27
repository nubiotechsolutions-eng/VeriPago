import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { borrarNegocio, crearNegocio, sql, textoPago, type Escenario } from "../pruebas/integracion/escenario";

let e: Escenario;
test.beforeEach(async () => {
  e = await crearNegocio("Negocio E2E");
});
test.afterEach(async () => {
  if (e) await borrarNegocio(e);
});

const yape = async (page: Page, codigo: string, monto = "25") => {
  const r = await page.request.post("/api/v1/macrodroid", {
    headers: { Authorization: `Bearer ${e.credencial}`, "Content-Type": "text/plain; charset=utf-8" },
    data: `Confirmación de Pago\n${textoPago(codigo, monto)}`,
  });
  expect(await r.json()).toEqual({ estado: "guardado" });
};

async function ingresar(page: Page) {
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/ingresar$/);
  await page.getByLabel("Correo").fill(e.dueno.email);
  await page.getByLabel("Contraseña").fill("incorrecta-123");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByText("Correo o contraseña incorrectos.")).toBeVisible();
  await page.getByLabel("Contraseña").fill(e.dueno.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: e.nombre })).toBeVisible();
}

async function vincular(panel: Page, browser: Browser, nombre: string) {
  await panel.getByRole("button", { name: "Agregar vendedor" }).click();
  await panel.getByLabel("Nombre del vendedor o de la caja").fill(nombre);
  await panel.getByRole("button", { name: "Crear código" }).click();
  const enlace = panel.getByRole("link", { name: "Abrir la caja en este equipo" });
  await expect(enlace).toBeVisible();
  // Sigue a la vista en otra visita, para dárselo al vendedor cuando haga falta.
  await panel.reload();
  await expect(panel.getByRole("link", { name: "Ir a la caja" })).toHaveAttribute("href", "/caja");
  await panel.getByRole("button", { name: `Ver código: ${nombre}` }).click();
  await expect(enlace).toBeVisible();
  await expect(panel.getByRole("link", { name: "Enviar por WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=.*codigo%3D/);
  expect(await panel.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await panel.screenshot({ path: test.info().outputPath(`codigo-${nombre}.png`), fullPage: true });
  const destino = (await enlace.getAttribute("href"))!;

  const contexto = await browser.newContext();
  const caja = await contexto.newPage();
  await caja.goto(destino);
  await expect(caja.getByLabel("Código")).toHaveValue(/^\w{5}-\w{5}$/);
  expect(caja.url()).not.toContain("codigo");
  await caja.getByRole("button", { name: "Entrar y activar sonido" }).click();
  await expect(caja.getByRole("heading", { name: e.nombre })).toBeVisible();
  // La ventana del dueño avisa sola que ya se vinculó.
  const ventana = panel.getByRole("dialog", { name: nombre });
  await expect(ventana.getByText("Ya está vinculado")).toBeVisible({ timeout: 20_000 });
  await ventana.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(ventana).toHaveCount(0);
  return caja;
}

const dato = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const atendido = (page: Page) => page.getByRole("listitem").filter({ hasText: "Atendido" });

test("del ingreso del dueño al pago atendido, con corte de internet y revocación", async ({ page, browser }) => {
  // Recorrido largo: en equipos lentos no alcanza el minuto habitual.
  test.setTimeout(120_000);
  const errores: string[] = [];
  await ingresar(page);
  const caja1 = await vincular(page, browser, "Caja 1");
  caja1.on("pageerror", (x) => errores.push(x.message));
  caja1.on("console", (m) => /Content Security Policy/.test(m.text()) && errores.push(m.text()));
  const caja2 = await vincular(page, browser, "Caja 2");
  await expect(caja1.getByText("Todavía no hay Yapes hoy.")).toBeVisible();
  // El mismo toque que la vinculó activó el sonido.
  await expect(caja1.getByRole("button", { name: "Activar sonido y voz" })).toHaveCount(0);

  await yape(page, "007");
  for (const caja of [caja1, caja2]) {
    await expect(dato(caja, "Total recibido hoy")).toContainText("S/ 25.00");
    await expect(dato(caja, "Avisos de pago")).toContainText("1 sin atender");
    await expect(dato(caja, "Último pago sin atender")).toContainText("S/ 25.00");
    await expect(dato(caja, "Último pago sin atender")).toContainText("007");
    await expect(caja.getByRole("status")).toHaveText("Conectado al celular del dueño");
  }

  // Dos cajas a la vez: solo una queda registrada, y ambas lo ven.
  const boton = { name: "Marcar como atendido" };
  const botones = [caja1, caja2].map((c) => c.getByRole("button", boton));
  for (const b of botones) await expect(b).toBeEnabled();
  // Clic directo: uno normal puede llegar tarde, cuando la otra caja ya ganó y el botón no existe.
  await Promise.all(botones.map((b) => b.evaluate((el: HTMLElement) => el.click())));
  for (const caja of [caja1, caja2]) await expect(atendido(caja).getByText(/Caja [12]$/)).toBeVisible();
  const ganadora = (await atendido(caja1).innerText()).match(/Caja [12]/)![0];
  await expect(atendido(caja2)).toContainText(ganadora);

  // Sin internet: rojo, lista marcada como vieja y sin poder atender.
  await yape(page, "111");
  await expect(caja1.getByRole("button", boton)).toBeEnabled();
  await caja1.context().setOffline(true);
  await expect(caja1.getByRole("status")).toContainText("Esta pantalla no tiene conexión");
  await expect(caja1.getByText(/Puede faltar algún pago/)).toBeVisible();
  await expect(caja1.getByRole("button", boton)).toBeDisabled();
  await yape(page, "222");
  await caja1.context().setOffline(false);
  await expect(caja1.getByText("222")).toBeVisible({ timeout: 20_000 });
  await expect(caja1.getByRole("status")).toHaveText("Conectado al celular del dueño");

  // El panel del dueño recibe el pago en vivo, sin recargar: consultar por su cuenta tardaría 30 segundos.
  await expect(page.getByRole("status").filter({ hasText: "Pagos en vivo" })).toBeVisible();
  await expect(dato(page, "Total recibido hoy")).toContainText("S/ 75.00");
  await yape(page, "333", "10");
  await expect(dato(page, "Total recibido hoy")).toContainText("S/ 85.00", { timeout: 5_000 });
  await expect(dato(page, "Avisos de pago")).toContainText("3 sin atender");
  await expect(atendido(page)).toContainText(ganadora);

  // En otra sección, el pago se avisa por encima de todo durante unos 7 segundos.
  const aviso = page.getByRole("region", { name: "Pagos nuevos" });
  await page.getByRole("link", { name: "Configuración", exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/panel\/configuracion$/);
  await expect(aviso.getByText("Nuevo Yape")).toHaveCount(0, { timeout: 9_000 });
  await yape(page, "444", "12");
  await expect(aviso).toContainText("S/ 12.00", { timeout: 5_000 });
  await page.waitForTimeout(5_000);
  await expect(aviso).toContainText("S/ 12.00");
  await expect(aviso.getByText("Nuevo Yape")).toHaveCount(0, { timeout: 5_000 });
  await yape(page, "555", "13");
  await aviso.getByRole("button", { name: "Confirmar" }).click();
  await expect(aviso.getByText("Nuevo Yape")).toHaveCount(0, { timeout: 5_000 });
  // Confirmar lo deja atendido de verdad, y la caja también lo ve.
  await expect(caja1.getByRole("listitem").filter({ hasText: "555" })).toContainText("Administrador", { timeout: 20_000 });
  await yape(page, "666", "14");
  await aviso.getByRole("link", { name: "Ver pagos" }).click();
  await expect(page).toHaveURL(/\/panel\/pagos$/);
  await expect(page.getByText("S/ 14.00").filter({ visible: true }).first()).toBeVisible();
  await page.goto("/panel");

  const fila = page.getByRole("listitem").filter({ hasText: "Caja 2" }).filter({ has: page.getByRole("button") });
  // Lo que se prepara una vez está en Configuración.
  await page.goto("/panel/configuracion");
  await expect(page.getByRole("button", { name: "Cambiar celular" })).toBeVisible();
  await page.goto("/panel");
  // El dueño mira lo que atendió la caja, sin usar el equipo del vendedor.
  await page.getByRole("link", { name: `Ver caja: ${ganadora}` }).click();
  await expect(page.getByRole("heading", { name: ganadora, exact: true })).toBeVisible();
  await expect(dato(page, "Yapes atendidos hoy")).toContainText("S/ 25.00");
  await page.getByRole("link", { name: "Volver a Inicio" }).click();
  await fila.getByRole("button", { name: "Quitar caja" }).click();
  await fila.getByRole("button", { name: "Sí, quitar caja" }).click();
  await expect(fila).toHaveCount(0);
  await caja2.reload();
  await expect(caja2.getByRole("heading", { name: "Caja del vendedor" })).toBeVisible();

  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/ingresar$/);
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/ingresar$/);

  const desborde = await caja1.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(desborde).toBe(0);
  expect(errores).toEqual([]);
});

test("la cámara lee un QR", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-real-ip": randomUUID() });
  await page.goto("/caja");
  await page.getByRole("button", { name: "Escanear QR" }).click();
  await expect(page.getByText(/Este código no sirve/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByLabel("Código")).toHaveValue("ABCDE-FGHJK");
});

test("el dueño quita un código que nadie usó", async ({ page }) => {
  await ingresar(page);
  await page.getByRole("button", { name: "Agregar vendedor" }).click();
  await page.getByLabel("Nombre del vendedor o de la caja").fill("Luis");
  await page.getByRole("button", { name: "Crear código" }).click();
  await expect(page.getByRole("link", { name: "Enviar por WhatsApp" })).toBeVisible();
  await page.keyboard.press("Escape");
  const fila = page.getByRole("listitem").filter({ hasText: "Luis" });
  await fila.getByRole("button", { name: "Quitar código" }).click();
  await fila.getByRole("button", { name: "Sí, quitar código" }).click();
  await expect(fila).toHaveCount(0);
});

test("con dos locales, el dueño ve uno a la vez y se recuerda el elegido", async ({ page }) => {
  sql(`insert into public.sucursales (negocio_id, nombre) values ('${e.negocio}', 'Tienda Norte')`);
  await ingresar(page);
  const selector = page.getByRole("combobox", { name: "Local que estás viendo" });
  const titulo = (name: string) => page.getByRole("heading", { name, exact: true });
  await expect(titulo("S")).toBeVisible();
  await expect(titulo("Tienda Norte")).toHaveCount(0);
  await selector.selectOption({ label: "Tienda Norte — S/ 0.00 hoy" });
  await expect(titulo("Tienda Norte")).toBeVisible();
  await expect(titulo("S")).toHaveCount(0);
  await page.reload();
  await expect(titulo("Tienda Norte")).toBeVisible();
  // El pago del local que no se está viendo también se avisa.
  await yape(page, "777", "15");
  await expect(page.getByRole("region", { name: "Pagos nuevos" })).toContainText("S/ 15.00", { timeout: 20_000 });
  // La lista dice de qué sucursal es cada pago.
  await page.goto("/panel/pagos");
  await expect(page.getByRole("listitem").filter({ hasText: "777" })).toContainText("Sucursal: S");
});
