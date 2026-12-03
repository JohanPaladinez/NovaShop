
import { useEffect, useMemo, useState } from 'react';
import './App.css';

const initialProducts = [
  {
    id: 1,
    name: 'Audífonos inalámbricos',
    category: 'Tecnología',
    price: 129900,
    oldPrice: 159900,
    stock: 12,
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700',
    description: 'Audífonos modernos con sonido envolvente, diseño cómodo y conexión inalámbrica.'
  },
  {
    id: 2,
    name: 'Reloj inteligente',
    category: 'Tecnología',
    price: 189900,
    oldPrice: 229900,
    stock: 8,
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700',
    description: 'Reloj inteligente con diseño elegante para acompañarte en tus actividades diarias.'
  },
  {
    id: 3,
    name: 'Parlante portátil',
    category: 'Tecnología',
    price: 99900,
    oldPrice: null,
    stock: 15,
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=700',
    description: 'Parlante compacto y portátil, ideal para escuchar tu música favorita.'
  },
  {
    id: 4,
    name: 'Mochila urbana',
    category: 'Accesorios',
    price: 119900,
    oldPrice: null,
    stock: 10,
    rating: 4.6,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700',
    description: 'Mochila versátil con amplio espacio para transportar tus objetos personales.'
  },
  {
    id: 5,
    name: 'Tenis deportivos',
    category: 'Deporte',
    price: 199900,
    oldPrice: 249900,
    stock: 6,
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700',
    description: 'Calzado deportivo cómodo y ligero para tus entrenamientos y actividades.'
  },
  {
    id: 6,
    name: 'Lámpara decorativa',
    category: 'Hogar',
    price: 89900,
    oldPrice: null,
    stock: 9,
    rating: 4.5,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700',
    description: 'Lámpara de diseño contemporáneo para darle un toque especial a tus espacios.'
  },
  {
    id: 7,
    name: 'Gafas de sol',
    category: 'Accesorios',
    price: 79900,
    oldPrice: 99900,
    stock: 0,
    rating: 4.6,
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700',
    description: 'Gafas de sol con diseño moderno para complementar tu estilo.'
  },
  {
    id: 8,
    name: 'Cafetera de diseño',
    category: 'Hogar',
    price: 159900,
    oldPrice: null,
    stock: 5,
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=700',
    description: 'Una opción práctica para disfrutar de una buena taza de café en casa.'
  }
];

const categories = [
  'Todos',
  'Tecnología',
  'Hogar',
  'Accesorios',
  'Deporte'
];

// ==========================================
// BASE DE DATOS SIMULADA
// ==========================================

let mockDatabaseProducts = initialProducts.map(
  product => ({ ...product })
);

let mockDatabaseOrders = [];


// SIMULACIÓN DEL TIEMPO DE RESPUESTA

const apiDelay = (milliseconds = 500) =>
  new Promise(resolve => setTimeout(resolve, milliseconds));


// ==========================================
// API REST SIMULADA
// ==========================================

const mockApi = {

  // GET: CONSULTAR PRODUCTOS
  async getProducts() {

    console.group('GET /api/products');

    console.log('Solicitud:', {
      method: 'GET',
      url: '/api/products'
    });

    await apiDelay();

    const response = {
      status: 200,
      message: 'Productos consultados correctamente',
      data: mockDatabaseProducts.map(
        product => ({ ...product })
      )
    };

    console.log('Respuesta:', response);

    console.groupEnd();

    return response;
  },


  // GET: CONSULTAR PEDIDOS
  async getOrders() {

    console.group('GET /api/orders');

    console.log('Solicitud:', {
      method: 'GET',
      url: '/api/orders'
    });

    await apiDelay();

    const response = {
      status: 200,
      message: 'Pedidos consultados correctamente',
      data: mockDatabaseOrders.map(
        order => ({ ...order })
      )
    };

    console.log('Respuesta:', response);

    console.groupEnd();

    return response;
  }

};

