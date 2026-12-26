import { expect, test } from "@playwright/test";
import { NOMBRE_PRODUCTO } from "../src/compartido/config/producto";

test("la página de inicio abre y entra en la pantalla", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(NOMBRE_PRODUCTO);
  await expect(page.getByRole("heading", { name: NOMBRE_PRODUCTO })).toBeVisible();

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
