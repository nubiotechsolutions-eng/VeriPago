# Validador de pagos Yape/Plin: contexto del proyecto

Documento de referencia para el agente de código. Léelo completo antes de escribir código.
Fecha: 26/12/2026. Empresa: Nubio Tech Solutions. País: Perú. Idioma del producto: español.
"Caja Clara" es un nombre provisional: debe salir de una sola constante de configuración.

---

## 1. Instrucciones para el agente

1. Trabaja **una fase a la vez** (sección 13). No empieces la siguiente sin cumplir los criterios de la actual.
2. Antes de programar cada fase, presenta un plan corto: archivos, migraciones y pruebas.
3. Usa las versiones estables vigentes y revisa la documentación oficial. No asumas versiones de memoria.
4. Todo cambio de base de datos va en una **migración versionada**. Nunca a mano en el panel de Supabase.
5. No desactives RLS ni uses la clave secreta en el navegador para resolver un problema de permisos.
6. No agregues funciones de la sección 14 (fuera de alcance) sin que el dueño del proyecto lo pida.
7. No inventes textos de notificaciones de Yape, Plin o bancos. Solo se admiten los ejemplos reales confirmados.
8. Si algo de este documento contradice lo que encuentras, detente y pregunta.
9. No crees recursos de pago, no despliegues a producción y no borres datos sin confirmación.
10. Trabaja en **una rama por fase con pull request**. Un push a `main` se publica solo en Vercel: no unas nada a `main` sin aprobación del dueño del proyecto.
11. Cada migración se prueba primero en local y en el CI. Antes de aplicarla en `validador-yape`, muestra el SQL y espera aprobación.
12. **Nunca** ejecutes `db reset` ni borres datos en `validador-yape`.

---

## 2. El problema y el producto

Los negocios pequeños cobran con Yape o Plin a la cuenta del dueño. El vendedor no puede ver esa cuenta, así que confía en capturas que pueden ser falsas o llama al dueño por cada venta.

**Promesa:** el Yape llega al dueño y el vendedor lo ve en segundos en su pantalla, sin acceso a la cuenta. Al cerrar el turno, el sistema cuadra efectivo y pagos digitales.

**Diferenciadores.** Ya existen apps parecidas en Perú (Tingu Alerta, NotiPagos, PayCheck, TINPEI y otras), con planes publicados desde S/ 9.90 al mes. No competimos por "leer notificaciones", sino por:

1. **No fallar en silencio:** si se pierde la señal, el vendedor lo ve de inmediato.
2. **Evitar que un mismo Yape se use dos veces:** cada pago se marca como atendido.
3. **Cerrar la caja** con efectivo, Yape, Plin y diferencias.
4. **Instalarse en 5 minutos.**

### Reglas que no se rompen

- Nunca se piden ni guardan claves, tokens o accesos bancarios.
- El sistema **solo lee avisos**. No mueve dinero ni consulta saldos.
- La interfaz dice **"Aviso de pago recibido"**. No dice "pago garantizado" ni "confirmado por el banco".
- Si un pago no aparece, dice **"Verifica con el dueño"**. Nunca "es falso".
- El vendedor nunca ve el saldo ni otras notificaciones del dueño.
- Un negocio nunca puede ver datos de otro.

---

## 3. Qué está comprobado hoy

| Punto | Estado |
|---|---|
| MacroDroid lee el aviso completo de Yape en un Android | Comprobado con pagos reales de S/ 1 |
| Aviso real → Supabase → pantalla HTML del vendedor | Comprobado con pago real |
| Aviso en vivo por Realtime | 0.7 s en una prueba simulada |
| Rechazo de claves inválidas, duplicados y promociones | Comprobado con pruebas simuladas |
| Funcionamiento con pantalla bloqueada durante horas | **Pendiente** |
| Lectura de Plin (cada banco tiene su app) | **Pendiente: faltan textos reales** |
| iPhone del dueño con Atajos de iOS 27 | **Pendiente: experimental** |

