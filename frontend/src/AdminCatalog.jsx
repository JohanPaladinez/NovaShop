import { useState } from 'react';
import { api } from './api';
import { RequestStatus } from './Feedback';

function productFields(form) {
  const previousPrice = form.get('oldPrice');
  return {
    name: form.get('name').trim(), categoryId: form.get('categoryId'),
    price: Number(form.get('price')), oldPrice: previousPrice === '' ? null : Number(previousPrice),
    stock: Number(form.get('stock')), rating: Number(form.get('rating') || 0),
    description: form.get('description').trim(), imageUrl: form.get('imageUrl').trim() || null,
  };
}

function categoryFields(form) {
  return {
    name: form.get('name').trim(), slug: form.get('slug').trim(), description: form.get('description').trim(),
  };
}

export default function AdminCatalog({ catalog, formatPrice }) {
  const [kind, setKind] = useState('products');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isProduct = kind === 'products';
  const categories = catalog.data?.categories ?? [];
  const rows = catalog.data?.[kind] ?? [];

  function switchKind(value) {
    setKind(value);
    setEditing(null);
    setError('');
    setNotice('');
  }

  function edit(row = {}) {
    setEditing(row);
    setError('');
    setNotice('');
  }

  async function save(event) {
    event.preventDefault();
    if (busy || !editing) return;
    const form = new FormData(event.currentTarget);
    const data = isProduct ? productFields(form) : categoryFields(form);
    if (!data.name) {
      setError('Escribe un nombre.');
      return;
    }
    // Al editar se envían solo los campos modificados. Una edición del nombre
    // no debe reponer las unidades que otra persona acaba de comprar.
    const before = { ...editing, imageUrl: editing.image ?? null, description: editing.description ?? '' };
    const body = editing.id ? Object.fromEntries(Object.entries(data).filter(([key, value]) => value !== before[key])) : data;
    if (!Object.keys(body).length) {
      setEditing(null);
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (isProduct) await api.saveProduct(editing.id, body);
      else await api.saveCategory(editing.id, body);
      setEditing(null);
      setNotice(isProduct ? 'Producto guardado.' : 'Categoría guardada.');
      catalog.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(row) {
    const question = isProduct ? '¿Desactivar el producto' : '¿Eliminar la categoría';
    if (busy || !window.confirm(question + ' «' + row.name + '»?')) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (isProduct) await api.removeProduct(row.id);
      else await api.removeCategory(row.id);
      setNotice(isProduct ? 'Producto desactivado.' : 'Categoría eliminada.');
      catalog.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="management-page">
      <div className="management-heading">
        <div><span className="eyebrow">ADMINISTRACIÓN</span><h1>Gestión del catálogo</h1></div>
      </div>
      <div className="admin-orders-section">
        <div className="admin-toolbar catalog-toolbar">
          <button className="category-button" aria-pressed={isProduct} disabled={busy} onClick={() => switchKind('products')}>Productos</button>
          <button className="category-button" aria-pressed={!isProduct} disabled={busy} onClick={() => switchKind('categories')}>Categorías</button>
          <button className="primary-button" disabled={busy || catalog.loading || !!catalog.error || (isProduct && !categories.length)}
            onClick={() => edit()}>{isProduct ? 'Nuevo producto' : 'Nueva categoría'}</button>
        </div>
        <RequestStatus resource={catalog} label="Cargando catálogo…" />
        {error && <p role="alert" className="login-error">{error}</p>}
        {notice && <p role="status" className="notice">{notice}</p>}
        {editing && <form className="checkout-form catalog-editor" key={kind + (editing.id ?? 'new')} onSubmit={save}>
          <h2>{editing.id ? 'Editar' : 'Crear'} {isProduct ? 'producto' : 'categoría'}</h2>
          <label>Nombre<input name="name" defaultValue={editing.name} required maxLength={isProduct ? 120 : 80} /></label>
          {isProduct ? <>
            <label>Categoría<select className="admin-status-select" name="categoryId" defaultValue={editing.categoryId ?? ''} required>
              <option value="" disabled>Selecciona una categoría</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
            <label>Precio (COP)<input type="number" name="price" min="0" max="99999999.99" step="0.01" defaultValue={editing.price} required /></label>
            <label>Precio anterior (COP)<input type="number" name="oldPrice" min="0" max="99999999.99" step="0.01" defaultValue={editing.oldPrice ?? ''} /></label>
            <label>Existencias<input type="number" name="stock" min="0" max="2147483647" step="1" defaultValue={editing.stock ?? 0} required /></label>
            <label>Calificación<input type="number" name="rating" min="0" max="5" step="0.01" defaultValue={editing.rating ?? 0} /></label>
            <label>URL de imagen<input type="url" name="imageUrl" defaultValue={editing.image ?? ''} /></label>
          </> : <label>Identificador de categoría (slug)
            <input name="slug" defaultValue={editing.slug} maxLength={100} required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="ej. hogar-y-cocina" />
          </label>}
          <label>Descripción<textarea name="description" defaultValue={editing.description ?? ''} maxLength={isProduct ? undefined : 500} /></label>
          <div className="catalog-actions">
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
            <button className="detail-button" type="button" disabled={busy} onClick={() => { setEditing(null); setError(''); }}>Cancelar</button>
          </div>
        </form>}
        {!catalog.loading && !catalog.error && !editing && <>
          {!rows.length && <p className="history-empty">{isProduct ? 'Aún no hay productos activos.' : 'Aún no hay categorías.'}</p>}
          {rows.map(row => <article className="catalog-row" key={row.id}>
            <div><strong>{row.name}</strong><small>{isProduct
              ? row.category + ' · ' + formatPrice(row.price) + ' · ' + row.stock + ' unidades'
              : row.slug + ' · ' + row.productsCount + ' productos'}</small></div>
            <div className="catalog-actions">
              <button className="detail-button" disabled={busy} onClick={() => edit(row)}>Editar</button>
              <button className="detail-button" disabled={busy || (!isProduct && row.productsCount > 0)}
                title={!isProduct && row.productsCount ? 'La categoría tiene productos asociados.' : undefined}
                onClick={() => remove(row)}>{isProduct ? 'Desactivar' : 'Eliminar'}</button>
            </div>
          </article>)}
        </>}
      </div>
    </section>
  );
}
