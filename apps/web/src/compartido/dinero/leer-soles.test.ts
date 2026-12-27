import { expect, it } from "vitest";
import { leerSoles } from "./dinero";

it.each([["10", 1000], ["10.5", 1050], [" 10,50 ", 1050], ["1,250", 125000], ["1,250.40", 125040], ["0", 0]])("lee %s", (t, c) => expect(leerSoles(t)).toBe(c));
it.each(["", "-5", "diez", "1.234", "1,2,3", "10000000", "1e3"])("rechaza %s", (t) => expect(leerSoles(t)).toBeNull());
