# Demostración de NovaShop

La grabación dura **01:12** y muestra una ejecución de la aplicación con PostgreSQL y cuentas ficticias. Los rótulos identifican las acciones y sus resultados. [Ver o descargar el video (MP4)](novashop-demo.mp4)

## Capítulos del video

| Tiempo | Acción | Resultado observable |
| --- | --- | --- |
| 00:03 | Acceso al sistema | El administrador ingresa con una cuenta de prueba. |
| 00:08 | Gestión de catálogo | El administrador crea una categoría y un producto con cuatro unidades. |
| 00:17 | Registro de cliente | El registro en la tienda crea una cuenta con rol CLIENT. |
| 00:22 | Catálogo y filtros | El cliente filtra por categoría, nombre y rango de precio. |
| 00:30 | Carrito | Se agregan dos unidades y el carrito conserva la cantidad tras recargar. |
| 00:36 | Datos de entrega | El cliente completa la entrega y revisa el total antes de confirmar. |
| 00:39 | Pedido registrado | La compra guarda dos unidades por $150.000. El inventario baja de cuatro a dos. |
| 00:43 | Mis pedidos | El cliente vuelve a consultar el mismo pedido con estado Pendiente. |
| 00:47 | Administración de pedidos | El administrador localiza el pedido, lo confirma y luego lo cancela. |
| 00:55 | Cancelación e inventario | PostgreSQL conserva el pedido cancelado y restituye las dos unidades. |
| 01:03 | Disponibilidad restaurada | El cliente vuelve al catálogo y ve cuatro unidades disponibles. |

## Cómo repetir la prueba

Usa una base vacía o de prueba y sigue la [instalación](../README.md#instalación-en-un-entorno-nuevo). Prepara un usuario ADMIN y registra un cliente desde la pantalla de acceso.

1. Ingresa como administrador. En **Gestionar catálogo**, crea una categoría y un artículo con **4** unidades y precio de **$75.000 COP**.
2. Ingresa como cliente. Filtra por la categoría y el nombre del artículo. Abre su detalle y agrega **2** unidades. Recarga la página con la sesión abierta y revisa el carrito.
3. Ingresa datos ficticios de entrega y confirma la compra. La confirmación muestra un número de pedido y un total de **$150.000 COP**. En **Mis pedidos** se ve el mismo pedido en **Pendiente** y el catálogo muestra **2** unidades disponibles.
4. Ingresa nuevamente como administrador, busca el número del pedido y cambia el estado de **Pendiente** a **Confirmado** y luego a **Cancelado**.
5. Regresa a la cuenta de cliente. Verifica **Cancelado** en el historial y **4** unidades disponibles en el catálogo.

## Verificaciones de la entrega

| Caso | Comprobación |
| --- | --- |
| Inicio y persistencia | El servicio de salud responde con PostgreSQL conectado. Las altas del catálogo y los pedidos quedan en su base. |
| Sesiones y permisos | Registro de cliente, ingreso y recuperación de sesión. La API rechaza una sesión inválida y una mutación administrativa realizada por CLIENT. |
| Historial por propietario | Un cliente consulta sus propios pedidos. El administrador puede consultar y gestionar todos los pedidos. |
| Total e inventario | Dos unidades de $75.000 dan $150.000. La compra descuenta dos unidades. Cancelar repone dos unidades una sola vez. |
| Compras concurrentes | Con existencias para una sola compra, una solicitud obtiene 201 y la otra 409. |
| Interfaz | Filtros por nombre, categoría y precio. El carrito sobrevive a una recarga de la misma pestaña. |

Los comandos de compilación y las suites del repositorio están en [Compilación y demostración](../README.md#compilación-y-demostración). La tabla anterior resume la comprobación funcional adicional sobre una instancia de prueba.
