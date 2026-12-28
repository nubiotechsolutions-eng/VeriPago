import { expect, it } from "vitest";
import { textoVoz } from "./voz";

it.each([
  [100, "Pago confirmado. 1 sol"],
  [150, "Pago confirmado. 1 sol con 50 céntimos"],
  [125_000, "Pago confirmado. 1250 soles"],
  [50, "Pago confirmado. 50 céntimos"],
])("%i céntimos", (monto, texto) => expect(textoVoz(monto)).toBe(texto));