### Formato real del aviso de Yape

- Título: `Confirmación de Pago`
- Texto: `Jean Sab* te envió un pago por S/ 1. El cód. de seguridad es: 264`

De ahí salen **pagador** (`Jean Sab*`, llega recortado), **monto** (`1`) y **código de seguridad** (`264`).
El código es texto, no número: puede empezar con cero. El cliente lo ve en su comprobante, y el vendedor lo compara.
El formato con miles o decimales (`S/ 1,250.50`) es un supuesto razonable, todavía sin confirmar.

### Prototipo existente en Supabase

- Organización `Nubio Tech Solutions`, proyecto `validador-yape`, referencia disponible en el panel de Supabase, plan Free.
- Esquema `privado`: tablas `negocios`, `pagos`, `avisos_no_leidos`.
- Funciones públicas: `recibir_aviso(text)`, `latido()`, `ver_caja(p_codigo text)`.
- El celular se identifica con el encabezado `x-clave`. La pantalla es `caja-vendedor.html`.
- Se creó desde el editor SQL, **sin migraciones**.

**Qué hacer con él:** es una referencia de comportamiento, no la base del código. Este mismo proyecto es también el **entorno de pruebas** (sección 15), así que el prototipo y el sistema nuevo conviven ahí:

- No modifiques ni borres el esquema `privado` ni las funciones `public.recibir_aviso`, `public.latido` y `public.ver_caja`.
- No reutilices esos nombres. El esquema interno del sistema nuevo se llama `interno`.
- El prototipo usa canales públicos de Realtime. No los desactives mientras siga en uso.
- Retirarlo más adelante requiere una decisión expresa del dueño del proyecto.

**Seguridad pendiente:** la clave de celular del prototipo apareció en una captura. Hay que reemplazarla antes de usarla con un negocio real. No la copies a ningún archivo.

---

## 4. Usuarios y permisos

| Rol | Quién es | Qué puede hacer |
|---|---|---|
| **Superadmin** | Equipo de Nubio | Ver y administrar negocios, planes, cobros, dispositivos y formatos de aviso |
| **Dueño** | Dueño del negocio | Todo dentro de su negocio |
| **Encargado** | Persona de confianza | Ver pagos y cierres de sus sucursales. No administra el plan ni a los dueños |
| **Caja** | Terminal del vendedor | Ver pagos de hoy de su sucursal, marcarlos como atendidos, abrir y cerrar turno |
| **Dispositivo lector** | Celular que recibe los Yapes | Solo enviar avisos y su señal. No puede leer nada |

Reglas:
- Una persona puede pertenecer a varios negocios con roles distintos.
- La caja es un **terminal vinculado**, no una cuenta con correo. El vendedor activo se elige al abrir turno.
- El superadmin **no ve nombres de pagadores por defecto**. Para dar soporte abre un acceso temporal con motivo, que queda en auditoría y que el dueño puede ver.
- El rol de superadmin se guarda en la base de datos. Nunca en `user_metadata`, porque el usuario puede modificarlo.

---

## 5. Tecnologías

| Capa | Elección | Motivo |
|---|---|---|
| Lenguaje web | TypeScript en modo estricto | Un solo lenguaje para interfaz, casos de uso y API |
| Web y API | Next.js (App Router) | Panel, caja y API en un solo despliegue |
| Estilos | Tailwind CSS + shadcn/ui | Componentes accesibles y modificables |
| Validación | Zod | Valida entradas, configuración y variables de entorno |
| Base de datos | PostgreSQL en Supabase | Relaciones, transacciones y RLS para aislar negocios |
| Identidad | Supabase Auth | Correo para personas, sesión anónima para terminales |
| Tiempo real | Supabase Realtime, canales privados | Envía avisos sin consultar todo el tiempo |
| App lectora | Kotlin nativo | Necesita `NotificationListenerService`, cola local y servicio estable |
| Pruebas | Vitest, pgTAP y Playwright | Dominio, permisos y recorridos completos |
| Errores | Sentry | Enterarse antes que el cliente |
| Despliegue | Vercel + Supabase | Poca operación para un equipo pequeño |
| CI | GitHub Actions | Revisión automática en cada cambio |

