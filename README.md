# PLAYBOX — Tienda Online y Sistema de Autenticación (Microservicios)

Sistema distribuido de autenticación, control de sesiones y gestión de perfiles de usuario construido con arquitectura de microservicios en **Node.js (Express)**, **React (Vite + Nginx)**, **PostgreSQL**, **Redis** y **Docker Compose**.

En esta rama (`feat/jugueteria-demo`) se integra adicionalmente el microservicio de negocio **`store-service`** (catálogo de juguetes infantiles, carrito de compras y órdenes) para demostrar de forma práctica cómo el middleware compartido (`shared/authMiddleware.js`) protege servicios reales mediante **JWT** y **Redis**.

---

## Arquitectura y Servicios

| Servicio | Contenedor | Puerto | Descripción |
| :--- | :--- | :---: | :--- |
| **frontend** | `tienda-frontend` | `5173` | SPA en React servida con Nginx (inicio, catálogo, carrito, pedidos, login, registro y perfil). |
| **api-gateway** | `tienda-gateway` | `3000` | Punto de entrada único, CORS, sanitización de headers, validación JWT, enrutamiento y Swagger (`/docs`). |
| **auth-service** | `tienda-auth` | `3001` | Registro (`bcrypt`), login con rate limiting, firma/renovación de JWT y logout con lista negra. |
| **user-service** | `tienda-user` | `3002` | Gestión de perfiles (`/users/me`), creación interna (`/internal/users`) y caché en Redis. |
| **store-service** | `tienda-store` | `3003` | Catálogo público de juguetes (`/products`), carrito (`/cart`) y generación de pedidos (`/orders`). |
| **postgres** | `tienda-postgres` | `5432` | Bases de datos relacionales `auth_db`, `user_db` y `store_db`. |
| **redis** | `tienda-redis` | `6379` | Almacén en memoria para refresh tokens, lista negra de JWT, sesiones activas, rate limit y caché. |

---

## Cobertura de Requisitos Funcionales

* **RF1 — Registro de usuarios:** `POST /auth/register` valida formato y longitud, almacena contraseña con hash `bcrypt` en PostgreSQL y crea el perfil en `user-service` con rollback automático ante fallos.
* **RF2 y RF3 — Login y claims JWT:** `POST /auth/login` emite `accessToken` (corta duración) y `refreshToken` (larga duración) firmados con `HS256` incluyendo `userId`, `email`, `rol`, `jti`, `tokenType` y `exp`.
* **RF4 y RF5 — Refresh tokens en Redis:** Almacenamiento en Redis con TTL configurable (`JWT_REFRESH_TTL_SECONDS`) y renovación automática mediante `POST /auth/refresh`.
* **RF6 — Logout con lista negra:** `POST /auth/logout` registra el `jti` del token en lista negra en Redis por su tiempo restante de vida, revoca los refresh tokens y elimina la sesión activa.
* **RF7 — Middleware compartido:** `shared/authMiddleware.js` valida firma, tipo de token, lista negra y actividad de sesión en todas las rutas protegidas (`/users`, `/auth/logout`, `/cart` y `/orders`).
* **RF8 — Perfil de usuario autenticado:** `GET`, `PUT` y `PATCH /users/me` resuelven el usuario a partir de los headers validados por el gateway, apoyados con caché en Redis.
* **RF9 — Rate limiting en login:** `shared/redis/rateLimit.js` contabiliza intentos fallidos por correo en Redis y bloquea temporalmente (`429 Too Many Requests`).
* **RF10 — Expiración por inactividad:** Cada petición autenticada renueva el TTL de actividad en Redis (`SESSION_INACTIVITY_SECONDS`).

---

## Puesta en Marcha con Docker

1. **Clonar o cambiar a la rama de demostración:**
   ```bash
   git fetch origin
   git checkout feat/jugueteria-demo
   git pull origin feat/jugueteria-demo
   ```

