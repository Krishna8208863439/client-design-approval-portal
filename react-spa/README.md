# React SPA — Design Approval Portal

Vite + React + TypeScript frontend. Calls the Laravel REST API for all data. Connects to the Node.js Socket.IO service for live notifications.

## Requirements
- Node.js 18+

## Setup

```bash
npm install
cp .env.example .env
# Set VITE_API_URL and VITE_SOCKET_URL in .env
npm run dev        # http://localhost:5173
```

## Build for production
```bash
npm run build      # outputs to dist/
```

## Environment variables

| Variable | Description |
|---|---|
| `VITE_API_URL` | Laravel API base URL (e.g. http://localhost:8000) |
| `VITE_SOCKET_URL` | Node.js Socket.IO URL (e.g. http://localhost:3001) |

## Project structure

```
src/
├── api/          # Axios wrappers for each Laravel endpoint
├── components/
│   └── layout/   # Navbar, Sidebar, DashboardLayout
├── hooks/        # useSocket — Socket.IO connection hook
├── lib/          # Utilities (cn, formatDate, statusColor…)
├── pages/
│   ├── auth/     # Login, Register
│   ├── dashboard/ # Dashboard, Notifications, Profile, Users
│   ├── projects/ # Projects list, Project detail
│   └── designs/  # Design detail (approval, comments, revisions)
├── store/        # Zustand auth store
└── types/        # Shared TypeScript types
```
