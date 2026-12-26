# 003. Seguridad base

Fecha: 26/12/2026

| Riesgo | Medida |
|---|---|
| Subir una clave a Git | `.gitignore`, revisión antes de cada commit y otra en CI |
| Clave secreta en el navegador | Sin prefijo `NEXT_PUBLIC_`; el arranque rechaza una secreta puesta como pública |
| Tabla sin protección | Los permisos nacen cerrados y una prueba exige RLS |
| Código ajeno en la web | Política de contenido (CSP) con código único por visita |
| Web incrustada en otra página | `frame-ancestors 'none'` y `X-Frame-Options` |
| Dependencia vulnerable | `pnpm audit` en CI y versiones fijas |
| CI con permisos de más | Solo lectura y valores ficticios |
| Contraseñas débiles | Mínimo 12 caracteres con letras y números, y correo confirmado |

Las claves viven en `.env.local` o en el panel del servidor. En la base de datos solo se guarda el hash de las credenciales de dispositivos, nunca la credencial.

`supabase/config.jsonc` solo rige en local. Al crear cada proyecto en la nube hay que aplicar la misma configuración de Auth.

Para después: sesiones, RLS por negocio y límites de la API (Fase 1), CAPTCHA (Fase 2) y verificación en dos pasos del superadmin (Fase 4).
