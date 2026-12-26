import { expect, it } from "vitest";
import { inicioDeHoy } from "./fechas";

it.each([
  ["2026-12-26T04:59:59Z", "2026-12-25T05:00:00.000Z"],
  ["2026-12-26T05:00:00Z", "2026-12-26T05:00:00.000Z"],
  ["2026-12-27T01:00:00Z", "2026-12-26T05:00:00.000Z"],
])("a las %s el día de Lima empezó a las %s", (ahora, inicio) => {
  expect(inicioDeHoy(new Date(ahora)).toISOString()).toBe(inicio);
});
