# NovaShop

NovaShop es una tienda académica con un catálogo, un carrito, un historial de compras y un panel de administración. React conserva el carrito de cada cliente en su pestaña. NestJS autentica las solicitudes mediante JWT y ejecuta las reglas de negocio. Prisma guarda usuarios, categorías, productos, pedidos y detalles en PostgreSQL. La compra registra un pedido sin efectuar un cobro.

## Estructura del repositorio

| Carpeta | Contenido |
| --- | --- |
| [`frontend/`](frontend/) | Interfaz React, recursos y configuración de Vite. |
| [`backend/`](backend/) | API NestJS, pruebas, modelo Prisma y migraciones de PostgreSQL. |
| [`docs/`](docs/) | Video y guía de demostración. |

## Video demostrativo

La grabación muestra la aplicación en ejecución con PostgreSQL y cuentas de prueba. Recorre el catálogo, el registro de cliente, el carrito, la compra, el historial y la cancelación desde el panel administrativo. [Ver o descargar el video (MP4)](docs/novashop-demo.mp4)

El recorrido incluye capítulos y datos para verificar el resultado de cada operación. [Guía de demostración](docs/demostracion.md)

## Ejecutar el proyecto existente

Se requieren Node.js 22.12 o superior, npm y una instancia de PostgreSQL accesible. `frontend/` y `backend/` tienen sus propios comandos y archivos de configuración. Si ambos ya tienen instaladas las dependencias y la base ya contiene los datos del proyecto, abre dos terminales desde la raíz del repositorio.

**Terminal del backend**

```sh
cd backend
npm run start:dev
```

**Terminal del frontend**

```sh
cd frontend
npm run dev -- --port 5173 --strictPort
```