**No usar por ahora:** microservicios, Kubernetes, colas externas, GraphQL, Redis ni un ORM que esquive RLS. Se agregan solo si una medición lo justifica.

### Costo base de producción

- Supabase Pro: desde US$ 25/mes. El plan Free se pausa tras una semana sin uso y no incluye copias diarias.
- Vercel Pro: US$ 20/mes. El plan Hobby no permite uso comercial.
- **Total aproximado: US$ 45/mes**, más dominio, consumo adicional y correo. Un segundo proyecto en la organización Pro suma desde US$ 10/mes.

Verifica los precios antes de contratar. El plan Free sirve para desarrollo.

---

## 6. Arquitectura

Monolito modular con arquitectura limpia. Las dependencias apuntan siempre hacia adentro:

```
Presentación (páginas, API)  ─►  Aplicación (casos de uso)  ─►  Dominio (reglas)
                                          ▲
Infraestructura (Supabase, Realtime) ─────┘  implementa los puertos
```

- **Dominio:** entidades y reglas puras. No importa Next.js, Supabase ni Zod.
- **Aplicación:** casos de uso y puertos (interfaces). Decide qué pasa, no con qué tecnología.
- **Infraestructura:** adaptadores que implementan los puertos.
- **Presentación:** valida la entrada, llama a un caso de uso y muestra el resultado. Sin reglas de negocio.

### Recorrido de un pago

```
Yape → notificación en Android → app lectora (filtra y guarda en cola local)
  → POST /api/v1/avisos → autenticar dispositivo → interpretar → guardar sin duplicar
  → aviso por canal privado de la sucursal → la caja consulta los datos y los muestra
```

El mensaje en vivo **solo dice que hay algo nuevo**. Los datos se consultan aparte con RLS.
La caja también consulta cada 20 s con conexión en vivo, y cada 4 s sin ella.

### Estructura del repositorio

```
/
├─ apps/
│  ├─ web/
│  │  └─ src/
│  │     ├─ app/
│  │     │  ├─ (publico)/          # inicio, precios, privacidad, términos
│  │     │  ├─ (auth)/
│  │     │  ├─ panel/              # dueño y encargado
│  │     │  ├─ caja/               # vendedor
│  │     │  ├─ superadmin/
│  │     │  └─ api/v1/             # avisos, señal, vinculación
│  │     ├─ modulos/
│  │     │  ├─ pagos/
│  │     │  │  ├─ dominio/
│  │     │  │  ├─ aplicacion/
│  │     │  │  ├─ infraestructura/
│  │     │  │  └─ presentacion/
│  │     │  ├─ negocios/
│  │     │  ├─ dispositivos/
│  │     │  ├─ terminales/
│  │     │  ├─ turnos/
│  │     │  ├─ suscripciones/
│  │     │  └─ administracion/
│  │     ├─ compartido/            # dinero, fechas, errores, resultado, ui
│  │     └─ composicion/           # une puertos con adaptadores
│  └─ lector-android/
├─ supabase/
│  ├─ migrations/
│  ├─ tests/
│  └─ seed.sql                     # solo datos ficticios
├─ docs/
│  ├─ decisiones/                  # una nota corta por decisión importante
│  └─ prototipo/caja-vendedor.html
└─ CONTEXTO_PROYECTO.md
```

Un módulo usa otro solo a través de su `index.ts` público. Aplica esta regla y la dirección de dependencias con ESLint.

### SOLID aplicado aquí

