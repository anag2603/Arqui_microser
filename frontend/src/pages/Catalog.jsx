import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchProducts } from '../api/storeApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../hooks/useCart';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import ToyIllustration from '../components/ToyIllustration';
import '../styles/store.css';

const CATEGORIES = [
  'Todos',
  'Construcción',
  'Didácticos',
  'Vehículos',
  'Peluches',
  'Música',
  'STEM',
  'Juego de Rol',
];

const money = (value) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(value));

export default function Catalog() {
  const { isAuthenticated } = useAuth();
  const { cart, addItem } = useCart();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('Todos');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    fetchProducts({ category, q: search })
      .then((list) => {
        if (active) setProducts(list);
      })
      .catch(() => {
        if (active) setFeedback({ type: 'error', text: 'No se pudo cargar el catálogo.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, search]);

  function handleSearchChange(value) {
    setLoading(true);
    setSearch(value);
  }

  function handleCategoryChange(cat) {
    setLoading(true);
    setCategory(cat);
  }

  async function handleAdd(product) {
    if (!isAuthenticated) {
      navigate('/login', {
        state: { message: 'Inicia sesión para agregar juguetes a tu carrito' },
      });
      return;
    }

    setAddingId(product.id);
    setFeedback(null);
    try {
      await addItem(product.id, 1);
      setFeedback({
        type: 'success',
        text: `"${product.name}" se agregó a tu carrito.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'No se pudo agregar el juguete.',
      });
    } finally {
      setAddingId(null);
    }
  }

  return (
    <section className="store-shell">
      <div className="store-banner">
        <div className="store-banner-top">
          <div>
            <h1 className="store-title">Catálogo de Juguetes</h1>
            <p className="store-subtitle">
              Juguetes didácticos y creativos con carrito y pedidos protegidos por JWT y Redis.
            </p>
          </div>
          {isAuthenticated && (
            <Link to="/carrito" className="btn btn-primary" style={{ width: 'auto', marginTop: 0 }}>
              Ver carrito ({cart.totalItems})
            </Link>
          )}
        </div>

        <div className="store-controls">
          <input
            type="search"
            className="store-search"
            placeholder="Buscar bloques, tren magnético, peluche, xilófono..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            aria-label="Buscar juguetes"
          />

          <div className="category-pills" role="group" aria-label="Filtrar por categoría">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={category === cat ? 'pill-btn active' : 'pill-btn'}
                onClick={() => handleCategoryChange(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feedback && <Alert type={feedback.type}>{feedback.text}</Alert>}

      {loading ? (
        <Spinner text="Cargando juguetes..." />
      ) : products.length === 0 ? (
        <div className="card card-center">
          <p>No encontramos juguetes con ese filtro.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setLoading(true);
              setCategory('Todos');
              setSearch('');
            }}
          >
            Mostrar todos
          </button>
        </div>
      ) : (
        <div className="toy-grid">
          {products.map((toy) => (
            <article key={toy.id} className="toy-card">
              <div>
                <ToyIllustration icon={toy.icon} accent={toy.accent} />
                <div className="toy-badges">
                  <span className="badge badge-soft">{toy.category}</span>
                  <span className="badge badge-age">{toy.age_range}</span>
                </div>
                <h2 className="toy-name">{toy.name}</h2>
                <p className="toy-desc">{toy.description}</p>
              </div>

              <div className="toy-footer">
                <div className="toy-price-row">
                  <span className="toy-price">{money(toy.price)}</span>
                  <span className="toy-stock">
                    {toy.stock > 0 ? `${toy.stock} disponibles` : 'Agotado'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ minHeight: '44px', marginTop: 0 }}
                  disabled={toy.stock <= 0 || addingId === toy.id}
                  onClick={() => handleAdd(toy)}
                >
                  {addingId === toy.id
                    ? 'Agregando...'
                    : toy.stock <= 0
                      ? 'Sin stock'
                      : 'Agregar al carrito'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
