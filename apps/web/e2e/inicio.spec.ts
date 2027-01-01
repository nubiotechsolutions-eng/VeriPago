import { devices, expect, test, type BrowserContextOptions } from "@playwright/test";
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

test("ofrece descargar la app solo a quien no la tiene", async ({ page, browser, baseURL }) => {
  const boton = page.getByRole("button", { name: "Descargar app" });
  const ofrecer = () => page.evaluate(() => window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), {
    prompt: async () => Object.assign(window, { pedida: true }), userChoice: Promise.resolve({ outcome: "accepted" }),
  })));
  await page.goto("/ingresar", { waitUntil: "networkidle" });
  await ofrecer();
  // Sigue disponible al cambiar de pestaña sin recargar.
  await page.getByRole("link", { name: "Vendedor" }).click();
  await expect(page.getByLabel("Código")).toBeVisible();
  await boton.click();
  expect(await page.evaluate(() => "pedida" in window)).toBe(true);
  await expect(boton).toHaveCount(0);

  // El iPhone no la instala con un botón: se explican los pasos, hasta que diga que ya la tiene.
  const contexto = await browser.newContext({ ...devices["iPhone 15"], defaultBrowserType: undefined, baseURL } as BrowserContextOptions);
  const iphone = await contexto.newPage();
  await iphone.goto("/ingresar");
  const enIphone = iphone.getByRole("button", { name: "Descargar app" });
  await enIphone.click();
  await expect(iphone.getByRole("dialog")).toContainText("Agregar a inicio");
  await iphone.screenshot({ path: test.info().outputPath("iphone.png") });
  await iphone.getByRole("button", { name: "Ya la tengo" }).click();
  await expect(enIphone).toHaveCount(0);
  await iphone.reload({ waitUntil: "networkidle" });
  await expect(enIphone).toHaveCount(0);

  // Abierta desde su ícono, tampoco.
  await iphone.evaluate(() => localStorage.clear());
  await iphone.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await iphone.reload({ waitUntil: "networkidle" });
  await expect(enIphone).toHaveCount(0);
  await contexto.close();
});

test("la app de Android abre en el ingreso o donde se trabajó la última vez", async ({ page }) => {
  await page.goto("/abrir");
  await expect(page).toHaveURL(/\/ingresar$/);
  await page.evaluate(() => localStorage.setItem("veripago-seccion", "caja"));
  await page.goto("/abrir");
  await expect(page).toHaveURL(/\/caja$/);
});
