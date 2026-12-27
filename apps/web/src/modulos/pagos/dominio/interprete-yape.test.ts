import { describe, expect, it } from "vitest";
import { interpreteYape } from "./interprete-yape";

const TITULO = "Confirmación de Pago";
const leer = (texto: string, titulo = TITULO) =>
  interpreteYape.interpretar({ origen: "yape", titulo, texto });

describe("formato confirmado de Yape", () => {
  it("lee pagador, monto y código", () => {
    expect(leer("Persona Eje* te envió un pago por S/ 1. El cód. de seguridad es: 264")).toEqual({
      tipo: "pago",
      pagador: "Persona Eje*",
      montoCentimos: 100,
      codigo: "264",
    });
  });

  it("conserva el cero inicial del código", () => {
    expect(leer("Persona Eje* te envió un pago por S/ 25. El cód. de seguridad es: 007")).toMatchObject({
      montoCentimos: 2500,
      codigo: "007",
    });
  });

  it("acepta nombres con tilde, también en Unicode descompuesto", () => {
    const texto = "José Núñ* te envió un pago por S/ 1. El cód. de seguridad es: 111";
    expect(leer(texto)).toMatchObject({ pagador: "José Núñ*" });
    expect(leer(texto.normalize("NFD"), TITULO.normalize("NFD"))).toMatchObject({ pagador: "José Núñ*" });
  });
});

describe("céntimos y miles, sin confirmar con un pago real", () => {
  it.each([["1.50", 150], ["0.50", 50], ["12.5", 1250], ["1,250", 125_000], ["1250", 125_000], ["1,250.90", 125_090]])("S/ %s", (monto, montoCentimos) => {
    expect(leer(`Persona Eje* te envió un pago por S/ ${monto}. El cód. de seguridad es: 264`)).toMatchObject({ tipo: "pago", montoCentimos, codigo: "264" });
  });
});

// No son formatos reales de Yape. Comprueban que lo desconocido no se adivina.
describe("textos sin confirmar", () => {
  it.each([
    ["coma decimal", "Persona Eje* te envió un pago por S/ 1,50. El cód. de seguridad es: 264"],
    ["tres decimales", "Persona Eje* te envió un pago por S/ 1.500. El cód. de seguridad es: 264"],
    ["miles mal puestos", "Persona Eje* te envió un pago por S/ 1250,000. El cód. de seguridad es: 264"],
    ["monto cero", "Persona Eje* te envió un pago por S/ 0. El cód. de seguridad es: 264"],
    ["sin código", "Persona Eje* te envió un pago por S/ 1."],
    ["texto añadido", "Persona Eje* te envió un pago por S/ 1. El cód. de seguridad es: 264 extra"],
    ["texto vacío con título de pago", ""],
  ])("%s: queda como no reconocido", (_caso, texto) => {
    expect(leer(texto)).toEqual({ tipo: "no_reconocido" });
  });

  it("no toma como pago recibido un título distinto", () => {
    const texto = "Persona Eje* te envió un pago por S/ 1. El cód. de seguridad es: 264";
    expect(leer(texto, "Otro título")).toEqual({ tipo: "no_reconocido" });
  });

  it.each([
    ["promoción con S/", "Promo", "Gana S/ 10", "no_reconocido"],
    ["pago enviado por el dueño", "Título ficticio", "Enviaste S/ 5", "no_reconocido"],
    ["mensaje sin dinero", "Novedades", "Actualiza la aplicación", "ignorado"],
    ["aviso vacío", "", "", "ignorado"],
  ])("%s", (_caso, titulo, texto, tipo) => {
    expect(leer(texto, titulo)).toEqual({ tipo });
  });
});