2. **Configurar variables de entorno (`.env`):**
   ```bash
   [ -f .env ] || cp .env.example .env
   sed -i 's/^USE_MOCKS=.*/USE_MOCKS=false/' .env
   grep -q '^STORE_PORT=' .env || printf "\nSTORE_PORT=3003\nSTORE_DB=store_db\n" >> .env
   ```

3. **Asegurar la base `store_db` en PostgreSQL (si ya existía un volumen previo):**
   ```bash
   docker compose up -d postgres redis
   sleep 3
   PG_USER=$(grep '^POSTGRES_USER=' .env | cut -d '=' -f2 | tr -d '\r')
   docker exec tienda-postgres psql -U "$PG_USER" -tc "SELECT 1 FROM pg_database WHERE datname = 'store_db'" | grep -q 1 || \
     docker exec tienda-postgres psql -U "$PG_USER" -c "CREATE DATABASE store_db;"
   ```

4. **Construir y levantar los 7 contenedores:**
   ```bash
   docker compose up --build -d
   docker compose ps
   ```

5. **Accesos principales:**
   * **Aplicación Web (Frontend PLAYBOX):** `http://localhost:5173`
   * **API Gateway (Health):** `http://localhost:3000/health`
   * **Documentación OpenAPI / Swagger:** `http://localhost:3000/docs`

---

## Endpoints Principales (vía API Gateway `:3000`)

| Método | Ruta | Acceso | Descripción |
| :---: | :--- | :---: | :--- |
| `POST` | `/auth/register` | Público | Registra usuario y crea su perfil en `user-service`. |
| `POST` | `/auth/login` | Público | Devuelve `accessToken` y `refreshToken`. |
| `POST` | `/auth/refresh` | Público | Renueva el `accessToken` usando un `refreshToken` válido. |
| `POST` | `/auth/logout` | Bearer JWT | Invalida el token actual en Redis y cierra la sesión. |
| `GET` / `PATCH` / `PUT` | `/users/me` | Bearer JWT | Consulta o actualiza el perfil del usuario autenticado. |
| `GET` | `/products` | Público | Lista el catálogo de juguetes infantiles (soporta `?category=` y `?q=`). |
| `GET` / `POST` / `PATCH` / `DELETE` | `/cart` y `/cart/items` | Bearer JWT | Gestiona el carrito de compras del usuario autenticado. |
| `GET` / `POST` | `/orders` | Bearer JWT | Consulta historial de pedidos o confirma una compra descontando stock. |

---

## Pruebas y Calidad de Código

* **Formateo y linting (backend y frontend):**
  ```bash
  npm run format
  npm run lint
  npm --prefix frontend run lint
  ```
* **Pruebas unitarias (11 suites / 34 tests con Jest):**
  ```bash
  npm run test:unit
  ```
* **Pruebas de integración E2E (requiere contenedores levantados):**
  ```bash
  npm run test:e2e
  ```
* **Colección de Postman:** Importar `docs/postman_collection.json` en Postman para probar el flujo completo de autenticación y perfil.

---

## Equipo de Desarrollo

* **Ana:** Middleware de autenticación (`authMiddleware`), `user-service` y `api-gateway`.
* **Adalid:** Módulo JWT (`shared/jwt.js`), rate limiting y endpoints `/auth/register` y `/auth/login`.
* **Ricardo:** Cliente/módulos de Redis (`session`, `tokens`) y endpoints `/auth/refresh` y `/auth/logout`.
* **Elizabeth:** Cliente Axios con interceptores, contexto de autenticación y vistas de registro e inicio de sesión.
* **Estrella:** Enrutamiento protegido, barra de navegación, gestión de perfil y cierre de sesión.
* **Obed:** Infraestructura Docker/Nginx, PostgreSQL, OpenAPI/Postman, pruebas unitarias/E2E, microservicio `store-service` y vistas de juguetería PLAYBOX.