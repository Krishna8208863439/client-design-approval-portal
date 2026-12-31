# System Architecture — Client Design Approval Portal

## Target Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React (Vite or Next.js SPA mode) | UI rendering, routing, state, real-time events |
| API Server | Laravel 11 (REST API) | Auth, authorization, validation, all business logic, email, file uploads |
| Database | MySQL 8 | Persistent storage for all domain data |
| Real-time | Node.js + Socket.IO | Push notifications to connected browser clients only |
| File Storage | Cloudinary (or S3) | Design file CDN — called by Laravel, not React |
| Email | Laravel Notifications (Resend/SMTP) | Transactional email — approval, comments, revision events |

---

## Guiding Principle: Laravel owns the domain

The boundary rule is simple:

> **If it touches data, enforces rules, or sends side-effects → it lives in Laravel.**
> **If it pushes a message to an already-connected browser socket → it lives in Node.js.**

Node.js does **not**:
- Query MySQL
- Validate requests
- Send emails
- Manage auth tokens
- Duplicate any Laravel logic

Node.js **only**:
- Maintains persistent WebSocket connections via Socket.IO
- Receives a trusted internal event from Laravel (over a private HTTP POST or Redis Pub/Sub)
- Fans that event out to the correct authenticated socket room

---

## Component Responsibilities

### React (Frontend)

- SPA rendering — pages, layouts, navigation
- Calls Laravel REST API for all data reads and writes
- Authenticates via Laravel Sanctum (cookie-based SPA auth or Bearer token)
- Connects to Node.js Socket.IO server for live notification badge updates
- **Never** calls MySQL directly or duplicates validation logic

### Laravel REST API

**Authentication & Sessions**
- `POST /api/auth/register` — create user, hash password (bcrypt)
- `POST /api/auth/login` — issue Sanctum token / cookie
- `POST /api/auth/logout` — revoke token

**Authorization**
- Laravel Policies per model: `ProjectPolicy`, `DesignPolicy`, `CommentPolicy`
- Gate checks on every mutating endpoint
- Role enum: `ADMIN | DESIGNER | CLIENT` stored in `users.role`

**Validation**
- Form Request classes for every POST/PUT/PATCH endpoint
- Validation lives here, never in React or Node.js

**Business Logic**
- Project CRUD, client assignment
- Design upload (stream to Cloudinary, store URL + publicId in MySQL)
- Approval workflow: status transitions with guard rules (only assigned clients may approve/reject)
- Revision upload: increment version, archive previous fileUrl in `design_revisions`
- Comment creation
- Notification record creation + email dispatch (via Laravel Notifications)
- After persisting a notification, **fire an internal event to Node.js** (see below)

**Dashboard stats**
- Aggregation queries scoped by role

### Node.js + Socket.IO (Real-time layer)

**Single purpose: broadcast pre-computed notifications to browser sockets.**

Flow:
1. Laravel persists a `Notification` row in MySQL
2. Laravel POSTs `{ userId, title, message, type, link }` to `http://node-service/internal/notify`  
   (request is authenticated with a shared `INTERNAL_SECRET` header — never exposed to browsers)
3. Node.js looks up the Socket.IO room for `userId` and emits `notification` to that room
4. React receives the socket event and updates the unread badge / notification list without polling

Node.js does **not** write to MySQL. The notification record already exists — Node.js just delivers the push.

**Socket authentication**
- On connect, the browser sends its Sanctum Bearer token as a socket handshake query param
- Node.js verifies the token by calling `GET /api/auth/me` on Laravel (one call per connection, result cached for socket lifetime)
- On success, the socket is joined to room `user:{userId}`

### MySQL 8

Single database, owned entirely by Laravel migrations. Schema maps directly from the existing Prisma schema:

| Table | Key columns |
|---|---|
| `users` | id, name, email, password, role, timestamps |
| `projects` | id, name, description, status, designer_id, timestamps |
| `project_clients` | id, project_id, user_id |
| `designs` | id, title, description, file_url, file_type, public_id, version, status, project_id, timestamps |
| `design_revisions` | id, design_id, file_url, file_type, public_id, version, note, created_at |
| `comments` | id, content, design_id, author_id, timestamps |
| `notifications` | id, user_id, title, message, type, read, link, created_at |
| `personal_access_tokens` | Sanctum token table |

Node.js has **no** database connection.

---

## API Contract Summary (Laravel endpoints)

### Auth
| Method | URL | Actor |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Authenticated |
| GET | `/api/auth/me` | Authenticated (also used by Node.js token verify) |

### Projects
| Method | URL | Actor |
|---|---|---|
| GET | `/api/projects` | Admin / Designer / Client (scoped) |
| POST | `/api/projects` | Admin, Designer |
| GET | `/api/projects/{id}` | Authorized members |
| PATCH | `/api/projects/{id}` | Admin, Owner designer |
| DELETE | `/api/projects/{id}` | Admin |
| POST | `/api/projects/{id}/clients` | Admin, Owner designer |
| DELETE | `/api/projects/{id}/clients/{userId}` | Admin, Owner designer |

