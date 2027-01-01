import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { abrirEnApp, abrirLector, enlaceLector, faltaLaApp, leerCredencial, PAQUETE_ANDROID } from "./app-android";

const credencial = "aB3_-".repeat(8) + "xyz";

it("el QR lleva la credencial donde el servidor no la ve", () => {
  const url = new URL(enlaceLector("https://ejemplo.pe/algo", credencial));
  expect(url.pathname + url.search).toBe("/conectar");
  expect(leerCredencial(url.hash)).toBe(credencial);
});

it.each(["", "#", "#c=corta", `#c=${credencial}x`, `#c=${credencial};package=otra`, `#x=${credencial}`])("no acepta %j", (hash) => {
  expect(leerCredencial(hash)).toBeNull();
});

it("solo la abre nuestra app, la misma que la web autoriza", () => {
  expect(abrirEnApp("https://ejemplo.pe", credencial)).toContain(`;package=${PAQUETE_ANDROID};`);
  expect(JSON.parse(readFileSync("public/.well-known/assetlinks.json", "utf8"))[0].target.package_name).toBe(PAQUETE_ANDROID);
});

it("si falta la app vuelve a esta página, no a Play Store, y conserva la credencial", () => {
  const vuelta = /S\.browser_fallback_url=([^;]+);end$/.exec(abrirEnApp("https://ejemplo.pe", credencial))?.[1] ?? "";
  const url = new URL(decodeURIComponent(vuelta));
  expect(url.origin + url.pathname + url.search).toBe("https://ejemplo.pe/conectar");
  expect(leerCredencial(url.hash)).toBe(credencial);
  expect(faltaLaApp(url.hash)).toBe(true);
  expect(faltaLaApp(`#c=${credencial}`)).toBe(false);
});

it("el lector se abre en nuestra app; sin ella, vuelve al panel", () => {
  expect(abrirLector("https://ejemplo.pe/panel")).toContain(`;package=${PAQUETE_ANDROID};S.browser_fallback_url=${encodeURIComponent("https://ejemplo.pe/panel/sucursales")};`);
});

it("la versión que anuncia la web es la que se compila", () => {
  const { codigo, nombre } = JSON.parse(readFileSync("public/veripago.json", "utf8"));
  const gradle = readFileSync("../android/app/build.gradle.kts", "utf8");
  expect(gradle).toContain(`?: ${codigo}\n`);
  expect(gradle).toContain(`versionName = "${nombre}"`);
});