Abre la tienda en [localhost:5173](http://localhost:5173). El endpoint de salud comprueba la conexión efectiva con PostgreSQL. [Comprobar la base de datos](http://localhost:3000/health/db)

### Instalación en un entorno nuevo

1. Clona el repositorio y crea una base vacía llamada `novashop` en PostgreSQL. Puedes hacerlo desde pgAdmin o con `CREATE DATABASE novashop;` en una sesión conectada como usuario con permiso de creación.
2. En `frontend/`, ejecuta `npm ci`. Si necesitas cambiar la URL de la API, copia [`frontend/.env.example`](frontend/.env.example) como `frontend/.env`.
3. En `backend/`, ejecuta `npm ci` y copia [`backend/.env.example`](backend/.env.example) como `backend/.env`. Completa `DATABASE_URL` y `JWT_SECRET`. Puedes generar una clave local con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
4. Desde `backend/`, ejecuta los siguientes comandos. El script de carga está pensado para una **base nueva de demostración**. Si encuentra sus artículos en una base existente, actualiza sus precios y existencias.

   ```sh
   npx prisma generate
   npx prisma migrate deploy
   node prisma/seed.cjs
   ```

5. Completa `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `backend/.env` y ejecuta `node prisma/create-admin.cjs` una vez. Las cuentas de cliente se crean desde **Crear cuenta de cliente**.
6. Inicia el backend y el frontend en terminales separadas con los comandos de la sección anterior. Abre la tienda después de confirmar que `/health/db` responde con `status: ok`.

| Ubicación | Variable | Uso |
| --- | --- | --- |
| `frontend/.env` | `VITE_API_URL` | URL pública de la API. En local se usa `http://localhost:3000/api`. Vite incorpora el valor al compilar. |
| `backend/.env` | `DATABASE_URL` | Cadena PostgreSQL de la instalación, con usuario, contraseña y base de datos. |
| `backend/.env` | `JWT_SECRET` | Clave privada usada por NestJS para firmar y verificar sesiones. |
| `backend/.env` | `PORT` | Puerto de la API, por defecto `3000`. |
| `backend/.env` | `FRONTEND_ORIGINS` | Opcional. Lista de orígenes permitidos, separados por comas. Por defecto se permiten localhost y 127.0.0.1 en los puertos 5173 y 4173. |
| `backend/.env`, para el script administrativo | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Identidad del primer administrador y contraseña privada de 12 caracteres como mínimo, hasta 72 bytes. |

## Perfiles y pantallas

| Perfil | Acciones |
| --- | --- |
| CLIENT | Registrarse, iniciar sesión, buscar por nombre, filtrar por categoría y precio, ordenar, ver detalles, ajustar el carrito, enviar los datos de entrega y consultar sus pedidos. |
| ADMIN | Gestionar productos y categorías, consultar los pedidos de todos los clientes, buscar, revisar los datos de entrega y actualizar los estados admitidos. |

La pestaña conserva el JWT y las cantidades del carrito al recargar. La sesión se verifica con `/auth/me`. Si hay un JWT válido guardado por la versión anterior, se recupera en la pestaña actual. Las pantallas de historial y administración consultan los pedidos de nuevo al abrirse. Cerrar sesión limpia el carrito de esa cuenta en la pestaña.

## Modelo relacional

```mermaid
erDiagram
    USERS ||--o{ ORDERS : realiza
    ORDERS ||--|{ ORDER_ITEMS : contiene
    PRODUCTS ||--o{ ORDER_ITEMS : identifica
    CATEGORIES ||--o{ PRODUCTS : agrupa
```

Las claves primarias son UUID. El correo de usuario, el nombre y el slug de categoría, y el número público de pedido son únicos. El detalle conserva nombre, cantidad y precio unitario de la compra. El modelo está en `backend/prisma/schema.prisma` y el SQL versionado en `backend/prisma/migrations/`.

## API REST

Las rutas de la tabla usan el prefijo `/api`. Los recursos privados reciben `Authorization: Bearer <token>`. Los identificadores de recursos son UUID. Las respuestas de registro e ingreso contienen `user` y `accessToken`.

| Método y ruta | Acceso | Entrada o resultado |
| --- | --- | --- |
| `POST /auth/register` | Público | Recibe `name`, `email`, `password`. Crea una cuenta CLIENT. |
| `POST /auth/login` | Público | Recibe `email`, `password`. |
| `GET /auth/me` | Autenticado | Devuelve el usuario de la sesión. |
| `GET /categories`, `GET /categories/:id` | Público | Listado o detalle con nombre, slug y número de productos asociados. |
| `POST /categories`, `PATCH /categories/:id` | ADMIN | Nombre, slug y descripción opcional. La edición recibe los campos modificados. |
| `DELETE /categories/:id` | ADMIN | Elimina una categoría vacía. Una categoría con productos devuelve 409. |
| `GET /products`, `GET /products/:id` | Público | Productos activos con categoría, precio, disponibilidad e imagen. |
| `POST /products`, `PATCH /products/:id` | ADMIN | Al crear se requieren `name`, `categoryId` y `price`. Admite `description`, `stock`, `oldPrice`, `rating`, `imageUrl` e `isActive`. |
| `DELETE /products/:id` | ADMIN | Desactiva el producto. Los detalles de pedidos existentes conservan su precio y nombre. |
| `POST /orders` | CLIENT | Registra el pedido y devuelve `{ message, order }`. |
| `GET /orders` | CLIENT o ADMIN | El cliente recibe sus pedidos. El administrador recibe todos. |
| `GET /orders/:id` | Propietario o ADMIN | Pedido, datos de entrega y artículos. |
| `PATCH /orders/:id/status` | ADMIN | Recibe `{ "status": "CONFIRMED" }` y devuelve el pedido actualizado. |

Para crear un pedido sustituye el identificador de ejemplo por el UUID de un producto activo obtenido del catálogo.

```json
{
  "phone": "3000000000",
  "city": "Popayán",
  "address": "Dirección de demostración",
  "notes": "Entregar en recepción",
  "items": [{ "productId": "<UUID del producto>", "quantity": 2 }]
}
```

El servidor obtiene la identidad del JWT y los precios de PostgreSQL. Una transacción registra los detalles, calcula el total y descuenta el inventario. Cada pedido admite hasta 50 productos distintos y entre 1 y 100 unidades de cada uno, según disponibilidad. Una cancelación válida repone las unidades una sola vez.

| Estado actual | Siguientes estados |
| --- | --- |
| Pendiente (`PENDING`) | Confirmado o cancelado |
| Confirmado (`CONFIRMED`) | Enviado o cancelado |
| Enviado (`SHIPPED`) | Entregado |
| Entregado o cancelado | Estado final |

Una validación fallida o una transición inválida devuelve 400. Una sesión inválida devuelve 401 y un rol sin permiso devuelve 403. Un recurso inexistente o un pedido de otro cliente devuelve 404. Las existencias insuficientes y los conflictos de unicidad devuelven 409.

## Compilación y demostración

En `frontend/` ejecuta `npm run lint` y `npm run build`. Para servir el frontend compilado desde esa carpeta, usa `npm run preview -- --port 4173 --strictPort`. En `backend/` ejecuta `npm run lint`, `npm run build`, `npm test -- --runInBand` y `npm run test:e2e -- --runInBand`. La suite e2e de Nest requiere la configuración de JWT y una base accesible. El backend compilado arranca con `npm run start:prod` desde esa carpeta.

Puedes demostrar la integración con este recorrido en una base de prueba.

1. Ingresa como administrador y crea una categoría con un producto de cuatro unidades. Anota su precio.
2. Registra un cliente, filtra por la categoría, abre el detalle y agrega dos unidades. Recarga la página y confirma el pedido con los datos de entrega.
3. Comprueba el número y el total en **Mis pedidos**. El total corresponde al doble del precio unitario y el catálogo muestra dos unidades restantes.
4. Ingresa con otro cliente y comprueba que su historial solo contiene compras de esa cuenta.
5. Regresa como administrador, busca el número del pedido, confirma y luego cancela. Al ingresar nuevamente como comprador se ve **Cancelado** y el catálogo vuelve a mostrar cuatro unidades.
