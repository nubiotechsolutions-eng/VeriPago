# VeriPago

El dueño recibe un Yape y el vendedor ve el aviso en su pantalla, sin acceso a la cuenta. Los requisitos están en [CONTEXTO_PROYECTO.md](CONTEXTO_PROYECTO.md).

## Requisitos

- Node.js 24 y pnpm 12
- Docker Desktop abierto
- Google Chrome, para las pruebas de navegador

## Arrancar

```sh
pnpm install
pnpm db:start     # la primera vez descarga varias imágenes
pnpm entorno      # crea apps/web/.env.local con las claves locales
pnpm dev
```

Abre http://localhost:3000. El panel de la base local está en http://localhost:54323.

## Comprobar

| Comando | Qué revisa |
|---|---|
| `pnpm verificar` | Claves expuestas, tipos, lint y pruebas |
| `pnpm test:e2e` | Compila y abre la web en tamaño celular y PC |
| `pnpm test:db` | Permisos de la base. Requiere `pnpm db:start` |
| `pnpm test:integracion` | API, límites y tiempo real entre dos negocios, contra la base local |
| `pnpm test:caja` | Ingreso, vinculación por QR y caja en Android, iPhone y PC. Antes, una vez: `pnpm --filter web exec playwright install webkit` |
| `pnpm test:convivencia` | Que las migraciones no alteran el prototipo |
| `pnpm auditar` | Vulnerabilidades en dependencias |

`pnpm db:reset` borra la base **local** y aplica las migraciones desde cero. `pnpm db:stop` la apaga.

Tras cambiar una migración, ejecuta `pnpm db:reset` y `pnpm tipos:db`.

## Probar en local

1. `pnpm acceso` muestra el correo y una contraseña nueva del dueño de prueba.
2. Ingresa en http://localhost:3000/ingresar y pulsa **Vincular caja**.
3. **Abrir la caja en este equipo** abre la pantalla del vendedor.

## Probar un aviso

`pnpm dispositivo` crea la credencial de un celular de prueba en la base local. El uso con MacroDroid está en [docs/macrodroid.md](docs/macrodroid.md).

## Reglas

- Ninguna clave va en el código. Se usa `apps/web/.env.local`, que Git ignora.
- Todo cambio de base de datos va en `supabase/migrations`. Crea uno con `pnpm supabase migration new nombre`.
- Las capas y sus límites están en [apps/web/src/modulos](apps/web/src/modulos/README.md).