- **Responsabilidad única:** interpretar un aviso, guardarlo y notificarlo son piezas separadas.
- **Abierto/cerrado:** una billetera nueva se agrega con otro intérprete, sin tocar `RegistrarAviso`.
- **Sustitución:** todos los intérpretes pasan la misma batería de pruebas de contrato.
- **Interfaces pequeñas:** la caja no depende de métodos que solo usa el superadmin.
- **Inversión de dependencias:** los casos de uso reciben puertos y no crean clientes de Supabase.

```ts
type Aviso = { origen: string; titulo: string; texto: string };

type ResultadoInterpretacion =
  | { tipo: "pago"; pagador: string; montoCentimos: number; codigo: string | null }
  | { tipo: "ignorado" }
  | { tipo: "no_reconocido" };

interface InterpreteAviso {
  readonly origen: string;
  interpretar(aviso: Aviso): ResultadoInterpretacion;
}
```

**Límite contra la sobreingeniería:** crea una interfaz solo al cruzar un límite externo (base de datos, reloj, tiempo real, correo) o cuando existan dos implementaciones reales. Sin repositorios genéricos ni clases base "por si acaso".

---

## 7. Modelo de datos

Identificadores UUID. Fechas en `timestamptz`. **Dinero en céntimos enteros**, nunca en decimales flotantes. El día comercial se calcula en `America/Lima`.

| Tabla | Contenido principal |
|---|---|
| `negocios` | nombre, rubro, estado (`prueba`, `activo`, `vencido`, `suspendido`), zona horaria |
| `sucursales` | negocio, nombre, dirección, activa |
| `miembros` | usuario, negocio, rol, activo |
| `miembro_sucursales` | sucursales permitidas a un encargado |
| `vendedores` | negocio, sucursal, nombre, activo |
| `dispositivos` | sucursal, nombre, hash de credencial, última señal, versión de la app, revocado |
| `terminales` | sucursal, `auth_user_id`, nombre, último uso, revocado |
| `codigos_vinculacion` | tipo, hash, vencimiento, usado |
| `pagos` | negocio, sucursal, dispositivo, origen, pagador, monto, código, hora del aviso, hora de recepción, estado, atendido por |
| `avisos_no_reconocidos` | dispositivo, origen, texto, revisado, vencimiento |
| `turnos` | terminal, vendedor, apertura, fondo inicial, efectivo contado, cierre, diferencia, observación |
| `movimientos_efectivo` | turno, tipo (`venta`, `ingreso`, `gasto`, `retiro`), monto, motivo |
| `planes` | nombre, precio, límites, funciones, activo |
| `suscripciones` | negocio, plan, inicio, vencimiento, estado |
| `cobros` | suscripción, monto, medio, referencia, registrado por |
| `configuracion_negocio` | valores propios que reemplazan los predeterminados |
| `formatos_aviso` | origen, versión, patrón, activo, ejemplos |
| `superadmins` | usuario, activo |
| `accesos_soporte` | superadmin, negocio, motivo, vencimiento |
| `auditoria` | actor, acción, entidad, negocio, detalle sin secretos, fecha |

### Restricciones importantes

- Toda tabla de un negocio lleva `negocio_id`, incluso si puede deducirse por la sucursal.
- Usa claves foráneas compuestas (`negocio_id`, `sucursal_id`) para impedir mezclas entre negocios.
- `pagos` y `avisos_no_reconocidos`: `unique (dispositivo_id, evento_id)`.
- Índices para `(sucursal_id, recibido_en desc)` y para las columnas que usan las políticas RLS.
- Un pago no se borra ni se edita. Se corrige con un estado o movimiento, y queda en auditoría.
- Un turno cerrado no se modifica. Se agrega un ajuste con autor y motivo.
- Solo puede haber un turno abierto por terminal.

---

## 8. Multiempresa y seguridad

### Aislamiento

