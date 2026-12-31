# Client Design Approval Portal

A full-stack web application for design teams to share work with clients, collect feedback, and manage approvals.

## Monorepo structure

```
├── portal/           Next.js reference build (working, deployed)
├── laravel-api/      Laravel 11 REST API (target backend)
├── node-realtime/    Node.js + Socket.IO relay (real-time notifications)
├── react-spa/        React + Vite SPA (target frontend)
├── ARCHITECTURE.md   System architecture document
└── DATABASE_DESIGN.md  Full MySQL schema + ER notes
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS |
| API | Laravel 11 + Sanctum |
| Database | MySQL 8 |
| Real-time | Node.js + Socket.IO |
| File storage | Cloudinary |
| Email | Resend via Laravel Notifications |

## Quick start (all services)

```bash
# 1 — Laravel API
cd laravel-api
composer install
cp .env.example .env && php artisan key:generate
php artisan migrate --seed
php artisan serve          # :8000

# 2 — Node.js realtime
cd node-realtime
npm install
cp .env.example .env       # set INTERNAL_SECRET + LARAVEL_API_URL
npm run dev                # :3001

# 3 — React SPA
cd react-spa
npm install
cp .env.example .env       # set VITE_API_URL + VITE_SOCKET_URL
npm run dev                # :5173
```

## Test accounts (after `php artisan migrate --seed`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@portal.dev | Admin@1234 |
| Designer | designer@portal.dev | Designer@1234 |
| Client | client@portal.dev | Client@1234 |

## Running tests

```bash
# Node.js (4 tests, no external deps)
cd node-realtime && npm test

# Laravel (requires PHP + MySQL or SQLite)
cd laravel-api && php artisan test

# React SPA — TypeScript check
cd react-spa && npx tsc --noEmit
```

## Docs

- [Architecture](ARCHITECTURE.md)
- [Database Design + ER diagram](DATABASE_DESIGN.md)
- [Laravel API README](laravel-api/README.md)
- [Node.js Service README](node-realtime/README.md)
- [React SPA README](react-spa/README.md)
