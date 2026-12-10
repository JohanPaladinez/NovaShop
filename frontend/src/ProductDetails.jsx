import { useCallback } from 'react';
import { api } from './api';
import { ProductImage, RequestStatus } from './Feedback';
import { useRemoteData } from './useRemoteData';

export default function ProductDetails({ id, canBuy, formatPrice, onClose, onAdd }) {
  const load = useCallback(signal => api.getProduct(id, signal), [id]);
  const resource = useRemoteData(load);
  const product = resource.data;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <section className="product-modal" role="dialog" aria-modal="true" aria-label="Detalle del producto"
        onClick={event => event.stopPropagation()}>
        <button className="close-button" aria-label="Cerrar detalle" onClick={onClose}>✕</button>
        <RequestStatus resource={resource} label="Cargando producto…" />
        {product && !resource.loading && !resource.error && <>
          <ProductImage src={product.image} alt={product.name} />
          <div className="modal-info">
            <span className="product-category">{product.category}</span>
            <h2>{product.name}</h2>
            <div className="rating">★ {product.rating}</div>
            <p>{product.description}</p>
            <h3>{formatPrice(product.price)}</h3>
            <p>Disponibilidad: {product.stock > 0 ? product.stock + ' unidades' : 'Agotado'}</p>
            {canBuy && <button className="primary-button" disabled={!product.stock} onClick={() => onAdd(product)}>
              Agregar al carrito
            </button>}
          </div>
        </>}
      </section>
    </div>
  );
}