1. RLS activo en **todas** las tablas expuestas. Sin política, no hay acceso.
2. Las políticas comprueban pertenencia en la base de datos: miembro activo, terminal vigente o superadmin.
3. El `negocio_id` que envía el navegador nunca se acepta como prueba de permiso.
4. Las funciones `security definer` van en un esquema no expuesto, con `search_path = ''` y permisos mínimos.
5. La clave secreta de Supabase solo existe en el servidor. Se usa en pocos casos: ingesta, vinculación y tareas administrativas.
6. Los canales Realtime son **privados**, con políticas en `realtime.messages`. Tema: `sucursal:{id}`.
7. Desactiva los canales públicos cuando el prototipo deje de usarse.

### Terminal del vendedor

1. El dueño genera un QR de un solo uso, válido 10 minutos.
2. El navegador envía el código. Solo si es válido, el servidor crea la sesión de esa caja (ver `docs/decisiones/005-caja.md`).
3. El servidor vincula ese `auth.uid()` con una sucursal.
4. El dueño puede revocar el terminal, y el acceso se corta en la siguiente consulta.

Las cajas usan el rol `authenticated`. Por eso **ninguna política puede permitir acceso solo por estar autenticado**. Las sesiones anónimas de Supabase quedan desactivadas, así que no hace falta CAPTCHA para vincular.

### Dispositivo lector

- Se vincula con otro QR de un solo uso y recibe una credencial aleatoria de al menos 32 bytes.
- El servidor guarda solo el hash. El celular la guarda cifrada con Android Keystore.
- Cada dispositivo tiene su credencial y puede revocarse sin afectar a los demás.
- Hay límite de solicitudes por dispositivo y por IP, y tamaño máximo del cuerpo.

### Cuentas

- Superadmin con verificación en dos pasos obligatoria. Dueños, opcional.
- Vuelve a comprobar la sesión y el rol en cada página, acción y ruta. Ocultar un botón no es seguridad.
- Los registros técnicos no incluyen credenciales, textos de avisos ni nombres de pagadores.

### Datos personales

Los nombres de pagadores son datos personales (Ley 29733 y D.S. 016-2024-JUS).

- Pantalla de consentimiento clara antes de pedir acceso a notificaciones.
- Política de privacidad y términos publicados antes de vender.
- Guardar lo mínimo. Propuesta inicial: pagos 12 meses, avisos no reconocidos 30 días, ambos configurables.
- Exportación y eliminación de datos cuando el cliente se retira.
- Revisar con un abogado la inscripción de bancos de datos, el rol de Nubio frente a cada negocio y el alojamiento fuera del Perú.
- No usar logos ni nombres de Yape o Plin como marca propia. Se mencionan solo para indicar compatibilidad.

---

## 9. API de ingesta

### `POST /api/v1/avisos`

```
Authorization: Bearer <credencial del dispositivo>
Content-Type: application/json
```

```json
{
  "eventoId": "0e4b2c1e-2f6a-4f0e-9a57-0d8f3f8d2b11",
  "origen": "yape",
  "titulo": "Confirmación de Pago",
  "texto": "Persona Eje* te envió un pago por S/ 1. El cód. de seguridad es: 000",
  "notificadoEn": "2026-12-26T12:20:00-05:00",
  "versionApp": "1.0.0"
}
```

| Respuesta | Significado | Qué hace la app |
|---|---|---|
| `200 {"estado":"guardado"}` | Pago nuevo | Lo quita de la cola |
| `200 {"estado":"duplicado"}` | Ya existía | Lo quita de la cola |
| `200 {"estado":"ignorado"}` | No es un pago recibido | Lo quita de la cola |
| `202 {"estado":"no_reconocido"}` | Parece pago, pero cambió el formato | Lo quita de la cola |
| `400` | Solicitud inválida | No reintenta y registra el error |
| `401` | Credencial inválida o revocada | Detiene los envíos y pide vincular |
| `429` / `5xx` | Límite o falla temporal | Reintenta con espera creciente |

### `POST /api/v1/senal`

Registra que el lector sigue activo, con su versión, batería y permiso de notificaciones.

### Reglas de ingesta

