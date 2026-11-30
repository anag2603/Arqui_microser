import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { fetchOrders } from '../api/storeApi';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import '../styles/store.css';

const money = (value) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(value));

const formatDate = (iso) =>
  new Date(iso).toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

export default function Orders() {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchOrders()
      .then((list) => {
        if (active) setOrders(list);
      })
      .catch(() => {
        if (active) setError('No se pudo cargar tu historial de pedidos.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <Spinner text="Cargando tus pedidos..." />;
  }

  return (
    <section className="store-shell">
      <div className="store-banner">
        <div className="store-banner-top">
          <div>
            <h1 className="store-title">Mis Pedidos</h1>
            <p className="store-subtitle">
              Historial de compras asociadas a tu cuenta autenticada mediante JWT.
            </p>
          </div>
          <Link to="/catalogo" className="btn btn-primary" style={{ width: 'auto', marginTop: 0 }}>
            Seguir comprando
          </Link>
        </div>
      </div>

      {location.state?.message && <Alert type="success">{location.state.message}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      {orders.length === 0 ? (
        <div className="card card-center">
          <p className="muted">Aún no has realizado ningún pedido.</p>
          <div className="actions">
            <Link to="/catalogo" className="btn btn-primary">
              Ver catálogo de juguetes
            </Link>
          </div>
        </div>
      ) : (
        orders.map((order) => (
          <article key={order.id} className="order-card">
            <div className="order-header">
              <div>
                <div className="toy-name" style={{ marginBottom: '0.15rem' }}>
                  Pedido {order.folio}
                </div>
                <div className="muted" style={{ fontSize: '0.83rem' }}>
                  {formatDate(order.created_at)}
                </div>
              </div>
              <span className="badge badge-ok">{order.status}</span>
            </div>

            <ul className="order-items-list">
              {order.items.map((item, idx) => (
                <li key={`${order.id}-${item.product_id}-${idx}`}>
                  <span>
                    {item.quantity} × {item.product_name}
                  </span>
                  <span style={{ fontWeight: 600 }}>
                    {money(item.unit_price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="order-footer">
              <span className="muted" style={{ fontSize: '0.84rem' }}>
                {order.shipping_note}
              </span>
              <span style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--pb-navy)' }}>
                Total: {money(order.total)}
              </span>
            </div>
          </article>
        ))
      )}
    </section>
  );
}
