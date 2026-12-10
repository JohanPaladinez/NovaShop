import { useEffect, useMemo, useRef, useState } from 'react';
import { api, clearToken, getToken, saveToken, sessionExpired } from './api';
import AuthForm from './AuthForm';
import AdminCatalog from './AdminCatalog';
import ProductDetails from './ProductDetails';
import { ProductImage, RequestStatus } from './Feedback';
import { useRemoteData } from './useRemoteData';
import './App.css';

const money = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const formatPrice = price => money.format(price);
const formatDate = date => new Date(date).toLocaleString('es-CO');
const statusNames = {
  PENDING: 'Pendiente', CONFIRMED: 'Confirmado', SHIPPED: 'Enviado',
  DELIVERED: 'Entregado', CANCELLED: 'Cancelado',
};
const nextStatuses = {
  PENDING: ['CONFIRMED', 'CANCELLED'], CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'], DELIVERED: [], CANCELLED: [],
};
const cartKey = userId => 'novashop_cart_' + userId;

async function loadCatalog(signal) {
  const [products, categories] = await Promise.all([api.getProducts(signal), api.getCategories(signal)]);
  return { products, categories };
}

function readCart(userId) {
  try {
    const lines = JSON.parse(sessionStorage.getItem(cartKey(userId)) || '[]');
    if (!Array.isArray(lines)) return [];
    return lines.filter(line => line && typeof line.id === 'string' &&
      Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 100).slice(0, 50);
  } catch {
    return [];
  }
}

function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(getToken()));
  const [message, setMessage] = useState('');
  const [restoreError, setRestoreError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    function expire() {
      setUser(null);
      setRestoreError('');
      setChecking(false);
      setMessage('Tu sesión venció. Inicia sesión para continuar.');
    }
    window.addEventListener(sessionExpired, expire);
    const token = getToken();
    if (token) {
      api.getProfile(controller.signal).then(
        result => {
          if (!controller.signal.aborted && getToken() === token) {
            saveToken(token);
            setUser(result.user);
          }
        },
        err => { if (!controller.signal.aborted && err.status !== 401) setRestoreError(err.message); },
      ).finally(() => { if (!controller.signal.aborted) setChecking(false); });
    }
    return () => {
      controller.abort();
      window.removeEventListener(sessionExpired, expire);
    };
  }, [attempt]);

  function logout() {
    if (user) sessionStorage.removeItem(cartKey(user.id));
    clearToken();
    setUser(null);
    setRestoreError('');
    setMessage('');
  }

  if (checking || restoreError) {
    return <main className="login-page"><section className="login-card">
      <h1>NovaShop</h1>
      {checking ? <p role="status">Verificando tu sesión…</p> : <>
        <p role="alert" className="login-error">{restoreError}</p>
        <button className="primary-button" onClick={() => {
          setChecking(true);
          setRestoreError('');
          setAttempt(n => n + 1);
        }}>Reintentar</button>
        <button className="detail-button auth-switch" onClick={logout}>Volver al inicio de sesión</button>
      </>}
    </section></main>;
  }
  if (!user) return <AuthForm message={message} onSession={({ user: account, accessToken }) => {
    saveToken(accessToken);
    setMessage('');
    setUser(account);
  }} />;
  return <Shop key={user.id} currentUser={user} handleLogout={logout} />;
}

