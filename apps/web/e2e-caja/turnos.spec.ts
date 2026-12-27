import { CON_TURNOS } from "../src/compartido/config/producto";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { borrarNegocio, crearNegocio, sql, textoPago, type Escenario } from "../pruebas/integracion/escenario";

let e: Escenario;
test.beforeEach(async () => { e = await crearNegocio("Negocio turnos"); });
test.afterEach(async () => { if (e) await borrarNegocio(e); });

const dato = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const seccion = (page: Page, name: string) => page.getByRole("navigation", { name: "Secciones" }).getByText(name, { exact: true }).click();
const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

test.skip(!CON_TURNOS, "Los turnos están apagados");

test("del vendedor nuevo al cierre con diferencia, y el historial de ayer", async ({ page, browser }) => {
  // Recorre cuatro pantallas y dos sesiones: necesita más que el minuto habitual.
  test.setTimeout(120_000);
  const errores: string[] = [];
  const vigilar = (p: Page) => {
    p.on("pageerror", (x) => errores.push(x.message));
    p.on("console", (m) => /Content Security Policy/.test(m.text()) && errores.push(m.text()));
  };
  vigilar(page);
  // Un pago de ayer y ninguno de hoy.
  sql(`insert into public.pagos (negocio_id, sucursal_id, dispositivo_id, evento_id, origen, pagador, monto_centimos, codigo, recibido_en)
    values ('${e.negocio}', '${e.sucursal}', '${e.dispositivo}', gen_random_uuid(), 'yape', 'María Ayer*', 4000, '007', interno.inicio_hoy() - interval '1 minute')`);

  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(e.dueno.email);
  await page.getByLabel("Contraseña").fill(e.dueno.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: e.nombre })).toBeVisible();

  await page.getByRole("button", { name: "Agregar vendedor" }).click();
  await page.getByLabel("Nombre del vendedor o de la caja").fill("Mostrador");
  await page.getByRole("button", { name: "Crear código" }).click();
  const destino = (await page.getByRole("link", { name: "Abrir la caja en este equipo" }).getAttribute("href"))!;
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Equipo.
  await seccion(page, "Equipo");
  await page.getByLabel("Nombre del vendedor").fill("Ana Ramos");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Ana Ramos" })).toBeVisible();
  await page.getByLabel("Nombre del vendedor").fill("ana ramos");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByText("Ya existe uno con ese nombre. Usa otro.")).toBeVisible();

  // Turno.
  const caja = await (await browser.newContext()).newPage();
  vigilar(caja);
  await caja.goto(destino);
  await expect(caja.getByLabel("Código")).toHaveValue(/^\w{5}-\w{5}$/);
  await caja.getByRole("button", { name: "Entrar y activar sonido" }).click();
  await caja.getByRole("button", { name: "Abrir turno" }).click();
  await caja.getByLabel("¿Quién atiende?").selectOption({ label: "Ana Ramos" });
  await caja.getByLabel("Efectivo con el que empiezas (S/)").fill("50");
  await caja.getByRole("button", { name: "Abrir turno" }).click();
  await expect(dato(caja, "Turno de")).toContainText("Ana Ramos");

  const registrar = async (tipo: string, monto: string, motivo: string) => {
    await caja.getByText(tipo, { exact: true }).first().click();
    await caja.getByLabel("Monto (S/)").fill(monto);
    await caja.getByLabel(/^(Motivo|Detalle)/).fill(motivo);
    await caja.getByRole("button", { name: "Registrar" }).click();
    await expect(caja.getByRole("listitem").filter({ hasText: motivo })).toBeVisible();
    await expect(caja.getByLabel("Monto (S/)")).toHaveValue("");
  };
  await registrar("Venta en efectivo", "100.50", "dos gaseosas");
  await registrar("Gasto", "20", "bolsas");
  await registrar("Gasto", "99", "equivocado");
  await caja.getByRole("button", { name: "Anular Gasto de S/ 99.00" }).click();
  await expect(caja.getByRole("listitem").filter({ hasText: "equivocado" })).toContainText("Anulado");

  // Un Yape atendido entra al turno, no al efectivo.
  const r = await page.request.post("/api/v1/macrodroid", {
    headers: { Authorization: `Bearer ${e.credencial}`, "Content-Type": "text/plain; charset=utf-8" },
    data: `Confirmación de Pago\n${textoPago("333", "25")}`,
  });
  expect(await r.json()).toEqual({ estado: "guardado" });
  await expect(caja.getByText("Queda 1 pago sin atender.")).toBeVisible({ timeout: 20_000 });
  await seccion(caja, "Pagos en vivo");
  await caja.getByRole("button", { name: "Marcar como atendido" }).click();
  await expect(caja.getByRole("listitem").filter({ hasText: "Atendido" })).toBeVisible();
  await seccion(caja, "Cierre de caja");
  await expect(dato(caja, "Yapes atendidos")).toContainText("S/ 25.00");
  await expect(caja.getByText(/sin atender/)).toHaveCount(0);
  await sinDesborde(caja);

  // Esperado: 50 + 100.50 - 20 = 130.50.
  await expect(caja.getByText("130.50")).toHaveCount(0);
  await caja.getByLabel("Efectivo contado (S/)").fill("125.50");
  await caja.getByRole("button", { name: "Cerrar turno" }).click();
  await expect(caja.getByText("Faltan S/ 5.00")).toBeVisible();
  await caja.getByLabel("Observación").fill("Vuelto mal dado");
  await caja.getByRole("button", { name: "Cerrar turno" }).click();
  await expect(dato(caja, "Último cierre")).toContainText("Faltan S/ 5.00");
  await expect(dato(caja, "Último cierre")).toContainText("S/ 125.50");

  // El dueño lo ve.
  await seccion(page, "Cierres de caja");
  const cierre = page.getByRole("listitem").filter({ hasText: "Ana Ramos" });
  await expect(cierre).toContainText("Vuelto mal dado");
  await expect(cierre).toContainText("S/ 130.50");
  await expect(dato(page, "Total vendido")).toContainText("S/ 125.50");
  await sinDesborde(page);

  // Un turno abandonado se cierra desde el panel, con motivo.
  await caja.getByLabel("¿Quién atiende?").selectOption({ label: "Ana Ramos" });
  await caja.getByLabel("Efectivo con el que empiezas (S/)").fill("0");
  await caja.getByRole("button", { name: "Abrir turno" }).click();
  await expect(dato(caja, "Turno de")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Cerrar sin conteo" }).click();
  await page.getByLabel("Motivo del cierre").fill("Se perdió el equipo");
  await page.getByRole("button", { name: "Cerrar turno" }).click();
  await expect(page.getByText("Se perdió el equipo")).toBeVisible();

  // Historial: ayer, búsqueda sin tildes y archivo.
  await seccion(page, "Pagos");
  await expect(dato(page, "Total recibido")).toContainText("S/ 65.00");
  await page.getByRole("link", { name: "Ayer" }).click();
  await expect(dato(page, "Total recibido")).toContainText("S/ 40.00");
  await expect(page.getByText("María Ayer*")).toBeVisible();
  await page.getByLabel("Pagador o código").fill("maria");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(dato(page, "Avisos de pago")).toContainText("1 sin atender");
  const [archivo] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Descargar para Excel" }).click()]);
  const csv = await readFile(await archivo.path(), "utf8");
  expect(csv.trim().split("\r\n")).toHaveLength(2);
  expect(csv).toContain("María Ayer*");
  await page.getByRole("link", { name: "Hoy" }).click();
  await expect(page.getByText("No hay pagos con estos filtros.")).toBeVisible();
  await sinDesborde(page);
  expect(errores).toEqual([]);
});