- `eventoId` se crea **una vez por notificación** y se conserva en los reintentos.
- Android puede publicar otra vez la misma notificación. La app debe detectarlo con la clave y hora de la notificación, y reutilizar el `eventoId`.
- Dos pagos iguales de la misma persona pueden ser reales. No se descartan solo por tener el mismo monto.
- Se guardan la hora del aviso y la de recepción. Si difieren en más de 2 minutos, la caja muestra **"Llegó con retraso"**.
- Un negocio vencido o suspendido **sigue registrando pagos** durante el periodo de gracia. No se corta la caja en plena venta.
- Un aviso no reconocido genera una alerta para superadmin y le dice a la caja: **"Llegó un aviso que no pudimos leer. Verifica con el dueño."**
- Guardar el pago y emitir el aviso en vivo ocurren en la misma transacción.

---

## 10. Pantallas

### Caja (celular primero)

- Lista de pagos de hoy: monto y código en grande, pagador, hora y origen.
- El pago nuevo se resalta, suena y se anuncia por voz. El audio se activa con un toque.
- Botón **"Marcar como atendido"**, en una operación atómica: si dos cajas lo tocan, solo una gana.
- Los pagos atendidos bajan de prioridad y muestran quién los marcó.
- Barra de estado siempre visible:
  - Verde: lector con señal reciente.
  - Rojo: sin señal del lector, o pantalla sin internet. Indica verificar con el dueño.
  - Gris: lector todavía sin vincular.
- El color nunca es la única señal: siempre hay texto.
- Se puede instalar como PWA. Nunca muestra datos guardados como si fueran actuales.

### Panel del dueño

- **Inicio:** total de hoy, pagos por sucursal, estado del lector y turnos abiertos.
- **Pagos:** filtros por fecha, sucursal, origen y estado. Exportación a CSV.
- **Cierres:** esperado, contado, diferencia y observación.
- **Equipo:** encargados y vendedores.
- **Dispositivos:** vincular, renombrar y revocar lectores y cajas.
- **Configuración** y **Mi plan**.
- Primera vez: guía de 3 pasos (crear sucursal, vincular lector, vincular caja) con una prueba de S/ 1.

### Superadmin

- **Resumen:** negocios activos, en prueba y vencidos, ingresos mensuales, lectores sin señal y avisos no reconocidos.
- **Negocios:** búsqueda y filtros por estado, plan, vencimiento y última señal.
- **Detalle de negocio:** sucursales, dispositivos, consumo, suscripción, cobros y auditoría.
- **Acciones:** crear negocio, extender prueba, cambiar plan, registrar cobro, suspender y reactivar. Todas piden motivo.
- **Formatos de aviso:** ver avisos no reconocidos y probar una versión nueva contra los ejemplos antes de activarla.
- **Planes:** precio y límites editables. Un cambio no altera suscripciones vigentes.
- **Soporte:** acceso temporal con motivo.

---

## 11. Cierre de caja

```
efectivo esperado = fondo inicial + ventas en efectivo + ingresos − gastos − retiros
diferencia        = efectivo contado − efectivo esperado
total vendido     = ventas en efectivo + pagos digitales atendidos en el turno
```

- Yape y Plin **no** se suman al efectivo esperado.
- El vendedor escribe lo contado **antes** de ver lo esperado.
- Una diferencia distinta de cero exige observación.
- Al cerrar se avisa si quedan pagos digitales sin atender.
- Un pago atendido pertenece al turno que lo marcó, aunque haya llegado antes.

---

## 12. Configuración y planes

Orden de prioridad: **sucursal → negocio → valor predeterminado**. Un solo esquema Zod valida todo y define los valores iniciales.

| Clave | Inicial |
|---|---|
| `voz.activa` | `true` |
| `voz.incluirNombre` | `true` |
| `caja.mostrarPagador` | `true` |
| `caja.mostrarTotalDia` | `false` |
| `lector.minutosSinSenal` | Por definir en la Fase 5 |
| `pagos.minutosRetraso` | `2` |
| `cierre.exigirObservacion` | `true` |
| `retencion.mesesPagos` | `12` |

