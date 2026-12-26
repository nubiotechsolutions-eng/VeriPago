// Envía a la web LOCAL un Yape ficticio, como lo haría el celular.
// Uso: pnpm yape "Bearer <credencial del panel>" [soles enteros]
import { randomInt } from "node:crypto";

const [autorizacion, monto = "1"] = process.argv.slice(2);
if (!autorizacion?.startsWith("Bearer ") || !/^[1-9]\d{0,2}$/.test(monto)) {
  console.error('Uso: pnpm yape "Bearer <credencial del panel>" [soles enteros, de 1 a 999]');
  process.exit(1);
}
const codigo = String(randomInt(1000)).padStart(3, "0");
const respuesta = await fetch("http://localhost:3000/api/v1/macrodroid", {
  method: "POST",
  headers: { Authorization: autorizacion, "Content-Type": "text/plain; charset=utf-8" },
  body: `Confirmación de Pago\nCliente Pru* te envió un pago por S/ ${monto}. El cód. de seguridad es: ${codigo}`,
}).catch(() => null);

if (respuesta?.ok) console.log(`Yape ficticio de S/ ${monto} enviado (código ${codigo}). Mira la caja.`);
else {
  console.error(
    !respuesta ? "La web local no responde. Enciéndela con: pnpm dev"
      : respuesta.status === 401 ? "Credencial inválida o reemplazada. Vincula el celular otra vez en el panel."
        : `No se pudo enviar (${respuesta.status}).`,
  );
  process.exitCode = 1;
}
