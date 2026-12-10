# API de NovaShop

El backend expone una API REST en NestJS. Prisma conserva los datos en PostgreSQL y las operaciones privadas se autentican con JWT. Las rutas y el contrato del pedido están en el [README principal](../README.md#api-rest).

## Arranque local

Los siguientes comandos se ejecutan desde `backend/` después de crear la base y configurar `.env` a partir de [`.env.example`](.env.example).

```sh
npm ci
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

Para crear el catálogo inicial y el primer administrador en una **base de demostración**, sigue los pasos del [README principal](../README.md#instalación-en-un-entorno-nuevo). Las variables `ADMIN_*` se usan al ejecutar `node prisma/create-admin.cjs`.

El prefijo habitual es `/api`. El punto de comprobación de PostgreSQL está en `GET /health/db`, fuera del prefijo. [Comprobar el servicio local](http://localhost:3000/health/db)

Si `DATABASE_URL` incluye caracteres reservados en el usuario o la contraseña, codifica esos componentes en la URL. Si cambias el puerto o el dominio del frontend, agrega su origen a `FRONTEND_ORIGINS` y ajusta `VITE_API_URL` en el frontend.

## Módulos y reglas

| Módulo | Responsabilidad |
| --- | --- |
| `auth` | Registro de clientes, ingreso, comprobación de identidad y control de roles. |
| `products` y `categories` | Consulta pública y gestión de catálogo con rol ADMIN. |
| `orders` | Creación de pedidos por clientes, consulta del propietario y administración de estados. |
| `prisma` y `health` | Conexión con PostgreSQL y verificación de disponibilidad. |

Crear un pedido valida el inventario y usa los precios de la base en una transacción. Una cancelación aceptada repone las existencias en la misma transacción que cambia el estado. El [esquema Prisma](prisma/schema.prisma) y las [migraciones](prisma/migrations/) describen el modelo y su instalación.

## Verificación

```sh
npm run lint
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

La prueba e2e de Jest comprueba el arranque de la aplicación contra una base accesible. La validación funcional de autenticación, catálogo, pedidos e inventario se describe en la [guía de demostración](../docs/demostracion.md).