Los límites se consultan con un único servicio, por ejemplo `puedeUsar(negocio, "sucursales")`. No escribas `if (plan === "pro")` en las pantallas.

**Precios iniciales, por validar con clientes:**

| Plan | S/ al mes | Sucursales | Cajas | Incluye |
|---|---|---|---|---|
| Básico | 20 | 1 | 2 | Pagos en vivo, voz e historial |
| Negocio | 40 | 3 | 6 | Básico + cierre de caja y reportes |
| A medida | Por acordar | Más de 3 | Más de 6 | Negocio + soporte prioritario |

Prueba gratis de 7 días y gracia de 5 días tras vencer. Al inicio el cobro es **manual**: el cliente paga y el superadmin lo registra. Una pasarela se evalúa después de los primeros clientes.

---

## 13. Fases

### Fase 0. Base
Repositorio, entornos local y de pruebas, CI, reglas de ESLint, migraciones y datos ficticios.
**Listo cuando:** un clon nuevo arranca siguiendo el README, y CI ejecuta tipos, lint y pruebas.

### Fase 1. Negocios, permisos e ingesta
Tablas base, RLS, intérprete de Yape, API y tiempo real privado. MacroDroid se usa como lector temporal.
**Listo cuando:** un Yape real se guarda una sola vez, y las pruebas demuestran que el negocio A no puede leer, escribir ni escuchar datos del negocio B.

MacroDroid no conserva un `eventoId` como lo hará la app. Usa para él un adaptador temporal separado, con la ventana de duplicados del prototipo: mismo pagador, monto y código en 2 minutos.

### Fase 2. Caja del vendedor
Vinculación por QR, lista en vivo, voz, estados de conexión y "Marcar como atendido".
**Hecho:** la cámara está permitida solo a nuestra web, con `camera=(self)`.
**Listo cuando:** funciona en Android, iPhone y PC, se recupera al perder internet y dos cajas no pueden atender el mismo pago.

### Fase 3. Panel del dueño
Registro, guía inicial, pagos, equipo, sucursales, dispositivos y configuración.
**Listo cuando:** una persona ajena al proyecto deja su negocio funcionando sin ayuda.

### Fase 4. Superadmin y suscripciones
Negocios, planes, cobros manuales, alertas, auditoría y acceso de soporte.
**Listo cuando:** se puede dar de alta, cobrar, suspender y reactivar un negocio sin tocar la base de datos.

### Fase 5. App lectora de Android
Kotlin, vinculación, filtro por app, cola local con Room, reintentos, señal y diagnóstico de permisos.

**Primero, una prueba técnica de 3 días** en Samsung, Xiaomi y otro equipo con Android 15 o superior:
- Pantalla bloqueada durante horas, ahorro de batería y reinicio.
- Texto completo del aviso, por el posible bloqueo de códigos en Android 15+.
- Frecuencia real de la señal. WorkManager no repite tareas periódicas en menos de 15 minutos, así que hay que decidir cómo detectar una desconexión pronto y fijar `lector.minutosSinSenal`.

La app filtra **en el celular**: solo envía avisos de las billeteras activadas que parezcan pagos recibidos. Los identificadores de paquete se confirman en un equipo real.

**Listo cuando:** registra 100 de 100 avisos en pruebas controladas, y los pagos recibidos sin internet llegan al volver la conexión, marcados con retraso.

### Fase 6. Cierre de caja
Turnos, movimientos, conteo, diferencia y reporte.
**Listo cuando:** los cálculos pasan pruebas con casos reales y un negocio cierra 7 días seguidos.

### Fase 7. Piloto y lanzamiento
Proyecto de Supabase de producción separado, dominio, copias de seguridad, monitoreo, legales y publicación en Google Play.
**Listo cuando:** 3 negocios lo usan 2 semanas, se detecta al menos el 99 % de los pagos comparado con el historial de Yape, y 2 de los 3 pagan.

