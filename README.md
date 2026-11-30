# Tienda Online — Sistema de Autenticación y Usuarios (Microservicios)

Sistema distribuido de autenticación, control de sesiones y gestión de perfiles de usuario construido con arquitectura de microservicios en **Node.js (Express)**, **React (Vite + Nginx)**, **PostgreSQL**, **Redis** y **Docker Compose**.

## Arquitectura y Servicios

| Servicio | Contenedor | Puerto | Descripción |
| :--- | :--- | :---: | :--- |
| **frontend** | `tienda-frontend` | `5173` | SPA en React servida con Nginx (registro, login, perfil y manejo de sesión). |
| **api-gateway** | `tienda-gateway` | `3000` | Punto de entrada único, CORS, sanitización de headers, validación JWT, proxy y Swagger (`/docs`). |
| **auth-service** | `tienda-auth` | `3001` | Registro (`bcrypt`), login con rate limiting, firma/renovación de JWT y logout con lista negra. |
| **user-service** | `tienda-user` | `3002` | Gestión de perfiles (`/users/me`), creación interna (`/internal/users`) y caché en Redis. |
| **postgres** | `tienda-postgres` | `5432` | Base de datos relacional para credenciales y perfiles de usuario. |
| **redis** | `tienda-redis` | `6379` | Almacén en memoria para refresh tokens, lista negra de JWT, sesiones activas, rate limit y caché. |

## Cobertura de Requisitos Funcionales

* **RF1 — Registro de usuarios:** `POST /auth/register` valida formato y longitud, almacena contraseña con hash `bcrypt` en PostgreSQL y crea el perfil en `user-service` con rollback automático ante fallos.
* **RF2 y RF3 — Login y claims JWT:** `POST /auth/login` emite `accessToken` (corta duración) y `refreshToken` (larga duración) firmados con `HS256` incluyendo `userId`, `email`, `rol`, `jti`, `tokenType` y `exp`.
* **RF4 y RF5 — Refresh tokens en Redis:** Almacenamiento en Redis con TTL configurable (`JWT_REFRESH_TTL_SECONDS`) y renovación mediante `POST /auth/refresh`.
* **RF6 — Logout con lista negra:** `POST /auth/logout` registra el `jti` del token en lista negra en Redis por su tiempo restante de vida, revoca los refresh tokens y elimina la sesión.
* **RF7 — Middleware compartido:** `shared/authMiddleware.js` valida firma, tipo de token, lista negra y actividad de sesión en todas las rutas protegidas.
* **RF8 — Perfil de usuario autenticado:** `GET`, `PUT` y `PATCH /users/me` resuelven el usuario a partir de los headers validados por el gateway, apoyados con caché en Redis.
* **RF9 — Rate limiting en login:** `shared/redis/rateLimit.js` contabiliza intentos fallidos por correo en Redis y bloquea temporalmente (`429 Too Many Requests`).
* **RF10 — Expiración por inactividad:** Cada petición autenticada renueva el TTL de actividad en Redis (`SESSION_INACTIVITY_SECONDS`).

## Puesta en Marcha con Docker

1. **Configurar variables de entorno:**
   `cp .env.example .env` (mantener `USE_MOCKS=false` para ejecutar con PostgreSQL y Redis reales).
2. **Construir y levantar todos los contenedores:**
   `docker compose up --build -d`
3. **Accesos principales:**
   * **Frontend (React + Nginx):** `http://localhost:5173`
   * **API Gateway:** `http://localhost:3000/health`
   * **Swagger / OpenAPI:** `http://localhost:3000/docs`

## Pruebas y Calidad de Código

* **Formateo y linting:** `npm run format && npm run lint`
* **Pruebas unitarias (9 suites / 29 tests):** `npm run test:unit`
* **Pruebas de integración E2E (con Docker arriba):** `npm run test:e2e`
* **Postman:** Importar `docs/postman_collection.json` en Postman.

## Equipo de Desarrollo

* **Ana:** Middleware de autenticación (`authMiddleware`), `user-service` y `api-gateway`.
* **Adalid:** Módulo JWT (`shared/jwt.js`), rate limiting y endpoints `/auth/register` y `/auth/login`.
* **Ricardo:** Cliente/módulos de Redis (`session`, `tokens`) y endpoints `/auth/refresh` y `/auth/logout`.
* **Elizabeth:** Cliente Axios, contexto de autenticación y vistas de registro e inicio de sesión.
* **Estrella:** Enrutamiento protegido, barra de navegación, gestión de perfil y cierre de sesión.
* **Obed:** Infraestructura Docker/Nginx, PostgreSQL (`init.sql`), OpenAPI/Postman, pruebas unitarias/E2E y documentación.
