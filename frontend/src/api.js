const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '');
const tokenKey = 'novashop_access_token';
export const sessionExpired = 'novashop:session-expired';

export function getToken() {
  return sessionStorage.getItem(tokenKey) || localStorage.getItem(tokenKey);
}

export function saveToken(token) {
  sessionStorage.setItem(tokenKey, token);
  localStorage.removeItem(tokenKey);
}

export function clearToken() {
  sessionStorage.removeItem(tokenKey);
  localStorage.removeItem(tokenKey);
}

async function request(path, { method = 'GET', body, auth = false, signal } = {}) {
  const headers = { Accept: 'application/json' };
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(baseUrl + path, {
      method, headers, signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('No se pudo conectar con NovaShop. Comprueba la conexión y vuelve a intentar.');
  }

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error('La API devolvió una respuesta inesperada. Comprueba la URL del servicio.');
  }
  if (!response.ok) {
    if (auth && token && response.status === 401 && getToken() === token) {
      clearToken();
      window.dispatchEvent(new Event(sessionExpired));
    }
    const message = Array.isArray(data?.message) ? data.message.join(' · ') : data?.message;
    const error = new Error(message || `No se pudo completar la solicitud (HTTP ${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const api = {
  login: body => request('/auth/login', { method: 'POST', body }),
  register: body => request('/auth/register', { method: 'POST', body }),
  getProfile: signal => request('/auth/me', { auth: true, signal }),
  getProducts: signal => request('/products', { signal }),
  getProduct: (id, signal) => request(`/products/${id}`, { signal }),
  getCategories: signal => request('/categories', { signal }),
  getOrders: signal => request('/orders', { auth: true, signal }),
  createOrder: body => request('/orders', { method: 'POST', auth: true, body }),
  updateOrderStatus: (id, status) => request(`/orders/${id}/status`, {
    method: 'PATCH', auth: true, body: { status },
  }),
  saveProduct: (id, body) => request(id ? `/products/${id}` : '/products', {
    method: id ? 'PATCH' : 'POST', auth: true, body,
  }),
  saveCategory: (id, body) => request(id ? `/categories/${id}` : '/categories', {
    method: id ? 'PATCH' : 'POST', auth: true, body,
  }),
  removeProduct: id => request(`/products/${id}`, { method: 'DELETE', auth: true }),
  removeCategory: id => request(`/categories/${id}`, { method: 'DELETE', auth: true }),
};