function Shop({ currentUser, handleLogout }) {
  const isAdmin = currentUser.role === 'ADMIN';
  const isClient = currentUser.role === 'CLIENT';
  const catalog = useRemoteData(loadCatalog);
  const history = useRemoteData(api.getOrders);
  const products = catalog.data?.products;
  const categories = catalog.data?.categories ?? [];
  const orders = history.data ?? [];
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('featured');
  const [selectedId, setSelectedId] = useState(null);
  const [cartLines, setCartLines] = useState(() => readCart(currentUser.id));
  const [cartOpen, setCartOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [activePage, setActivePage] = useState(isAdmin ? 'admin' : 'store');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState('Todos');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    if (cartLines.length) sessionStorage.setItem(cartKey(currentUser.id), JSON.stringify(cartLines));
    else sessionStorage.removeItem(cartKey(currentUser.id));
  }, [cartLines, currentUser.id]);

  const byId = useMemo(() => new Map((products ?? []).map(p => [p.id, p])), [products]);
  const cart = cartLines.map(line => ({
    ...(byId.get(line.id) ?? { name: 'Producto no disponible', stock: 0, price: 0 }),
    ...line,
  }));
  const cartCount = cartLines.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const invalidCart = cart.some(item => item.quantity > item.stock);
  const canCheckout = isClient && cart.length > 0 && !catalog.loading && !catalog.error && !invalidCart;
  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es');
    const result = (products ?? []).filter(p =>
      p.name.toLocaleLowerCase('es').includes(term) &&
      (!category || p.categoryId === category) && p.price >= Number(minPrice) &&
      (maxPrice === '' || p.price <= Number(maxPrice)));
    if (sort === 'low') result.sort((a, b) => a.price - b.price);
    if (sort === 'high') result.sort((a, b) => b.price - a.price);
    if (sort === 'rating') result.sort((a, b) => b.rating - a.rating);
    return result;
  }, [products, search, category, minPrice, maxPrice, sort]);

  const totalSales = orders.reduce((sum, order) => sum + (order.status === 'CANCELLED' ? 0 : order.total), 0);
  const pendingOrders = orders.filter(o => o.status === 'PENDING').length;
  const confirmedOrders = orders.filter(o => o.status === 'CONFIRMED').length;
  const deliveredOrders = orders.filter(o => o.status === 'DELIVERED').length;
  const adminFilteredOrders = orders.filter(order => {
    const term = adminSearch.trim().toLowerCase();
    return (order.orderNumber.toLowerCase().includes(term) || order.customerName.toLowerCase().includes(term)) &&
      (adminStatusFilter === 'Todos' || order.status === adminStatusFilter);
  });

  function openPage(page) {
    setActivePage(page);
    setNotice('');
    if (page === 'store' || page === 'catalog-admin') catalog.reload();
    if (page === 'history' || page === 'admin') history.reload();
  }

  function addToCart(product) {
    if (!isClient || !product.stock) return;
    const quantity = cartLines.find(item => item.id === product.id)?.quantity ?? 0;
    if (quantity >= Math.min(100, product.stock)) {
      setSelectedId(null);
      setNotice('Alcanzaste la cantidad disponible de este producto.');
      return;
    }
    if (!quantity && cartLines.length >= 50) {
      setSelectedId(null);
      setNotice('Cada pedido admite hasta 50 productos distintos.');
      return;
    }
    setCartLines(lines => quantity
      ? lines.map(line => line.id === product.id ? { ...line, quantity: line.quantity + 1 } : line)
      : [...lines, { id: product.id, quantity: 1 }]);
    setSelectedId(null);
    setNotice(product.name + ' agregado al carrito.');
    if (byId.get(product.id)?.stock !== product.stock || byId.get(product.id)?.price !== product.price) catalog.reload();
  }

  function updateQuantity(id, amount) {
    const stock = byId.get(id)?.stock ?? 0;
    setCartLines(lines => lines.map(line => line.id === id
      ? { ...line, quantity: Math.max(1, Math.min(line.quantity + amount, stock || 1, 100)) }
      : line));
  }
  function removeFromCart(id) {
    setCartLines(lines => lines.filter(line => line.id !== id));
  }

  async function confirmOrder(event) {
    event.preventDefault();
    if (!canCheckout || submittingRef.current) return;
    const form = new FormData(event.currentTarget);
    const delivery = Object.fromEntries(['phone', 'city', 'address', 'notes'].map(key => [key, form.get(key).trim()]));
    if (!delivery.phone || !delivery.city || !delivery.address) {
      setCheckoutError('Completa el teléfono, la ciudad y la dirección de entrega.');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setCheckoutError('');
    try {
      const { order } = await api.createOrder({
        ...delivery, items: cartLines.map(({ id, quantity }) => ({ productId: id, quantity })),
      });
      setConfirmedOrder(order);
      setCartLines([]);
      setCheckoutOpen(false);
      setCartOpen(false);
      history.reload();
      catalog.reload();
    } catch (err) {
      setCheckoutError(err.status ? err.message :
        err.message + ' Consulta Mis pedidos antes de volver a confirmar la compra.');
      if (err.status === 409 || err.status === 400) catalog.reload();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function updateOrderStatus(id, status) {
    if (!isAdmin || updating) return;
    setUpdating(id);
    setStatusError('');
    try {
      await api.updateOrderStatus(id, status);
      history.reload();
      if (status === 'CANCELLED') catalog.reload();
    } catch (err) {
      setStatusError(err.message);
      history.reload();
    } finally {
      setUpdating(null);
    }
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

            {isClient && (
              <>
                <button onClick={() => openPage('store')}>
                  Tienda
                </button>

                <button onClick={() => openPage('history')}>
                  Mis pedidos ({history.data ? orders.length : '…'})
                </button>
              </>
            )}

            {isAdmin && <>
              <button onClick={() => openPage('admin')}>Administración</button>
              <button onClick={() => openPage('catalog-admin')}>Gestionar catálogo</button>
            </>}

          </nav>

          <div className="header-actions">

            {isClient && (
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

            {!catalog.loading && !catalog.error && <span className="results-count">
              {filteredProducts.length} productos encontrados
            </span>}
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
              <button className={`category-button ${category === '' ? 'active' : ''}`} onClick={() => setCategory('')}>Todos</button>
              {categories.map(item => (
                <button key={item.id} className={`category-button ${category === item.id ? 'active' : ''}`}
                  onClick={() => setCategory(item.id)}>{item.name}</button>
              ))}
            </div>

            <div className="price-range-filter">

              <label>
                Precio mínimo
                <input
                  type="number"
                  min="0" step="0.01" max={maxPrice || undefined} placeholder="0"
                  value={minPrice}
                  onChange={e => setMinPrice(e.target.value === '' ? '' :
                    Math.max(0, Math.min(Number(e.target.value), maxPrice === '' ? Infinity : Number(maxPrice))))}
                />
              </label>

              <label>
                Precio máximo
                <input
                  type="number"
                  min={minPrice || 0} step="0.01" placeholder="Sin límite"
                  value={maxPrice}
                  onChange={e => setMaxPrice(e.target.value === '' ? '' : Math.max(Number(minPrice), Number(e.target.value)))}
                />
              </label>

            </div>
            <label className="catalog-sort">Ordenar por
              <select className="admin-status-select" value={sort} onChange={e => setSort(e.target.value)}>
                <option value="featured">Destacados</option><option value="low">Menor precio</option>
                <option value="high">Mayor precio</option><option value="rating">Calificación</option>
              </select>
            </label>
          </div>

          {/* MENSAJE */}
          {notice && (
            <div className="notice">
              <span>✓ {notice}</span>
              <button onClick={() => setNotice('')}>✕</button>
            </div>
          )}

          {/* PRODUCTOS */}
          <RequestStatus resource={catalog} label="Cargando productos y categorías…" />
          {!catalog.loading && !catalog.error && (filteredProducts.length > 0 ? (
            <div className="product-grid">

              {filteredProducts.map((product) => (
                <article className="product-card" key={product.id}>

                  <div
                    className="product-image"
                    onClick={() => setSelectedId(product.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(product.id);
                      }
                    }}
                  >
                    <ProductImage src={product.image} alt={product.name} />

                    {product.oldPrice > product.price && (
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

                      {product.oldPrice > product.price && (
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
                        onClick={() => setSelectedId(product.id)}
                      >
                        Ver detalle
                      </button>

                      {isClient && <button
                        className="add-button"
                        aria-label={`Agregar ${product.name} al carrito`}
                        disabled={product.stock === 0}
                        onClick={() => addToCart(product)}
                      >
                        +
                      </button>}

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
                    setCategory('');
                    setMaxPrice('');
                    setMinPrice('');
                }}
              >
                Limpiar filtros
              </button>
            </div>
          ))}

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
                <strong>{confirmedOrder.orderNumber}</strong>
              </div>

              <div>
                <span>Fecha del pedido</span>
                <strong>{formatDate(confirmedOrder.createdAt)}</strong>
              </div>

              <div>
                <span>Estado</span>
                <strong className="pending-status">
                  {statusNames[confirmedOrder.status]}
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
              Proyecto académico · Sin cobro en línea
            </small>

          </section>

        </div>
      )}


      {/* HISTORIAL DE PEDIDOS */}
{isClient && activePage === 'history' && (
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
              onClick={() => openPage('store')}
            >
              ← Volver a la tienda
            </button>
          </div>

    <RequestStatus resource={history} label="Cargando tus pedidos…" />
    {!history.loading && !history.error && (orders.length === 0 ? (
            <div className="history-empty">
              <span>📦</span>
              <h2>Aún no tienes pedidos</h2>
              <p>
                Cuando realices una compra,
                aparecerá aquí su información.
              </p>

              <button
                className="primary-button"
                onClick={() => openPage('store')}
              >
                Explorar productos
              </button>
            </div>

          ) : (

            <div className="customer-orders">

        {orders.map(order => (

                <article
                  className="customer-order-card"
                  key={order.id}
                >

                  <div className="customer-order-top">

                    <div>
                      <span>Número de pedido</span>
                      <strong>{order.orderNumber}</strong>
                    </div>

                    <span className="order-status">
                      {statusNames[order.status]}
                    </span>

                  </div>

                  <div className="customer-order-meta">
                    <span>Fecha: {formatDate(order.createdAt)}</span>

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

                        <ProductImage
                          src={byId.get(item.productId)?.image}
                          alt={item.productName}
                        />

                        <div>
                          <strong>{item.productName}</strong>
                          <span>
                            Cantidad: {item.quantity}
                          </span>
                        </div>

                        <b>
                          {formatPrice(
                            item.unitPrice * item.quantity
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
                    <span>{order.customerName}</span>
                    <span>{order.city}</span>
                    <span>{order.address}</span>
                  </div>

                </article>

              ))}

            </div>

    ))}

        </section>
      )}



      {/* PANEL ADMINISTRATIVO */}
      {isAdmin && activePage === 'catalog-admin' && <AdminCatalog catalog={catalog} formatPrice={formatPrice} />}
      {isAdmin && activePage === 'admin' && (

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
              onClick={() => openPage('store')}
            >
              ← Volver a la tienda
            </button>

          </div>

          {/* INDICADORES */}

          <RequestStatus resource={history} label="Cargando pedidos…" />
          {!history.loading && !history.error && <div className="admin-stats">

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
              <small>Pedidos vigentes, sin cancelaciones</small>
            </article>

          </div>}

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
                {Object.entries(statusNames).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
              </select>

            </div>

            {/* LISTADO */}

            {statusError && <p role="alert" className="login-error">{statusError}</p>}
            {!history.loading && !history.error && (adminFilteredOrders.length === 0 ? (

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
                        <strong>{order.orderNumber}</strong>
                      </div>

                      <div>
                        <span>Cliente</span>
                        <strong>{order.customerName}</strong>
                      </div>

                      <div>
                        <span>Fecha</span>
                        <strong>{formatDate(order.createdAt)}</strong>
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
                          disabled={!!updating || !nextStatuses[order.status]?.length}
                          onChange={e =>
                            updateOrderStatus(
                              order.id,
                              e.target.value
                            )
                          }
                        >
                          {[order.status, ...(nextStatuses[order.status] || [])].map(code =>
                            <option key={code} value={code}>{statusNames[code]}</option> )}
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

                            <ProductImage
                              src={byId.get(item.productId)?.image}
                              alt={item.productName}
                            />

                            <div>
                              <strong>{item.productName}</strong>
                              <span>
                                Cantidad: {item.quantity}
                              </span>
                            </div>

                            <b>
                              {formatPrice(
                                item.unitPrice * item.quantity
                              )}
                            </b>

                          </div>

                        ))}

                        <h3>Información de entrega</h3>

                        <div className="admin-customer-data">

                          <p>
                            <strong>Nombre:</strong>
                            {' '}{order.customerName}
                          </p>

                          <p>
                            <strong>Correo:</strong>
                            {' '}{order.customerEmail}
                          </p>

                          <p>
                            <strong>Teléfono:</strong>
                            {' '}{order.phone}
                          </p>

                          <p>
                            <strong>Ciudad:</strong>
                            {' '}{order.city}
                          </p>

                          <p>
                            <strong>Dirección:</strong>
                            {' '}{order.address}
                          </p>

                          <p>
                            <strong>Observaciones:</strong>
                            {' '}{order.notes || 'Sin observaciones'}
                          </p>

                        </div>

                      </div>

                    )}

                  </article>

                ))}

              </div>

            ))}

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
      {selectedId && <ProductDetails key={selectedId} id={selectedId} canBuy={isClient}
        formatPrice={formatPrice} onClose={() => setSelectedId(null)} onAdd={addToCart} />}


      {/* FORMULARIO DE COMPRA */}
      {isClient && checkoutOpen && (
        <div
          className="modal-overlay"
          onClick={() => { if (!submitting) setCheckoutOpen(false); }}
        >
          <div
            className="checkout-modal" role="dialog" aria-modal="true" aria-label="Finalizar pedido"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="close-button checkout-close" aria-label="Cerrar compra" disabled={submitting}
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
                    type="text" name="name" value={currentUser.name} readOnly
                  />
                </label>

                <label>
                  Correo electrónico *
                  <input
                    type="email" name="email" value={currentUser.email} readOnly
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
                    name="city" autoComplete="address-level2" maxLength={100}
                    placeholder="Ciudad de entrega"
                    required
                  />
                </label>

                <label>
                  Dirección completa *
                  <input
                    type="text"
                    name="address" autoComplete="street-address" maxLength={250}
                    placeholder="Dirección de entrega"
                    required
                  />
                </label>

                <label>
                  Observaciones adicionales
                  <textarea
                    name="notes" maxLength={500}
                    placeholder="Indicaciones para la entrega (opcional)"
                    rows="3"
                  />
                </label>

                {checkoutError && <p className="login-error" role="alert">{checkoutError}</p>}
                <RequestStatus resource={catalog} label="Comprobando inventario…" />
                {invalidCart && !catalog.loading && !catalog.error && <p role="alert">Revisa las cantidades disponibles en el carrito.</p>}
                <button type="submit" className="primary-button confirm-order-button" disabled={submitting || !canCheckout}>
                  {submitting ? 'Registrando pedido…' : 'Confirmar pedido'}
                </button>

                <p className="form-disclaimer">
                  Compra académica sin cobro en línea.
                </p>

              </form>

              <div className="checkout-summary">

                <h3>Resumen de tu pedido</h3>

                {cart.map(item => (
                  <div className="checkout-item" key={item.id}>

                    <ProductImage src={item.image} alt={item.name} />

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

            <RequestStatus resource={catalog} label="Cargando inventario…" />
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

                      <ProductImage src={item.image} alt={item.name} />

                      <div className="cart-item-info">
                        <strong>{item.name}</strong>
                        <span>{formatPrice(item.price)}</span>
                        {item.quantity > item.stock && !catalog.loading && <span className="stock out-stock">Disponibles: {item.stock}</span>}

                        <div className="quantity-controls">
                          <button
                            aria-label={`Reducir cantidad de ${item.name}`} disabled={item.quantity <= 1}
                            onClick={() => updateQuantity(item.id, -1)}
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            aria-label={`Aumentar cantidad de ${item.name}`}
                            disabled={item.quantity >= Math.min(item.stock, 100)}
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
                    className="primary-button" disabled={!canCheckout}
                    onClick={() => {
                      setCheckoutError('');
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