const demoUsers = [
  {
    id: 'admin-1',
    name: 'Administrador NovaShop',
    email: 'admin@novashop.com',
    password: 'admin123',
    role: 'admin'
  },
  {
    id: 'client-1',
    name: 'Cliente Demo',
    email: 'cliente@novashop.com',
    password: 'cliente123',
    role: 'client'
  }
];

const formatPrice = (price) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  }).format(price);

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(500000);
  const [sort, setSort] = useState('featured');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [products, setProducts] = useState(initialProducts);
  const [orders, setOrders] = useState([]);
  const [activePage, setActivePage] = useState('store');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState('Todos');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // ==========================================
  // CARGA INICIAL DE DATOS DESDE LA API
  // ==========================================

  useEffect(() => {

    async function loadInitialData() {

      try {

        // CONSULTAR PRODUCTOS
        const productsResponse = await mockApi.getProducts();

        setProducts(productsResponse.data);


        // CONSULTAR PEDIDOS
        const ordersResponse = await mockApi.getOrders();

        setOrders(ordersResponse.data);

      } catch (error) {

        console.error(
          'Error al cargar los datos:',
          error
        );

      }

    }

    loadInitialData();

  }, []);

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        category === 'Todos' || product.category === category;

      const matchesPrice =
        product.price >= minPrice &&
        product.price <= maxPrice;

      return matchesSearch && matchesCategory && matchesPrice;
    });

    if (sort === 'low') {
      result = [...result].sort((a, b) => a.price - b.price);
    }

    if (sort === 'high') {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    if (sort === 'rating') {
      result = [...result].sort((a, b) => b.rating - a.rating);
    }

    return result;
  }, [products, search, category, minPrice, maxPrice, sort]);

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const totalSales = orders.reduce(
    (total, order) => total + order.total,
    0
  );


  const pendingOrders = orders.filter(
    order => order.status === 'Pendiente'
  ).length;

  const confirmedOrders = orders.filter(
    order => order.status === 'Confirmado'
  ).length;

  const deliveredOrders = orders.filter(
    order => order.status === 'Entregado'
  ).length;

  const adminFilteredOrders = orders.filter(order => {
    const searchText = adminSearch.toLowerCase();

    const matchesSearch =
      order.id.toLowerCase().includes(searchText) ||
      order.customer.name.toLowerCase().includes(searchText);

    const matchesStatus =
      adminStatusFilter === 'Todos' ||
      order.status === adminStatusFilter;

    return matchesSearch && matchesStatus;
  });

  // PEDIDOS DEL CLIENTE QUE INICIÓ SESIÓN
  const customerOrders = orders.filter(
    order => order.userId === currentUser?.id
  );

  function addToCart(product) {
    if (product.stock === 0) return;

    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item.id === product.id
      );

      if (existing) {
        if (existing.quantity >= product.stock) {
          return currentCart;
        }

        return currentCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...currentCart, { ...product, quantity: 1 }];
    });

    setNotice(`${product.name} agregado al carrito.`);
    setSelectedProduct(null);
  }

  function updateQuantity(id, amount) {
    setCart((currentCart) =>
      currentCart.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: Math.min(
                item.stock,
                Math.max(1, item.quantity + amount)
              )
            }
          : item
      )
    );
  }

  function removeFromCart(id) {
    setCart((currentCart) =>
      currentCart.filter((item) => item.id !== id)
    );
  }

  function confirmOrder(event) {
    event.preventDefault();

    if (cart.length === 0) return;

    const formData = new FormData(event.currentTarget);

    const newOrder = {
      id: `NS-${Date.now().toString().slice(-6)}`,

      userId: currentUser.id,

      date: new Date().toLocaleString('es-CO'),

      customer: {
        name: formData.get('name').trim(),
        email: formData.get('email').trim(),
        phone: formData.get('phone').trim(),
        city: formData.get('city').trim(),
        address: formData.get('address').trim(),
        notes: formData.get('notes').trim()
      },

      items: cart.map(item => ({ ...item })),

      total: cartTotal,

      status: 'Pendiente'
    };

    setOrders(current => [newOrder, ...current]);

    setCart([]);
    setCheckoutOpen(false);
    setCartOpen(false);

    setConfirmedOrder(newOrder);
  }

  function updateOrderStatus(orderId, newStatus) {
    setOrders(currentOrders =>
      currentOrders.map(order =>
        order.id === orderId
          ? { ...order, status: newStatus }
          : order
      )
    );
  }


  // INICIAR SESIÓN
  function handleLogin(event) {
    event.preventDefault();

    const normalizedEmail = loginEmail.trim().toLowerCase();

    const user = demoUsers.find(
      account =>
        account.email === normalizedEmail &&
        account.password === loginPassword
    );

    if (!user) {
      setLoginError('Correo o contraseña incorrectos.');
      return;
    }

    setCurrentUser({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    });

    setActivePage(
      user.role === 'admin' ? 'admin' : 'store'
    );

    setLoginError('');
  }

  // CERRAR SESIÓN
  function handleLogout() {
    setCurrentUser(null);
    setLoginEmail('');
    setLoginPassword('');
    setLoginError('');

    setActivePage('store');

    setCart([]);
    setCartOpen(false);
    setCheckoutOpen(false);
    setSelectedProduct(null);
    setConfirmedOrder(null);
  }

  // MOSTRAR LOGIN SI NO HAY USUARIO CONECTADO
  if (!currentUser) {
    return (
      <div className="store">
        <main className="login-page">

          <section className="login-card">

            <div className="brand login-brand">
              <span className="brand-icon">N</span>
              <span>Nova<span>Shop</span></span>
            </div>

            <span className="eyebrow">
              ACCESO A NOVASHOP
            </span>

            <h1>Iniciar sesión</h1>

            <p>
              Ingresa con tus credenciales para acceder
              a tu cuenta.
            </p>

            <form
              className="login-form"
              onSubmit={handleLogin}
            >

              <label>
                Correo electrónico

                <input
                  type="email"
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  placeholder="Correo electrónico"
                  autoComplete="username"
                  required
                />
              </label>

              <label>
                Contraseña

                <input
                  type="password"
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  placeholder="Contraseña"
                  autoComplete="current-password"
                  required
                />
              </label>

              {loginError && (
                <p className="login-error" role="alert">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="primary-button"
              >
                Ingresar
              </button>

            </form>

            <div className="login-demo-accounts">

              <strong>Cuentas de demostración</strong>

              <p>
                <b>Administrador:</b> admin@novashop.com
              </p>

              <p>
                <b>Contraseña:</b> admin123
              </p>

              <p>
                <b>Cliente:</b> cliente@novashop.com
              </p>

              <p>
                <b>Contraseña:</b> cliente123
              </p>

            </div>

            <small>
              Acceso simulado para proyecto académico.
            </small>

          </section>

        </main>
      </div>
    );
  }

  return (
    <div className="store">

      {/* ENCABEZADO */}
      <header className="header">
        <div className="header-content">

          <a href="#inicio" className="brand">
            <span className="brand-icon">N</span>
            <span>Nova<span>Shop</span></span>
          </a>

          <nav className="main-nav">

            {currentUser.role === 'client' && (
              <>
                <button onClick={() => setActivePage('store')}>
                  Tienda
                </button>

                <button onClick={() => setActivePage('history')}>
                  Mis pedidos ({customerOrders.length})
                </button>
              </>
            )}

            {currentUser.role === 'admin' && (
              <button onClick={() => setActivePage('admin')}>
                Administración
              </button>
            )}

          </nav>

          <div className="header-actions">

            {currentUser.role === 'client' && (
              <button
                className="cart-button"
                onClick={() => setCartOpen(true)}
              >
                <span>🛍</span>
                Mi carrito
                <span className="cart-count">{cartCount}</span>
              </button>
            )}

            <div className="user-session">

              <span className="user-name">
                {currentUser.name}
              </span>

              <button
                className="logout-button"
                onClick={handleLogout}
              >
                Cerrar sesión
              </button>

            </div>

          </div>

        </div>
      </header>

      {/* PORTADA */}
      {activePage === 'store' && (
      <main id="inicio">

        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">BIENVENIDO A NOVASHOP</span>

            <h1>
              Encuentra todo lo que
              <span> necesitas en un solo lugar.</span>
            </h1>

            <p>
              Descubre productos seleccionados para ti.
              Calidad, variedad y una experiencia de compra sencilla.
            </p>

            <a href="#catalogo" className="hero-button">
              Explorar productos →
            </a>
          </div>

          <div className="hero-decoration">
            <div className="hero-circle">
              <span>✦</span>
              <strong>Compra fácil.</strong>
              <strong>Compra mejor.</strong>
            </div>
          </div>
        </section>

        {/* BENEFICIOS */}
        <section className="benefits">
          <div className="benefit">
            <span>🚚</span>
            <div>
              <strong>Envíos disponibles</strong>
              <small>Consulta las opciones de entrega</small>
            </div>
          </div>

          <div className="benefit">
            <span>🔒</span>
            <div>
              <strong>Compra segura</strong>
              <small>Información de pedidos organizada</small>
            </div>
          </div>

          <div className="benefit">
            <span>⭐</span>
            <div>
              <strong>Productos destacados</strong>
              <small>Encuentra tus favoritos</small>
            </div>
          </div>
        </section>

        {/* CATÁLOGO */}
        <section className="catalog" id="catalogo">

          <div className="section-heading">
            <div>
              <span className="eyebrow">NUESTROS PRODUCTOS</span>
              <h2>Explora nuestro catálogo</h2>
              <p>Encuentra lo que buscas de manera fácil y rápida.</p>
            </div>

            <span className="results-count">
              {filteredProducts.length} productos encontrados
            </span>
          </div>

          {/* BUSCADOR */}
          <div className="search-box">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Buscar un producto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* FILTROS */}
          <div className="filters">

            <div className="category-filters">
              {categories.map((item) => (
                <button
                  key={item}
                  className={`category-button ${
                    category === item ? 'active' : ''
                  }`}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="price-range-filter">

              <label>
                Precio mínimo
                <input
                  type="number"
                  min="0"
                  max={maxPrice}
                  value={minPrice}
                  onChange={(e) =>
                    setMinPrice(Math.min(Number(e.target.value), maxPrice))
                  }
                />
              </label>

              <label>
                Precio máximo
                <input
                  type="number"
                  min={minPrice}
                  max="500000"
                  value={maxPrice}
                  onChange={(e) =>
                    setMaxPrice(Math.max(Number(e.target.value), minPrice))
                  }
                />
              </label>

            </div>
          </div>

          {/* MENSAJE */}
          {notice && (
            <div className="notice">
              <span>✓ {notice}</span>
              <button onClick={() => setNotice('')}>✕</button>
            </div>
          )}

          {/* PRODUCTOS */}
          {filteredProducts.length > 0 ? (
            <div className="product-grid">

              {filteredProducts.map((product) => (
                <article className="product-card" key={product.id}>

                  <div
                    className="product-image"
                    onClick={() => setSelectedProduct(product)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setSelectedProduct(product);
                      }
                    }}
                  >
                    <img src={product.image} alt={product.name} />

                    {product.oldPrice && (
                      <span className="discount-tag">
                        OFERTA
                      </span>
                    )}

                    {product.stock === 0 && (
                      <span className="sold-tag">
                        AGOTADO
                      </span>
                    )}
                  </div>

                  <div className="product-info">

                    <span className="product-category">
                      {product.category}
                    </span>

                    <h3>{product.name}</h3>

                    <div className="rating">
                      ★ {product.rating}
                    </div>

                    <div className="product-price">
                      <strong>{formatPrice(product.price)}</strong>

                      {product.oldPrice && (
                        <del>{formatPrice(product.oldPrice)}</del>
                      )}
                    </div>

                    <p className={`stock ${
                      product.stock === 0 ? 'out-stock' : ''
                    }`}>
                      {product.stock > 0
                        ? `${product.stock} unidades disponibles`
                        : 'Producto agotado'}
                    </p>

                    <div className="product-actions">

                      <button
                        className="detail-button"
                        onClick={() => setSelectedProduct(product)}
                      >
                        Ver detalle
                      </button>

                      <button
                        className="add-button"
                        disabled={product.stock === 0}
                        onClick={() => addToCart(product)}
                      >
                        +
                      </button>

                    </div>

                  </div>
                </article>
              ))}

            </div>
          ) : (
            <div className="empty-results">
              <span>🔎</span>
              <h3>No encontramos productos</h3>
              <p>Intenta cambiar la búsqueda o los filtros.</p>

              <button
                onClick={() => {
                  setSearch('');
                  setCategory('Todos');
                  setMaxPrice(500000);
                  setMinPrice(0);
                }}
              >
                Limpiar filtros
              </button>
            </div>
          )}

        </section>

      </main>
      )}


      {/* CONFIRMACIÓN DEL PEDIDO */}
      {confirmedOrder && (
        <div className="confirmation-overlay">

          <section className="confirmation-card">

            <div className="confirmation-icon">
              ✓
            </div>

            <span className="eyebrow">
              NOVASHOP
            </span>

            <h2>¡Pedido registrado!</h2>

            <p className="confirmation-message">
              Tu pedido se ha registrado correctamente.
              Gracias por comprar en NovaShop.
            </p>

            <div className="confirmation-details">

              <div>
                <span>Número de pedido</span>
                <strong>{confirmedOrder.id}</strong>
              </div>

              <div>
                <span>Fecha del pedido</span>
                <strong>{confirmedOrder.date}</strong>
              </div>

              <div>
                <span>Estado</span>
                <strong className="pending-status">
                  {confirmedOrder.status}
                </strong>
              </div>

              <div className="confirmation-total">
                <span>Total de la compra</span>
                <strong>
                  {formatPrice(confirmedOrder.total)}
                </strong>
              </div>

            </div>

            <button
              className="primary-button confirmation-button"
              onClick={() => setConfirmedOrder(null)}
            >
              Continuar navegando
            </button>

            <small>
              Proyecto académico · Confirmación simulada
            </small>

          </section>

        </div>
      )}


      {/* HISTORIAL DE PEDIDOS */}
      {activePage === 'history' && (
        <section className="management-page">

          <div className="management-heading">
            <div>
              <span className="eyebrow">AREA DEL CLIENTE</span>
              <h1>Mis pedidos</h1>
              <p>
                Consulta tus compras y revisa el estado
                de cada pedido.
              </p>
            </div>

            <button
              className="back-store-button"
              onClick={() => setActivePage('store')}
            >
              ← Volver a la tienda
            </button>
          </div>

          {customerOrders.length === 0 ? (
            <div className="history-empty">
              <span>📦</span>
              <h2>Aún no tienes pedidos</h2>
              <p>
                Cuando realices una compra,
                aparecerá aquí su información.
              </p>

              <button
                className="primary-button"
                onClick={() => setActivePage('store')}
              >
                Explorar productos
              </button>
            </div>

          ) : (

            <div className="customer-orders">

              {customerOrders.map(order => (

                <article
                  className="customer-order-card"
                  key={order.id}
                >

                  <div className="customer-order-top">

                    <div>
                      <span>Número de pedido</span>
                      <strong>{order.id}</strong>
                    </div>

                    <span className="order-status">
                      {order.status}
                    </span>

                  </div>

                  <div className="customer-order-meta">
                    <span>Fecha: {order.date}</span>

                    <span>
                      Artículos: {
                        order.items.reduce(
                          (total, item) => total + item.quantity,
                          0
                        )
                      }
                    </span>
                  </div>

                  <div className="customer-order-products">

                    {order.items.map(item => (

                      <div
                        className="customer-order-item"
                        key={item.id}
                      >

                        <img
                          src={item.image}
                          alt={item.name}
                        />

                        <div>
                          <strong>{item.name}</strong>
                          <span>
                            Cantidad: {item.quantity}
                          </span>
                        </div>

                        <b>
                          {formatPrice(
                            item.price * item.quantity
                          )}
                        </b>

                      </div>

                    ))}

                  </div>

                  <div className="customer-order-bottom">
                    <span>Total del pedido</span>
                    <strong>
                      {formatPrice(order.total)}
                    </strong>
                  </div>

                  <div className="customer-order-delivery">
                    <strong>Datos de entrega</strong>
                    <span>{order.customer.name}</span>
                    <span>{order.customer.city}</span>
                    <span>{order.customer.address}</span>
                  </div>

                </article>

              ))}

            </div>

          )}

        </section>
      )}



      {/* PANEL ADMINISTRATIVO */}
      {activePage === 'admin' && (

        <section className="management-page admin-page">

          <div className="management-heading">

            <div>
              <span className="eyebrow">
                PANEL DE CONTROL
              </span>

              <h1>Administración</h1>

              <p>
                Gestiona los pedidos y consulta la actividad de NovaShop.
              </p>
            </div>

            <button
              className="back-store-button"
              onClick={() => setActivePage('store')}
            >
              ← Volver a la tienda
            </button>

          </div>

          {/* INDICADORES */}

          <div className="admin-stats">

            <article className="admin-stat">
              <span>Total de pedidos</span>
              <strong>{orders.length}</strong>
              <small>Pedidos registrados</small>
            </article>

            <article className="admin-stat">
              <span>Pendientes</span>
              <strong>{pendingOrders}</strong>
              <small>Esperando gestión</small>
            </article>

            <article className="admin-stat">
              <span>Confirmados</span>
              <strong>{confirmedOrders}</strong>
              <small>Pedidos confirmados</small>
            </article>

            <article className="admin-stat">
              <span>Entregados</span>
              <strong>{deliveredOrders}</strong>
              <small>Pedidos completados</small>
            </article>

            <article className="admin-stat admin-sales">
              <span>Ventas registradas</span>
              <strong>{formatPrice(totalSales)}</strong>
              <small>Valor acumulado de pedidos</small>
            </article>

          </div>

          {/* GESTIÓN DE PEDIDOS */}

          <div className="admin-orders-section">

            <div className="admin-section-heading">
              <div>
                <h2>Gestión de pedidos</h2>
                <p>Consulta y administra las compras realizadas.</p>
              </div>
            </div>

            {/* BÚSQUEDA Y FILTROS */}

            <div className="admin-toolbar">

              <input
                type="search"
                placeholder="Buscar por pedido o cliente..."
                value={adminSearch}
                onChange={e => setAdminSearch(e.target.value)}
              />

              <select
                value={adminStatusFilter}
                onChange={e => setAdminStatusFilter(e.target.value)}
              >
                <option value="Todos">Todos los estados</option>
                <option value="Pendiente">Pendiente</option>
                <option value="Confirmado">Confirmado</option>
                <option value="Enviado">Enviado</option>
                <option value="Entregado">Entregado</option>
              </select>

            </div>

            {/* LISTADO */}

            {adminFilteredOrders.length === 0 ? (

              <div className="history-empty">
                <span>📦</span>
                <h2>No se encontraron pedidos</h2>
                <p>
                  No hay pedidos que coincidan con tu búsqueda.
                </p>
              </div>

            ) : (

              <div className="admin-orders-list">

                {adminFilteredOrders.map(order => (

                  <article
                    className="admin-order-card"
                    key={order.id}
                  >

                    <div className="admin-order-top">

                      <div>
                        <span>Número de pedido</span>
                        <strong>{order.id}</strong>
                      </div>

                      <div>
                        <span>Cliente</span>
                        <strong>{order.customer.name}</strong>
                      </div>

                      <div>
                        <span>Fecha</span>
                        <strong>{order.date}</strong>
                      </div>

                      <div>
                        <span>Total</span>
                        <strong>{formatPrice(order.total)}</strong>
                      </div>

                    </div>

                    <div className="admin-order-actions">

                      <label>
                        Estado del pedido

                        <select
                          className="admin-status-select"
                          value={order.status}
                          onChange={e =>
                            updateOrderStatus(
                              order.id,
                              e.target.value
                            )
                          }
                        >
                          <option value="Pendiente">Pendiente</option>
                          <option value="Confirmado">Confirmado</option>
                          <option value="Enviado">Enviado</option>
                          <option value="Entregado">Entregado</option>
                        </select>

                      </label>

                      <button
                        className="admin-detail-button"
                        onClick={() =>
                          setExpandedOrderId(
                            expandedOrderId === order.id
                              ? null
                              : order.id
                          )
                        }
                      >
                        {expandedOrderId === order.id
                          ? 'Ocultar detalles'
                          : 'Ver detalles'}
                      </button>

                    </div>

                    {/* DETALLES DEL PEDIDO */}

                    {expandedOrderId === order.id && (

                      <div className="admin-order-details">

                        <h3>Productos del pedido</h3>

                        {order.items.map(item => (

                          <div
                            className="admin-detail-item"
                            key={item.id}
                          >

                            <img
                              src={item.image}
                              alt={item.name}
                            />

                            <div>
                              <strong>{item.name}</strong>
                              <span>
                                Cantidad: {item.quantity}
                              </span>
                            </div>

                            <b>
                              {formatPrice(
                                item.price * item.quantity
                              )}
                            </b>

                          </div>

                        ))}

                        <h3>Información de entrega</h3>

                        <div className="admin-customer-data">

                          <p>
                            <strong>Nombre:</strong>
                            {' '}{order.customer.name}
                          </p>

                          <p>
                            <strong>Correo:</strong>
                            {' '}{order.customer.email}
                          </p>

                          <p>
                            <strong>Teléfono:</strong>
                            {' '}{order.customer.phone}
                          </p>

                          <p>
                            <strong>Ciudad:</strong>
                            {' '}{order.customer.city}
                          </p>

                          <p>
                            <strong>Dirección:</strong>
                            {' '}{order.customer.address}
                          </p>

                          <p>
                            <strong>Observaciones:</strong>
                            {' '}{order.customer.notes || 'Sin observaciones'}
                          </p>

                        </div>

                      </div>

                    )}

                  </article>

                ))}

              </div>

            )}

          </div>

        </section>

      )}

      {/* PIE DE PÁGINA */}
      <footer className="footer" id="nosotros">
        <a href="#inicio" className="brand footer-brand">
          <span className="brand-icon">N</span>
          <span>Nova<span>Shop</span></span>
        </a>

        <p>
          Tu tienda virtual de confianza.
          Productos para cada momento.
        </p>

        <small>© 2026 NovaShop. Proyecto académico.</small>
      </footer>

      {/* VENTANA DE DETALLES */}
      {selectedProduct && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="product-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-button"
              onClick={() => setSelectedProduct(null)}
            >
              ✕
            </button>

            <img
              src={selectedProduct.image}
              alt={selectedProduct.name}
            />

            <div className="modal-info">
              <span className="product-category">
                {selectedProduct.category}
              </span>

              <h2>{selectedProduct.name}</h2>

              <div className="rating">
                ★ {selectedProduct.rating}
              </div>

              <p>{selectedProduct.description}</p>

              <h3>{formatPrice(selectedProduct.price)}</h3>

              <p>
                Disponibilidad: {selectedProduct.stock > 0
                  ? `${selectedProduct.stock} unidades`
                  : 'Agotado'}
              </p>

              <button
                className="primary-button"
                disabled={selectedProduct.stock === 0}
                onClick={() => addToCart(selectedProduct)}
              >
                Agregar al carrito
              </button>
            </div>
          </div>
        </div>
      )}


      {/* FORMULARIO DE COMPRA */}
      {checkoutOpen && (
        <div
          className="modal-overlay"
          onClick={() => setCheckoutOpen(false)}
        >
          <div
            className="checkout-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="close-button checkout-close"
              onClick={() => setCheckoutOpen(false)}
            >
              ✕
            </button>

            <div className="checkout-heading">
              <span className="eyebrow">NOVASHOP</span>
              <h2>Finalizar pedido</h2>
              <p>Completa tus datos para registrar tu compra.</p>
            </div>

            <div className="checkout-layout">

              <form
                className="checkout-form"
                onSubmit={confirmOrder}
              >

                <h3>Datos del comprador</h3>

                <label>
                  Nombre completo *
                  <input
                    type="text"
                    name="name"
                    placeholder="Escribe tu nombre"
                    required
                    minLength="3"
                    maxLength="80"
                  />
                </label>

                <label>
                  Correo electrónico *
                  <input
                    type="email"
                    name="email"
                    placeholder="ejemplo@correo.com"
                    required
                  />
                </label>

                <label>
                  Teléfono *
                  <input
                    type="tel"
                    name="phone"
                    placeholder="Número de contacto"
                    required
                    minLength="7"
                    maxLength="15"
                  />
                </label>

                <h3>Datos de entrega</h3>

                <label>
                  Ciudad o municipio *
                  <input
                    type="text"
                    name="city"
                    placeholder="Ciudad de entrega"
                    required
                  />
                </label>

                <label>
                  Dirección completa *
                  <input
                    type="text"
                    name="address"
                    placeholder="Dirección de entrega"
                    required
                  />
                </label>

                <label>
                  Observaciones adicionales
                  <textarea
                    name="notes"
                    placeholder="Indicaciones para la entrega (opcional)"
                    rows="3"
                  />
                </label>

                <button
                  type="submit"
                  className="primary-button confirm-order-button"
                >
                  Confirmar pedido
                </button>

                <p className="form-disclaimer">
                  Este registro es una simulación académica.
                  No se realiza ningún cobro.
                </p>

              </form>

              <div className="checkout-summary">

                <h3>Resumen de tu pedido</h3>

                {cart.map(item => (
                  <div className="checkout-item" key={item.id}>

                    <img src={item.image} alt={item.name} />

                    <div>
                      <strong>{item.name}</strong>
                      <span>Cantidad: {item.quantity}</span>
                      <b>
                        {formatPrice(item.price * item.quantity)}
                      </b>
                    </div>

                  </div>
                ))}

                <div className="checkout-total">
                  <span>Subtotal</span>
                  <strong>{formatPrice(cartTotal)}</strong>
                </div>

                <p>
                  El costo de envío no está incluido.
                </p>

              </div>

            </div>
          </div>
        </div>
      )}


      {/* CARRITO */}
      {cartOpen && (
        <div
          className="drawer-overlay"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="cart-drawer"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="drawer-header">
              <h2>Mi carrito ({cartCount})</h2>

              <button
                className="close-button"
                onClick={() => setCartOpen(false)}
              >
                ✕
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <span>🛍</span>
                <h3>Tu carrito está vacío</h3>
                <p>Agrega productos para comenzar tu compra.</p>

                <button
                  className="primary-button"
                  onClick={() => setCartOpen(false)}
                >
                  Explorar productos
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">

                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>

                      <img src={item.image} alt={item.name} />

                      <div className="cart-item-info">
                        <strong>{item.name}</strong>
                        <span>{formatPrice(item.price)}</span>

                        <div className="quantity-controls">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            disabled={item.quantity >= item.stock}
                            onClick={() => updateQuantity(item.id, 1)}
                          >
                            +
                          </button>

                          <button
                            className="remove-button"
                            onClick={() => removeFromCart(item.id)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>

                    </div>
                  ))}

                </div>

                <div className="cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <strong>{formatPrice(cartTotal)}</strong>
                  </div>

                  <p>El envío se calculará posteriormente.</p>

                  <button
                    className="primary-button"
                    onClick={() => {
                      setCartOpen(false);
                      setCheckoutOpen(true);
                    }}
                  >
                    Continuar con la compra
                  </button>
                </div>
              </>
            )}

          </aside>
        </div>
      )}

    </div>
  );
}

export default App;
