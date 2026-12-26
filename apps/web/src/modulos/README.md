# Módulos

Cada módulo tiene `dominio/`, `aplicacion/`, `infraestructura/`, `presentacion/` y un `index.ts` público.

| Capa | Puede usar |
|---|---|
| dominio | Su dominio y `compartido`. Ninguna librería externa |
| aplicacion | Su dominio. Sin Next.js, React ni Supabase |
| infraestructura | Su aplicación y su dominio |
| presentacion | Su aplicación y su dominio |

Un módulo usa otro solo por su `index.ts`. `composicion/` une los puertos con sus adaptadores.
ESLint aplica estas reglas y `pruebas/arquitectura` comprueba que funcionen.
