# Node.js Realtime Service — Design Approval Portal

A minimal Socket.IO relay. Its only job is to push pre-computed notifications from Laravel to connected browser clients in real time.

**It has no database connection and contains no business logic.**

## Why Node.js and not Laravel WebSockets?

Laravel's built-in broadcasting requires either Pusher or a self-hosted `laravel-echo-server`. This service uses plain Socket.IO which has no paid dependencies and is simpler to self-host.

## Setup

```bash
npm install
cp .env.example .env
# Fill INTERNAL_SECRET with the same value as Laravel's INTERNAL_SECRET
npm run dev        # development with nodemon
npm start          # production
```

## Running tests

```bash
npm test
```

## How it works

1. Browser connects: `io.connect(SOCKET_URL, { auth: { token: '<sanctum-token>' } })`
2. Server calls `GET /api/auth/me` on Laravel to verify the token (once per connection)
3. Socket is joined to room `user:<id>`
4. When Laravel fires `POST /internal/notify` with `{ userId, title, message, type, link }`, the server emits a `notification` event to that room
5. React receives the event and updates the notification badge live

## Environment variables

| Variable | Description |
|---|---|
| `PORT` | Port to listen on (default 3001) |
| `LARAVEL_API_URL` | Base URL of the Laravel API for token verification |
| `INTERNAL_SECRET` | Shared secret — must match Laravel's `INTERNAL_SECRET` |
| `FRONTEND_URL` | Allowed CORS origin for socket connections |