Google exigirá verificación de desarrolladores en todo el mundo durante 2027, con inicio en enero. Crea y verifica la cuenta **desde ahora**, porque la revisión del acceso a notificaciones puede demorar.

---

## 14. Fuera de alcance por ahora

- Facturación electrónica SUNAT, inventario y punto de venta completo.
- Mover dinero, consultar saldos o entrar a cuentas bancarias.
- Lector para iPhone. Se investiga después con Atajos de iOS 27.
- Plin, hasta reunir textos reales por banco.
- Pasarela de pago, API para terceros y marca blanca.

---

## 15. Calidad y despliegue

### Pruebas obligatorias

- **Dominio:** intérpretes, dinero, turnos y cierres.
- **Base de datos:** RLS para cada tabla y rol, incluido el acceso entre negocios.
- **API:** credencial revocada, duplicados, reintentos, formato desconocido y límites.
- **Recorridos:** aviso → caja → atendido → cierre.

Casos mínimos del intérprete: monto entero, decimales, miles, código que empieza en cero, código ausente, nombre con tilde, promoción con "S/", pago **enviado** por el dueño y texto vacío.

### Entornos

| Entorno | Base de datos | Uso |
|---|---|---|
| Local | Supabase CLI | Desarrollo |
| Pruebas | Proyecto existente `validador-yape`, compartido con el prototipo | Web publicada, vistas previas y validación |
| Producción | Proyecto Supabase Pro separado, se crea en la Fase 7 | Clientes |

No se creará otro proyecto de pruebas por ahora. La web de pruebas está en https://veripago-amber.vercel.app.

Nunca conectes una vista previa a la base de producción. Tampoco copies datos reales a otros entornos.

### Variables de entorno

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=            # solo servidor
NEXT_PUBLIC_APP_URL=
SENTRY_DSN=
```

El repositorio incluye `.env.example` sin valores reales. La aplicación no arranca si falta una variable.

### Antes de cada publicación

1. CI en verde y migraciones probadas en el entorno de pruebas.
2. Migraciones compatibles con la versión anterior, para poder revertir la web.
3. Copia de seguridad verificada. Probar una restauración antes del primer cliente.
4. Prueba real de S/ 1 después de publicar.

### Alertas

- Lector sin señal durante el horario del negocio.
- Aumento de avisos no reconocidos: puede ser un cambio de formato de Yape.
- Errores o demoras en `/api/v1/avisos`.
- Objetivo inicial: 95 % de los pagos visibles en menos de 3 segundos con conexión estable.

---

## 16. Riesgos

| Riesgo | Respuesta |
|---|---|
| Yape cambia el texto del aviso | Formatos versionados, alerta y corrección sin actualizar la app |
| El celular cierra el lector | Diagnóstico, guía por marca y estado rojo en la caja |
| Google Play rechaza el permiso | Uso limitado, consentimiento claro y video demostrativo |
| Yape amplía o abarata su función de ayudantes | Diferenciarse por el cierre de caja y el uso con varias billeteras |
| Fuga entre negocios | RLS, claves compuestas y pruebas automáticas |
| Términos de uso de Yape y bancos | Revisión legal pendiente antes de vender |

---

## 17. Decisiones pendientes del dueño del proyecto

- [ ] Nombre comercial y dominio.
- [ ] Rubro para el piloto (propuesta: restaurantes pequeños).
- [ ] Precios finales.
- [ ] ¿El vendedor puede ver el total del día? Propuesta: no.
- [x] Un Yape por sucursal. Una misma cuenta no sirve a varias sucursales.
- [ ] Contratar Supabase Pro y Vercel Pro antes de cobrar.

---

## 18. Primer mensaje para el agente

> Lee `CONTEXTO_PROYECTO.md` completo. Resume en 10 líneas lo que entendiste y dime qué contradicciones o vacíos encuentras. Luego propón el plan de la Fase 0 con archivos, comandos y pruebas. No escribas código hasta que apruebe el plan.
