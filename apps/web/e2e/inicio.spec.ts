import { expect, test } from "@playwright/test";
import { NOMBRE_PRODUCTO } from "../src/compartido/config/producto";

test("la dirección principal abre el ingreso, y las pestañas cambian solo el formulario", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(`Ingresar · ${NOMBRE_PRODUCTO}`);
  await expect(page.getByLabel("Correo")).toBeVisible();
  const pestanas = page.getByRole("navigation", { name: "Tipo de ingreso" });
  const antes = await pestanas.boundingBox();
  await page.screenshot({ path: test.info().outputPath("administrador.png") });
  await pestanas.getByRole("link", { name: "Vendedor" }).click();
  await expect(page.getByLabel("Código")).toBeVisible();
  expect(await pestanas.boundingBox()).toEqual(antes);
  await page.screenshot({ path: test.info().outputPath("vendedor.png") });

  const desborde = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(desborde).toBe(0);
});

test("envía cabeceras de seguridad y la política no bloquea la propia web", async ({ page }) => {
  const errores: string[] = [];
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  page.on("pageerror", (e) => errores.push(e.message));

  const respuesta = await page.goto("/", { waitUntil: "networkidle" });
  const cabeceras = respuesta!.headers();
  expect(cabeceras["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(cabeceras["content-security-policy"]).not.toContain("unsafe");
  expect(cabeceras["x-content-type-options"]).toBe("nosniff");
  expect(cabeceras["x-frame-options"]).toBe("DENY");
  expect(cabeceras["x-powered-by"]).toBeUndefined();
  expect(errores).toEqual([]);

  const otra = await page.request.get("/");
  expect(otra.headers()["content-security-policy"]).not.toBe(cabeceras["content-security-policy"]);
});

test("una dirección que no existe muestra la página 404 propia", async ({ page }) => {
  const respuesta = await page.goto("/no-existe");
  expect(respuesta!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();
  await page.getByRole("link", { name: "Ir al ingreso" }).click();
  await expect(page.getByLabel("Correo")).toBeVisible();
});

test("si se publica otra versión, ofrece actualizar sin interrumpir", async ({ page }) => {
  await page.clock.install();
  await page.goto("/ingresar");
  await page.clock.fastForward("31:00");
  await expect(page.getByText("Hay una versión nueva")).toHaveCount(0);

  await page.route("**/api/v1/version", (r) => r.fulfill({ json: { version: "otra" } }));
  await page.clock.fastForward("31:00");
  await expect(page.getByText("Hay una versión nueva")).toBeVisible();
  await page.getByRole("button", { name: "Después" }).click();
  await expect(page.getByText("Hay una versión nueva")).toHaveCount(0);
  await page.clock.fastForward("31:00");
  const recarga = page.waitForEvent("load");
  await page.getByRole("button", { name: "Actualizar" }).click();
  await recarga;
});

test("el administrador y el vendedor instalan cada uno su app", async ({ page }) => {
  for (const [ruta, inicio] of [["/ingresar", "/panel"], ["/caja", "/caja"]] as const) {
    await page.goto(ruta);
    const enlaces = page.locator('link[rel="manifest"]');
    await expect(enlaces).toHaveCount(1);
    const manifiesto = await page.request.get((await enlaces.getAttribute("href"))!);
    expect(await manifiesto.json()).toMatchObject({ start_url: inicio, id: inicio });
  }
});
