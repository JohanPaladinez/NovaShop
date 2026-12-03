# NovaShop – Tienda Virtual

## 1. Descripción del proyecto

NovaShop es una aplicación web de comercio electrónico desarrollada para la asignatura Desarrollo de Aplicaciones Web. Su propósito es permitir que los usuarios consulten productos, realicen compras simuladas y puedan consultar sus pedidos.

La aplicación cuenta con dos perfiles independientes: administrador y cliente. Cada uno dispone de funcionalidades diferentes según sus responsabilidades dentro de la plataforma.

## 2. Tecnologías utilizadas

- **React 19:** desarrollo de la interfaz y gestión de los estados de la aplicación.
- **JavaScript:** programación de las funcionalidades.
- **Vite 8:** entorno de desarrollo y compilación.
- **HTML5:** estructura de la aplicación.
- **CSS3:** estilos y diseño adaptable.
- **npm:** instalación y administración de dependencias.

## 3. Perfiles de usuario

### Administrador

Puede:
- Iniciar sesión en el perfil administrativo.
- Consultar los pedidos registrados.
- Buscar y filtrar pedidos.
- Consultar los detalles de cada pedido.
- Actualizar los estados de las compras.

### Cliente

Puede:
- Iniciar sesión como cliente.
- Consultar el catálogo de productos.
- Buscar productos por nombre.
- Filtrar por categoría y rango de precios.
- Consultar los detalles de los productos.
- Agregar productos al carrito.
- Modificar cantidades.
- Registrar pedidos mediante el formulario de entrega.
- Consultar su propio historial de compras.

## 4. Cuentas de demostración

**Administrador**
- Correo: admin@novashop.com
- Contraseña: admin123

**Cliente**
- Correo: cliente@novashop.com
- Contraseña: cliente123

Estas cuentas se utilizan únicamente para las pruebas académicas de la aplicación.

## 5. Datos simulados y supuestos

Para demostrar el funcionamiento de NovaShop se utilizan datos de prueba:

- Catálogo inicial de 8 productos.
- Cuatro categorías: Tecnología, Hogar, Accesorios y Deporte.
- Precios, descuentos, calificaciones y existencias simuladas.
- Imágenes de referencia de productos.
- Pedidos generados mediante compras de demostración.
- Estados de pedidos: Pendiente, Confirmado, Enviado y Entregado.

Los pedidos se almacenan temporalmente en los estados de React. Por esta razón, se pierden al recargar completamente la aplicación.

Las compras no representan transacciones comerciales reales y no existe integración con pasarelas de pago.

## 6. Diseño adaptable

La interfaz está diseñada para utilizarse en diferentes tamaños de pantalla, incluyendo:

- Computadores de escritorio.
- Portátiles.
- Tabletas.
- Teléfonos celulares.

## 7. Instalación y ejecución

### Requisitos previos

- Node.js 20.19 o superior, o 22.12 o superior.
- npm.
- Visual Studio Code.

### Instalación

Clonar o descargar el proyecto y abrir la carpeta `novashop` en Visual Studio Code.

Abrir una terminal y ejecutar:

```bash
npm install
```

### Ejecutar en desarrollo

```bash
npm run dev
```

Abrir en el navegador la dirección local que proporciona Vite.

### Compilar el proyecto

```bash
npm run build
```

### Ejecutar la versión compilada

```bash
npm run preview
```

## 8. Estructura del proyecto

```text
novashop/
├── public/
├── src/
│   ├── assets/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

La lógica principal de la aplicación se encuentra concentrada en `App.jsx`, mientras que los estilos están organizados en `App.css` e `index.css`.

## 9. Alcance de la primera entrega

Esta primera versión corresponde al desarrollo del Frontend funcional de NovaShop. Utiliza información simulada para demostrar la navegación, los formularios, las búsquedas, los filtros, el carrito y la administración de pedidos.

La integración con una API REST propia y la persistencia en PostgreSQL corresponden a la siguiente etapa del proyecto.