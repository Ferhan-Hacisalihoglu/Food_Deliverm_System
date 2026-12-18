# Food Delivery System

A full-stack food delivery platform with separate services for authentication, restaurants, riders and media handling. Customers can browse restaurants, manage a cart and place orders. Sellers manage restaurants, menus and incoming orders. Riders accept and deliver orders. Admins handle complaints, users, roles and permissions.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6%20%7C%207-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?logo=redis&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-FF6600?logo=rabbitmq&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?logo=cloudinary&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)

## Screenshots

<table>
  <tr>
    <td><img src="docs/screenshots/01-login.png" alt="Login" /></td>
    <td><img src="docs/screenshots/02-home.png" alt="Home" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/03-restaurant-menu.png" alt="Restaurant menu" /></td>
    <td><img src="docs/screenshots/04-cart.png" alt="Cart" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/05-orders.png" alt="Orders" /></td>
    <td><img src="docs/screenshots/06-seller-dashboard.png" alt="Seller dashboard" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/07-seller-menu.png" alt="Seller menu" /></td>
    <td><img src="docs/screenshots/08-admin-roles.png" alt="Admin roles" /></td>
  </tr>
</table>

## Features

- Email/password and Google authentication with JWT access and refresh tokens.
- Rotating refresh tokens, one-byte `tokenVersion` (0-255) and Redis-backed sessions.
- Role-based permissions on every service: `user`, `seller`, `rider`, `admin` and `role`.
- Permission-driven frontend routing and navigation (no role-name checks).
- Restaurant discovery with geolocation and a Redis cache for nearby results.
- Restaurant, menu, cart, address and order management.
- Seller order workflow: accept, prepare, ready for rider, cancel.
- Rider workflow: take order, pick up, deliver, cancel.
- Complaint reporting by customers and complaint review by admins.
- Admin panel split into Complaints, Users and Roles pages.
- Role editor with permission toggles; system roles cannot be deleted.
- Event-driven order flow with RabbitMQ queues, retry queues and dead-letter queues.
- Redis Streams consumer group for order events with horizontal worker scaling.
- JWT-protected media/upload service.
- Light and dark themes, responsive mobile layout, toast notifications.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router, Tailwind CSS, Leaflet |
| Backend | Node.js, Express 5, TypeScript, Mongoose 9 |
| Databases | MongoDB (Atlas), Redis |
| Messaging | RabbitMQ (`amqplib`), Redis Streams |
| Auth | JSON Web Tokens, bcryptjs, Google Identity |
| Tests | Vitest |

## Architecture

```text
frontend (Vite, port 5173)
  |  /api/auth        -> auth service        (port 5001)
  |  /api/restaurants -> restaurant service  (port 5003)
  |  /api/menu-items  -> restaurant service  (port 5003)
  |  /api/cart        -> restaurant service  (port 5003)
  |  /api/address     -> restaurant service  (port 5003)
  |  /api/orders      -> restaurant service  (port 5003)
  |  /api/rider       -> rider service       (port 5004)
  |  /api             -> auth + media        (ports 5001, 5002)
```

### Backend services

| Service | Port | Responsibility |
| --- | --- | --- |
| `backend/auth` | 5001 | Authentication, sessions, users, roles, complaints, admin actions |
| `backend/utils` | 5002 | File upload and protected media utilities |
| `backend/restaurant` | 5003 | Restaurants, menus, carts, addresses, orders, seller consumers |
| `backend/rider` | 5004 | Rider orders, delivery actions, order event worker |

### Messaging and caching

- **RabbitMQ**: payment, rider order and order lifecycle events. Each consumer has a retry queue (5 second delay, max 5 retries) and a dead-letter queue.
- **Redis Streams**: `order:events` stream with the `order-event-workers` consumer group, `XAUTOCLAIM` recovery and `order:events:dlq` dead-letter stream.
- **Redis cache**: nearby restaurant results are cached for 120 seconds and invalidated with a version key when a restaurant changes.
- **Redis sessions**: refresh sessions with a 7-day idle timeout and 30-day absolute timeout; sessions can be revoked per user.

## Project Structure

```text
Food_Delivery_System/
├─ backend/
│  ├─ auth/         # Auth, roles, complaints, admin API
│  ├─ restaurant/   # Restaurants, menus, orders, seller API
│  ├─ rider/        # Rider API and order event worker
│  └─ utils/        # Upload and media utilities
├─ frontend/        # React single-page application
├─ docs/screenshots/
├─ backendRunner.bat
├─ frontendRunner.bat
└─ README.md
```

## Requirements