### Designs
| Method | URL | Actor |
|---|---|---|
| POST | `/api/designs` | Admin, Designer (multipart) |
| GET | `/api/designs/{id}` | Authorized project members |
| DELETE | `/api/designs/{id}` | Admin, Owner designer |
| PATCH | `/api/designs/{id}/status` | Admin, Assigned client |
| POST | `/api/designs/{id}/comments` | Authorized members |
| POST | `/api/designs/{id}/revision` | Admin, Owner designer |

### Notifications
| Method | URL | Actor |
|---|---|---|
| GET | `/api/notifications` | Authenticated user |
| PATCH | `/api/notifications/read-all` | Authenticated user |

### Internal (Node.js → Laravel, Laravel → Node.js)
| Method | URL | Auth |
|---|---|---|
| GET | `/api/auth/me` | Bearer token (Node.js verifying sockets) |
| POST | `http://node:3001/internal/notify` | INTERNAL_SECRET header (Laravel → Node.js) |

### Dashboard
| Method | URL | Actor |
|---|---|---|
| GET | `/api/dashboard/stats` | Authenticated (role-scoped) |

---

## Data Flow: Design Approval

```
Client browser                Laravel API              Node.js          Designer browser
      |                           |                       |                    |
      |-- PATCH /designs/{id}/status (APPROVED) -------->|                    |
      |                           |-- validate & authorize                     |
      |                           |-- UPDATE designs SET status='APPROVED'     |
      |                           |-- INSERT INTO notifications (designer)     |
      |                           |-- dispatch email (queued)                  |
      |                           |-- POST /internal/notify {userId, ...} --->|
      |<-- 200 OK                 |                       |-- emit('notification') --> designer socket
      |                           |                       |                    |-- badge updates live
```

---

## Data Flow: Socket Authentication

```
React app                      Node.js                  Laravel API
    |                             |                           |
    |-- io.connect(?token=xxx) -->|                           |
    |                             |-- GET /api/auth/me ------>|
    |                             |<-- { id, role, ... } -----|
    |                             |-- socket.join('user:123') |
    |<-- connected                |                           |
```

---

## Security Boundaries

| Concern | Enforced by |
|---|---|
| Password hashing | Laravel (bcrypt, cost 12) |
| Token issuance / revocation | Laravel Sanctum |
| Role-based access | Laravel Policies + Gates |
| Input validation | Laravel Form Requests |
| SQL injection | Laravel Eloquent (parameterized) |
| File type validation | Laravel (mime check before Cloudinary upload) |
| Node.js internal endpoint | `INTERNAL_SECRET` env var, not exposed to internet |
| Socket identity | Laravel token verification per connection |
| CORS | Laravel `cors.php` config — only allow React origin |

---

## Environment Variables

### Laravel `.env`
```env
APP_KEY=base64:...
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=design_portal
DB_USERNAME=portal_user
DB_PASSWORD=secret

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

RESEND_API_KEY=
MAIL_FROM_ADDRESS=noreply@yourdomain.com

NODE_NOTIFY_URL=http://localhost:3001/internal/notify
INTERNAL_SECRET=change-me-to-something-random-64-chars
```

### Node.js `.env`
```env
PORT=3001
LARAVEL_API_URL=http://localhost:8000
INTERNAL_SECRET=change-me-to-something-random-64-chars
```

### React `.env`
```env
VITE_API_URL=http://localhost:8000
VITE_SOCKET_URL=http://localhost:3001
```

---

## What stays in the current Next.js build

The existing Next.js portal (`portal/`) is fully working and production-build-verified. It currently handles auth, API, and UI in one process (the Next.js way). The architecture above is the **target migration path** when separating into Laravel + React + Node.js. No existing working code has been changed.

Migration path:
1. Scaffold Laravel API, run migrations matching the current Prisma schema
2. Replace Next.js API routes with Laravel equivalents one domain at a time (auth → projects → designs → notifications)
3. Convert Next.js pages to a React SPA (Vite) consuming Laravel endpoints
4. Add Node.js Socket.IO service last (it's additive, not a dependency for correctness)

---

## Assumptions

- Cloudinary file uploads are proxied through Laravel (not direct browser-to-Cloudinary) so the API secret never reaches the client
- Laravel queues (Redis or database driver) handle email dispatch asynchronously
- Node.js Socket.IO runs as a separate process/container — not embedded in Laravel
- React SPA is served from a CDN or Nginx static host; Laravel and Node.js are on separate origins with CORS configured
- MySQL 8+ for JSON column support and window functions if needed later
