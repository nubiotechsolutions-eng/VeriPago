import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { abrirEnApp, enlaceLector, leerCredencial, PAQUETE_ANDROID } from "./app-android";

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
  expect(abrirEnApp(credencial)).toContain(`;package=${PAQUETE_ANDROID};`);
  expect(JSON.parse(readFileSync("public/.well-known/assetlinks.json", "utf8"))[0].target.package_name).toBe(PAQUETE_ANDROID);
});
