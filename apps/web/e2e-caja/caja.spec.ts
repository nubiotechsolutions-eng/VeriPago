import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { borrarNegocio, crearNegocio, sql, textoPago, type Escenario } from "../pruebas/integracion/escenario";

let e: Escenario;
test.beforeEach(async () => {
  e = await crearNegocio("Negocio E2E");
});
test.afterEach(async () => {
  if (e) await borrarNegocio(e);
});

const yape = async (page: Page, codigo: string, monto = "25") => {
  const r = await page.request.post("/api/v1/macrodroid", {
    headers: { Authorization: `Bearer ${e.credencial}`, "Content-Type": "text/plain; charset=utf-8" },
    data: `Confirmación de Pago\n${textoPago(codigo, monto)}`,
  });
  expect(await r.json()).toEqual({ estado: "guardado" });
};

async function ingresar(page: Page) {
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/ingresar$/);
  await page.getByLabel("Correo").fill(e.dueno.email);
  await page.getByLabel("Contraseña").fill("incorrecta-123");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByText("Correo o contraseña incorrectos.")).toBeVisible();
  await page.getByLabel("Contraseña").fill(e.dueno.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: e.nombre })).toBeVisible();
}

async function vincular(panel: Page, browser: Browser, nombre: string) {
  // En iPhone, una recarga en curso puede cortar la visita: se repite.
  await expect(() => panel.goto("/panel/vendedores")).toPass({ timeout: 30_000 });
  await panel.getByRole("button", { name: "Agregar vendedor" }).click();
  await panel.getByLabel("Nombre del vendedor").fill(nombre);
  await panel.getByRole("button", { name: "Crear código" }).click();
  const enlace = panel.getByRole("link", { name: "Abrirlo en este equipo" });
  await expect(enlace).toBeVisible();
  // Sigue a la vista en otra visita, para dárselo al vendedor cuando haga falta.
  await panel.reload();
  await panel.getByRole("button", { name: `Ver vendedor: ${nombre}` }).click();
  await expect(enlace).toBeVisible();
  await expect(panel.getByRole("link", { name: "Enviar por WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=.*codigo%3D/);
  expect(await panel.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await panel.screenshot({ path: test.info().outputPath(`codigo-${nombre}.png`), fullPage: true });
  const destino = (await enlace.getAttribute("href"))!;

  const contexto = await browser.newContext();
  const caja = await contexto.newPage();
  await caja.goto(destino);
  await expect(caja.getByLabel("Código")).toHaveValue(/^\w{5}-\w{5}$/);
  expect(caja.url()).not.toContain("codigo");
  await caja.getByRole("button", { name: "Entrar" }).click();
  await expect(caja.getByRole("heading", { name: e.nombre })).toBeVisible();
  // La ventana del dueño avisa sola que ya se vinculó.
  const ventana = panel.getByRole("dialog", { name: nombre });
  await expect(ventana.getByText("Ya está vinculado")).toBeVisible({ timeout: 20_000 });
  await ventana.getByRole("button", { name: "Cerrar ventana" }).click();
  await expect(ventana).toHaveCount(0);
  // Vinculado, el dueño sigue viendo el mismo código.
  await panel.getByRole("button", { name: `Ver vendedor: ${nombre}` }).click();
  await panel.getByText("Código para otro celular").click();
  await expect(enlace).toHaveAttribute("href", destino);
  await panel.keyboard.press("Escape");
  return caja;
}

const dato = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const atendido = (page: Page) => page.getByRole("listitem").filter({ hasText: "Atendido" });
const resultado = (page: Page) => page.getByRole("region", { name: "Resultado" });

async function validar(caja: Page, monto: string, codigo: string) {
  const otro = caja.getByRole("button", { name: "Validar otro pago" });
  if (await otro.isVisible()) await otro.click();
  await caja.getByLabel("Monto (S/)").fill(monto);
  await caja.getByLabel("Código", { exact: true }).fill(codigo);
  await caja.getByRole("button", { name: "Validar pago", exact: true }).last().click();
}

/** Imagen ficticia de un pago, como la mostraría el celular del cliente. */
async function captura(page: Page, monto: string, codigo: string, receptor = "Persona Eje*") {
  const hoja = await page.context().newPage();
  await hoja.setViewportSize({ width: 400, height: 700 });
  await hoja.setContent(`<meta name="viewport" content="width=device-width"><body style="margin:0;background:#6b1c7c;font:16px Arial"><div style="background:#fff;margin:60px 24px;padding:24px;border-radius:14px">
    <h1 style="font-size:24px">¡Yapeaste!</h1><p style="font-size:44px;font-weight:700;margin:12px 0">S/ ${monto}</p><p style="font-size:20px">${receptor}</p><p>27 dic. 2026 | 06:15 p. m.</p>
    <p style="display:flex;align-items:center;font-size:12px;color:#666"><b>CÓDIGO DE SEGURIDAD</b><b style="margin:0 auto 0 10px;width:20px;line-height:20px;border-radius:10px;background:#0bc4b8;color:#fff;text-align:center">i</b>${[...codigo].map((n) => `<b style="margin-left:5px;width:28px;line-height:28px;border-radius:3px;background:#eceaf2;color:#222;font-size:18px;text-align:center">${n}</b>`).join("")}</p><p>Nro. de operación 01234567</p></div>`);
  const imagen = await hoja.screenshot({ scale: "device" });
  await hoja.close();
  return { name: "yape.png", mimeType: "image/png", buffer: imagen };
}

test("del ingreso del dueño al pago validado, con corte de internet y revocación", async ({ page, browser }) => {
  // Recorrido largo: en equipos lentos no alcanza el minuto habitual.
  test.setTimeout(180_000);
  const errores: string[] = [];
  await ingresar(page);
  const caja1 = await vincular(page, browser, "Ana");
  caja1.on("pageerror", (x) => errores.push(x.message));
  caja1.on("console", (m) => /Content Security Policy/.test(m.text()) && errores.push(m.text()));
  const caja2 = await vincular(page, browser, "Luis");
  // El nombre con el que el cliente ve al dueño.
  await expect(() => page.goto("/panel/sucursales")).toPass({ timeout: 30_000 });
  await page.getByRole("link", { name: /^Ver / }).first().click();
  await page.getByLabel("Nombre que ve el cliente al pagar").fill("Persona Eje*");
  await page.getByRole("button", { name: "Guardar nombre" }).click();
  await expect(page.getByText("Guardado.")).toBeVisible();
  await caja1.reload();
  // En iPhone, Vendedores puede estar recargándose y cortar la visita: se repite.
  await expect(() => page.goto("/panel")).toPass({ timeout: 30_000 });
  await expect(caja1.getByText("Todavía no confirmaste pagos hoy.")).toBeVisible();
  const senal = await page.request.post("/api/v1/senal", { headers: { Authorization: `Bearer ${e.credencial}` } });
  expect(senal.ok()).toBe(true);

  // El vendedor no ve lo que llega: pregunta por un pago.
  await yape(page, "007");
  await validar(caja1, "25", "008");
  await expect(resultado(caja1)).toContainText("Este pago no existe");
  await expect(caja1.getByText("Persona Eje*")).toHaveCount(0);

  // Si no está, se dice de una vez; si llega después, se busca otra vez.
  await validar(caja1, "31.50", "555");
  await expect(resultado(caja1)).toContainText("Este pago no existe");
  await yape(page, "555", "31.50");
  // El otro vendedor sabe que llegó un pago, pero no cuál ni puede confirmarlo desde ahí.
  const recibido = caja2.getByRole("region", { name: "Pago recibido" });
  await expect(recibido).toContainText("Pago recibido", { timeout: 15_000 });
  await expect(recibido).not.toContainText(/31|555|Persona|Confirmar/);
  await caja1.getByRole("button", { name: "Buscar otra vez" }).click();
  await expect(resultado(caja1)).toContainText("Pago confirmado", { timeout: 15_000 });

  // Dos vendedores con la misma captura: solo uno la usa.
  await Promise.all([validar(caja1, "25", "007"), validar(caja2, "25", "007")]);
  for (const caja of [caja1, caja2]) await expect(resultado(caja)).toContainText(/Pago confirmado|Este pago ya se usó/, { timeout: 15_000 });
  const gano1 = (await resultado(caja1).innerText()).includes("Pago confirmado");
  expect((await resultado(caja2).innerText()).includes("Pago confirmado")).toBe(!gano1);
  const ganadora = gano1 ? "Ana" : "Luis";
  await expect(resultado(gano1 ? caja2 : caja1)).toContainText(ganadora);

  // Con foto, y se oye al confirmar.
  await caja1.evaluate(() => {
    const dicho: string[] = [];
    Object.assign(window, { dicho, SpeechSynthesisUtterance: class { constructor(public text: string) {} } });
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speak: (v: { text: string }) => dicho.push(v.text) } });
  });
  await yape(page, "264", "48");
  await caja1.getByRole("button", { name: "Validar otro pago" }).click();
  await caja1.getByLabel("Elegir una captura").setInputFiles(await captura(page, "48.00", "264"));
  await expect(resultado(caja1)).toContainText("Pago confirmado", { timeout: 60_000 });
  expect(await caja1.evaluate(() => (window as unknown as { dicho: string[] }).dicho.filter((x) => x.trim()))).toEqual(["Pago confirmado. 48 soles"]);

  // Si no llega y la foto muestra otro nombre, lo avisa.
  await caja1.getByRole("button", { name: "Validar otro pago" }).click();
  await caja1.getByLabel("Elegir una captura").setInputFiles(await captura(page, "48.00", "265", "Carlos Rui*"));
  await expect(resultado(caja1)).toContainText("Parece que fue a otra persona", { timeout: 60_000 });

  // Sin internet no afirma nada.
  await caja1.context().setOffline(true);
  await expect(caja1.getByRole("status").filter({ hasText: "Esta pantalla no tiene conexión" })).toBeVisible();
  await validar(caja1, "20", "111");
  await expect(resultado(caja1)).toContainText("Sin conexión");
  await caja1.context().setOffline(false);
  // Si volvió el internet durante los reintentos, responde solo; si no, con el botón.
  await expect(async () => {
    const otraVez = caja1.getByRole("button", { name: "Buscar otra vez" });
    if (!(await resultado(caja1).innerText()).includes("no existe") && (await otraVez.isVisible())) await otraVez.click();
    await expect(resultado(caja1)).toContainText("Este pago no existe", { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });

  // El panel del dueño recibe el pago en vivo, sin recargar: consultar por su cuenta tardaría 30 segundos.
  await expect(page.getByRole("status").filter({ hasText: "Pagos en vivo" })).toBeVisible();
  await expect(dato(page, "Total recibido hoy")).toContainText("S/ 104.50");
  await yape(page, "333", "10");
  await expect(dato(page, "Total recibido hoy")).toContainText("S/ 114.50", { timeout: 5_000 });
  await expect(dato(page, "Avisos de pago")).toContainText("1 sin atender");
  await expect(atendido(page).filter({ hasText: "007" })).toContainText(ganadora);

  // La foto que confirmó un pago queda para el administrador; la que no confirmó nada, no.
  const conFoto = page.getByRole("listitem").filter({ hasText: "Con foto" });
  await expect(conFoto).toHaveCount(1);
  await conFoto.getByRole("button", { name: /^Ver pago de/ }).click();
  const foto = page.getByRole("img", { name: "Foto que tomó el vendedor" });
  await expect.poll(() => foto.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(300);
  const descarga = (await page.getByRole("link", { name: "Descargar foto" }).getAttribute("href"))!;
  const bajada = await page.request.get(descarga);
  expect(bajada.headers()["content-disposition"]).toContain("attachment");
  expect(bajada.headers()["content-type"]).toBe("image/jpeg");
  expect((await caja1.request.get(descarga)).status()).toBe(401);
  expect((await caja1.request.post(`/api/v1/foto?intento=${randomUUID()}`, { data: "x" })).status()).toBe(401);
  await page.keyboard.press("Escape");

  // En otra sección, el pago se avisa por encima de todo durante unos 7 segundos.
  const aviso = page.getByRole("region", { name: "Pagos nuevos" });
  await page.getByRole("link", { name: "Sucursales", exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/panel\/sucursales$/);
  // Hay más de tres: los que no caben esperan su turno.
  await expect(aviso.getByText("Nuevo Yape")).toHaveCount(0, { timeout: 20_000 });
  await yape(page, "444", "12");
  await expect(aviso).toContainText("S/ 12.00", { timeout: 5_000 });
  await page.waitForTimeout(5_000);
  await expect(aviso).toContainText("S/ 12.00");
  await expect(aviso.getByText("Nuevo Yape")).toHaveCount(0, { timeout: 5_000 });
  await yape(page, "777", "13");
  await aviso.getByRole("button", { name: "Confirmar" }).click();
  await expect(aviso.getByText("Nuevo Yape")).toHaveCount(0, { timeout: 5_000 });
  // Confirmar lo deja atendido de verdad: ya nadie puede usarlo.
  await expect.poll(() => sql(`select estado from public.pagos where negocio_id = '${e.negocio}' and codigo = '777'`)).toEqual(["atendido"]);
  await validar(caja2, "13", "777");
  await expect(resultado(caja2)).toContainText("Ya lo confirmó el administrador, desde su panel,");
  await yape(page, "666", "14");
  await expect(aviso).toContainText("S/ 14.00", { timeout: 5_000 });
  await page.goto("/panel/pagos");
  await expect(aviso.getByText("Nuevo Yape")).toHaveCount(0, { timeout: 20_000 });
  // En la lista, el pago se abre y se confirma desde dentro.
  const pago14 = page.getByRole("listitem").filter({ hasText: "S/ 14.00" });
  await pago14.getByRole("button", { name: /^Ver pago de/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 15_000 });
  await expect(pago14).toContainText("Atendido", { timeout: 15_000 });

  // Cada sucursal tiene su botón, y dentro está su celular.
  await page.goto("/panel/sucursales");
  await page.getByRole("link", { name: `Ver S de ${e.nombre}` }).click();
  await expect(page.getByRole("button", { name: "Cambiar celular" })).toBeVisible();
  await page.goto("/panel/vendedores");
  // El dueño mira lo que validó cada vendedor.
  await page.getByRole("button", { name: "Ver vendedor: Ana" }).click();
  await page.getByRole("link", { name: "Ver sus pagos" }).click();
  await expect(page.getByRole("heading", { name: "Ana", exact: true })).toBeVisible();
  await expect(dato(page, "Yapes atendidos hoy")).toContainText(gano1 ? "S/ 104.50" : "S/ 79.50");
  await page.getByRole("link", { name: "Volver a Vendedores" }).click();
  const fila = page.getByRole("listitem").filter({ hasText: "Luis" });
  await fila.getByRole("button", { name: "Ver vendedor: Luis" }).click();
  await page.getByRole("button", { name: "Quitar vendedor" }).click();
  await page.getByRole("button", { name: "Sí, quitar vendedor" }).click();
  await expect(fila).toHaveCount(0);
  await caja2.reload();
  await expect(caja2.getByRole("heading", { name: "Ingreso del vendedor" })).toBeVisible();

  await page.getByRole("button", { name: "Mi cuenta" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/ingresar$/);
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/ingresar$/);

  const desborde = await caja1.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(desborde).toBe(0);
  expect(errores).toEqual([]);
});

test("la cámara lee un QR", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-real-ip": randomUUID() });
  await page.goto("/caja");
  await page.getByRole("button", { name: "Escanear QR" }).click();
  await expect(page.getByText(/Este código no sirve/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByLabel("Código")).toHaveValue("ABCDE-FGHJK");
});

test("el dueño quita un código que nadie usó", async ({ page }) => {
  await ingresar(page);
  await page.goto("/panel/vendedores");
  await page.getByRole("button", { name: "Agregar vendedor" }).click();
  await page.getByLabel("Nombre del vendedor").fill("Luis");
  await page.getByRole("button", { name: "Crear código" }).click();
  await expect(page.getByRole("link", { name: "Enviar por WhatsApp" })).toBeVisible();
  const fila = page.getByRole("listitem").filter({ hasText: "Luis" });
  await page.getByRole("button", { name: "Quitar código" }).click();
  await page.getByRole("button", { name: "Sí, quitar código" }).click();
  await expect(fila).toHaveCount(0);
});

test("con dos locales, el dueño ve uno a la vez y se recuerda el elegido", async ({ page }) => {
  sql(`insert into public.sucursales (negocio_id, nombre) values ('${e.negocio}', 'Tienda Norte')`);
  await ingresar(page);
  const selector = page.getByRole("combobox", { name: "Local que estás viendo" });
  const titulo = (name: string) => page.getByRole("heading", { name, exact: true });
  await expect(titulo("S")).toBeVisible();
  await expect(titulo("Tienda Norte")).toHaveCount(0);
  await selector.selectOption({ label: "Tienda Norte — S/ 0.00 hoy" });
  await expect(titulo("Tienda Norte")).toBeVisible();
  await expect(titulo("S")).toHaveCount(0);
  await page.reload();
  await expect(titulo("Tienda Norte")).toBeVisible();
  // El pago del local que no se está viendo también se avisa.
  await yape(page, "777", "15");
  await expect(page.getByRole("region", { name: "Pagos nuevos" })).toContainText("S/ 15.00", { timeout: 20_000 });
  // La lista dice de qué sucursal es cada pago.
  await page.goto("/panel/pagos");
  await expect(page.getByRole("listitem").filter({ hasText: "777" })).toContainText("Sucursal: S");
});

test("cada quien activa sus notificaciones y al salir deja de recibirlas", async ({ page, browser }, info) => {
  test.skip(info.project.name === "iphone", "En iPhone solo existen con la app instalada");
  // El navegador de pruebas no se conecta con Google: se simula solo el permiso y la suscripción.
  const simular = (pagina: Page, id: string) => pagina.addInitScript((destino) => {
    let permiso = "default";
    Object.defineProperty(Notification, "permission", { get: () => permiso });
    Notification.requestPermission = async () => (permiso = "granted") as NotificationPermission;
    PushManager.prototype.getSubscription = async () => null;
    PushManager.prototype.subscribe = async () => ({
      toJSON: () => ({ endpoint: destino, keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) } }),
    }) as unknown as PushSubscription;
  }, `https://fcm.googleapis.com/fcm/send/prueba-${id}`);
  const reciben = () => sql(`select es_vendedor from public.destinatarios_push('${e.dispositivo}') order by 1`);

  await simular(page, `panel-${e.negocio}`);
  await ingresar(page);
  const avisos = page.getByRole("region", { name: "Notificaciones" });
  await avisos.getByRole("button", { name: "Activar notificaciones" }).click();
  await expect(avisos).toHaveCount(0);
  expect(reciben()).toEqual(["f"]);

  const caja = await vincular(page, browser, "Ana");
  await simular(caja, `caja-${e.negocio}`);
  await caja.reload();
  await caja.getByRole("button", { name: "Activar notificaciones" }).click();
  await expect(caja.getByRole("region", { name: "Notificaciones" })).toHaveCount(0);
  expect(reciben()).toEqual(["f", "t"]);

  await page.goto("/panel/pagos");
  await page.getByRole("button", { name: "Mi cuenta" }).click();
  const menu = page.getByRole("group", { name: "Opciones de la cuenta" });
  // Se activan en un solo lugar: el recuadro de Inicio.
  await expect(menu.getByRole("button", { name: "Activar notificaciones" })).toHaveCount(0);
  await menu.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/ingresar$/);
  expect(reciben()).toEqual(["t"]);
});
