import { useState } from 'react';

export function RequestStatus({ resource, label }) {
  if (resource.loading) return <p role="status" className="request-status">{label}</p>;
  if (!resource.error) return null;
  return (
    <div role="alert" className="request-status request-error">
      <span>{resource.error}</span>
      <button type="button" className="detail-button" onClick={resource.reload}>Reintentar</button>
    </div>
  );
}

export function ProductImage({ src, alt }) {
  const [failedSrc, setFailedSrc] = useState('');
  return src && src !== failedSrc
    ? <img src={src} alt={alt} onError={() => setFailedSrc(src)} />
    : <span className="product-placeholder" role="img" aria-label={alt}>🛍</span>;
}
