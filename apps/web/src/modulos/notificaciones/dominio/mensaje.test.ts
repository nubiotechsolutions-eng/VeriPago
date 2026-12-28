import { describe, expect, it } from "vitest";
import { mensajePago } from "./mensaje";

const pago = { pagador: "Persona Eje*", montoCentimos: 2550 };

describe("notificación de un pago", () => {
  it("al administrador le dice cuánto y de quién", () => {
    expect(mensajePago(pago, { esVendedor: false, sucursal: null })).toEqual({ titulo: "Nuevo Yape: S/ 25.50", texto: "De Persona Eje*", ruta: "/panel/pagos" });
    expect(mensajePago(pago, { esVendedor: false, sucursal: "Centro" }).texto).toBe("De Persona Eje* · Centro");
  });

  it("al vendedor no le revela ningún dato", () => {
    const mensaje = mensajePago(pago, { esVendedor: true, sucursal: "Centro" });
    expect(mensaje.titulo).toBe("Pago recibido");
    expect(JSON.stringify(mensaje)).not.toMatch(/25|Persona|Centro/);
  });
});
