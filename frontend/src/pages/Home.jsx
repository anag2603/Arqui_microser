import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="card card-center">
      <h1>Bienvenido a PLAYBOX</h1>
      <p className="muted">
        Juguetería didáctica respaldada por arquitectura de microservicios con JWT y Redis.
      </p>
      <div className="actions">
        <Link to="/catalogo" className="btn btn-primary">
          Explorar catálogo de juguetes
        </Link>
        {isAuthenticated ? (
          <Link to="/profile" className="btn btn-secondary">
            Ver mi perfil
          </Link>
        ) : (
          <Link to="/login" className="btn btn-secondary">
            Iniciar sesión
          </Link>
        )}
      </div>
    </section>
  );
}
