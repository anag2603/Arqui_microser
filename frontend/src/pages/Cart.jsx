import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import ToyIllustration from '../components/ToyIllustration';
import '../styles/store.css';

const money = (value) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(value));

export default function Cart() {
  const { cart, loadingCart, updateItem, removeItem, checkoutOrder } = useCart();
  const navigate = useNavigate();

  const [shippingNote, setShippingNote] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleQuantity(productId, nextQty) {
    setBusyId(productId);
    setError('');
    try {
      await updateItem(productId, nextQty);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo actualizar la cantidad.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(productId) {
    setBusyId(productId);
    setError('');
    try {
      await removeItem(productId);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo quitar el producto.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const order = await checkoutOrder(shippingNote);
      navigate('/pedidos', {
        state: {
          message: `Pedido ${order.folio} confirmado exitosamente. ¡Gracias por tu compra!`,
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo confirmar el pedido.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingCart) {
    return <Spinner text="Cargando tu carrito..." />;
  }

  if (cart.items.length === 0) {
    return (
      <section className="card card-center">
        <h1>Tu carrito está vacío</h1>
        <p className="muted">Explora nuestra juguetería y elige tus favoritos para armar tu pedido.</p>
        <div className="actions">
          <Link to="/catalogo" className="btn btn-primary">
            Explorar catálogo
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="store-shell">
      <div className="store-banner">
        <div className="store-banner-top">
          <div>
            <h1 className="store-title">Mi Carrito</h1>
            <p className="store-subtitle">
              Revisa tus juguetes seleccionados antes de generar tu orden de compra.
            </p>
          </div>
          <Link to="/catalogo" className="btn btn-secondary" style={{ width: 'auto', marginTop: 0 }}>
            Seguir viendo juguetes
          </Link>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="cart-layout">
        <div className="panel-box">
          {cart.items.map((item) => (
            <div key={item.product_id} className="cart-item">
              <div className="cart-item-info">
                <div className={`toy-art toy-art--sm toy-art--${item.accent}`}>
                  <ToyIllustration icon={item.icon} accent={item.accent} />
                </div>
                <div>
                  <div className="toy-name" style={{ fontSize: '0.98rem' }}>
                    {item.name}
                  </div>
                  <div className="muted" style={{ fontSize: '0.84rem' }}>
                    {money(item.unit_price)} c/u · {item.age_range}
                  </div>
                </div>
              </div>

              <div className="qty-controls">
                <button
                  type="button"
                  className="qty-btn"
                  disabled={busyId === item.product_id}
                  onClick={() => handleQuantity(item.product_id, item.quantity - 1)}
                  aria-label="Disminuir cantidad"
                >
                  −
                </button>
                <span className="qty-value">{item.quantity}</span>
                <button
                  type="button"
                  className="qty-btn"
                  disabled={busyId === item.product_id || item.quantity >= item.stock}
                  onClick={() => handleQuantity(item.product_id, item.quantity + 1)}
                  aria-label="Aumentar cantidad"
                >
                  +
                </button>
              </div>

              <div style={{ textAlign: 'right', minWidth: '95px' }}>
                <div style={{ fontWeight: 700, color: 'var(--pb-navy)' }}>
                  {money(item.subtotal)}
                </div>
                <button
                  type="button"
                  className="link-remove"
                  disabled={busyId === item.product_id}
                  onClick={() => handleRemove(item.product_id)}
                >
                  Quitar
                </button>
              </div>
            </div>
          ))}
        </div>

        <form className="panel-box" onSubmit={handleCheckout}>
          <h2 className="toy-name" style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>
            Resumen del pedido
          </h2>

          <div className="summary-row">
            <span>Juguetes ({cart.totalItems})</span>
            <span>{money(cart.total)}</span>
          </div>
          <div className="summary-row">
            <span>Envío estándar</span>
            <span style={{ color: 'var(--pb-success-text)', fontWeight: 600 }}>Gratis</span>
          </div>

          <div className="form-group" style={{ marginTop: '0.85rem' }}>
            <label htmlFor="shippingNote">Nota de entrega (opcional)</label>
            <input
              id="shippingNote"
              type="text"
              placeholder="Ej. Entregar por la tarde en recepción"
              value={shippingNote}
              onChange={(e) => setShippingNote(e.target.value)}
            />
          </div>

          <div className="summary-total">
            <span>Total</span>
            <span>{money(cart.total)}</span>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Confirmando pedido...' : 'Confirmar pedido'}
          </button>
        </form>
      </div>
    </section>
  );
}