- Node.js 20 or newer
- npm
- Docker (for Redis and RabbitMQ) or local Redis/RabbitMQ servers
- A MongoDB connection string

## Getting Started

### 1. Start Redis and RabbitMQ

```bash
docker run -d --name redis-container -p 127.0.0.1:6379:6379 -v redis-data:/data redis:7-alpine redis-server --appendonly yes

docker run -d --hostname rabbitmq-host --name rabbitmq-container -e RABBITMQ_DEFAULT_USER=admin -e RABBITMQ_DEFAULT_PASS=admin123 -p 5672:5672 -p 15672:15672 rabbitmq:3-management
```

### 2. Configure environment variables

Create a `.env` file in each backend service folder. Do not commit these files.

`backend/auth/.env`

```env
NODE_ENV=development
PORT=5001
MONGO_URI=your_mongodb_connection_string
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5001/api/auth/google/callback
APP_URL=http://localhost:5173
```

`backend/restaurant/.env`

```env
NODE_ENV=development
PORT=5003
MONGO_URI=your_mongodb_connection_string
AUTH_SERVICE_URL=http://localhost:5001
UTILS_SERVICE_URL=http://localhost:5002
RABBITMQ_URL=amqp://admin:admin123@localhost:5672
PAYMENT_QUEUE=payment-events
ORDER_QUEUE=rider-order-events
```

`backend/rider/.env`

```env
NODE_ENV=development
PORT=5004
MONGO_URI=your_mongodb_connection_string
AUTH_SERVICE_URL=http://localhost:5001
RABBITMQ_URL=amqp://admin:admin123@localhost:5672
ORDER_QUEUE=rider-order-events
```

`backend/utils/.env`

```env
NODE_ENV=development
PORT=5002
AUTH_SERVICE_URL=http://localhost:5001
```

Optional environment variables:

- `REDIS_URL` for every service that uses Redis (default: `redis://localhost:6379`).
- `RESTAURANT_RABBITMQ_URL` and `RIDER_RABBITMQ_URL` for per-service broker credentials. In production, RabbitMQ URLs that contain the `guest` user are rejected.

### 3. Install dependencies

```bash
cd backend/auth && npm install
cd ../utils && npm install
cd ../restaurant && npm install
cd ../rider && npm install
cd ../../frontend && npm install
```

### 4. Run the services

On Windows, run `backendRunner.bat` and `frontendRunner.bat`.

Manually, open one terminal per service:

```bash
cd backend/auth && npm run dev
cd backend/utils && npm run dev
cd backend/restaurant && npm run dev
cd backend/rider && npm run dev
cd frontend && npm run dev
```

Open the app at `http://127.0.0.1:5173`.

## API Overview

| Prefix | Service | Examples |
| --- | --- | --- |
| `/api/auth` | auth | register, login, refresh, logout, Google sign-in, password reset |
| `/api/users` | auth | current user profile |
| `/api/admin` | auth | list users, ban or unban users |
| `/api/roles` | auth | select role, add/update/remove roles |
| `/api/complaints` | auth | create complaint, list and archive complaints |
| `/api/restaurants` | restaurant | nearby, my, create, update, status, delete |
| `/api/menu-items` | restaurant | list, create, update, availability, delete |
| `/api/cart` | restaurant | get cart, add, increment, decrement, remove, clear |
| `/api/address` | restaurant | list, add, update, delete addresses |
| `/api/orders` | restaurant | place order, my orders, restaurant orders, status updates |
| `/api/rider` | rider | available orders, history, assign, pick up, deliver, cancel |
| `/api/upload` | utils | upload image (authenticated) |

## Permissions

| Permission | Grants access to |
| --- | --- |
| `user` | Home, restaurant menu, cart, addresses, orders, complaints |
| `seller` | Seller dashboard, menu management, seller orders |
| `rider` | Rider deliveries |
| `admin` | Admin complaints and users pages |
| `role` | Admin roles page and role management |

The frontend reads only the `permissions` array of the selected role. Page guards, navigation and admin tabs are shown based on permissions.

## Tests and Checks

```bash
cd backend/auth && npm test
cd backend/restaurant && npm test
cd backend/rider && npm test
cd frontend && npm run typecheck
cd frontend && npm run build
```

## Notes

- Payments are treated as always successful; orders are created with `paymentStatus: "paid"`.
- The `utils` service requires `AUTH_SERVICE_URL` to verify access tokens.
- Restaurant, rider and Redis connections recover automatically with retry logic.
- Messages that fail repeatedly are moved to dead-letter queues or streams instead of being lost.
