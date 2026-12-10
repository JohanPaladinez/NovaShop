import { useState } from 'react';
import { api } from './api';

export default function AuthForm({ onSession, message }) {
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const credentials = {
      email: form.get('email').trim().toLowerCase(),
      password: form.get('password'),
    };
    setBusy(true);
    setError('');
    try {
      if (registering && form.get('name').trim().length < 2) {
        throw new Error('Escribe un nombre de al menos dos caracteres.');
      }
      const session = registering
        ? await api.register({ ...credentials, name: form.get('name').trim() })
        : await api.login(credentials);
      onSession(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="store">
      <main className="login-page">
        <section className="login-card">
          <div className="brand login-brand">
            <span className="brand-icon">N</span>
            <span>Nova<span>Shop</span></span>
          </div>
          <span className="eyebrow">ACCESO A NOVASHOP</span>
          <h1>{registering ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
          <p>{registering ? 'Regístrate para comprar y consultar tus pedidos.' : 'Ingresa con tus credenciales para acceder a tu cuenta.'}</p>
          <form key={String(registering)} className="login-form" onSubmit={submit}>
            {registering && <label>Nombre completo
              <input name="name" autoComplete="name" required minLength={2} maxLength={100} />
            </label>}
            <label>Correo electrónico
              <input name="email" type="email" placeholder="Correo electrónico" autoComplete="username" required maxLength={254} />
            </label>
            <label>Contraseña
              <input name="password" type="password" placeholder={registering ? 'Mínimo 8 caracteres' : 'Contraseña'}
                autoComplete={registering ? 'new-password' : 'current-password'}
                minLength={registering ? 8 : 1} maxLength={72} required />
            </label>
            {(error || message) && <p className="login-error" role="alert">{error || message}</p>}
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? 'Procesando…' : registering ? 'Registrarme' : 'Ingresar'}
            </button>
          </form>
          <button className="detail-button auth-switch" type="button" disabled={busy}
            onClick={() => { setRegistering(!registering); setError(''); }}>
            {registering ? 'Volver al inicio de sesión' : 'Crear cuenta de cliente'}
          </button>
        </section>
      </main>
    </div>
  );
}
