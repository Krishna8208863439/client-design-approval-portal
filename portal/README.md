# Client Design Approval Portal

A full-stack web application for design teams to share work with clients, collect feedback, and manage approvals — built with Next.js 14, Prisma, and Tailwind CSS.

---

## Features

| Feature | Description |
|---|---|
| Authentication | Email/password login via NextAuth.js (JWT sessions) |
| Role-based access | Admin, Designer, Client — each with scoped permissions |
| Project management | Create projects, assign designers and clients |
| Design uploads | Upload images and PDFs (Cloudinary CDN) |
| Approval workflow | Clients approve, reject, or request revisions |
| Comments | Threaded comments on each design |
| Version history | Designers upload revisions; previous versions preserved |
| Notifications | In-app notifications + email (Resend) on key events |
| Dashboard | Role-aware stats and recent activity |
| Admin panel | User management with role editing |

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **Database**: Prisma ORM + SQLite (dev) — swap to PostgreSQL for production
- **Auth**: NextAuth.js v5 (beta) with Credentials provider
- **File storage**: Cloudinary
- **Email**: Resend
- **Validation**: Zod

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Copy `.env` and fill in your credentials:
```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="your-secret-at-least-32-chars"
NEXTAUTH_URL="http://localhost:3000"

CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME="your_cloud_name"

RESEND_API_KEY="re_your_key"
EMAIL_FROM="noreply@yourdomain.com"
```

### 3. Set up database
```bash
npm run db:push     # create tables
npm run db:seed     # seed test accounts
```

### 4. Run dev server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

---

## Test Accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@portal.dev | Admin@1234 |
| Designer | designer@portal.dev | Designer@1234 |
| Client | client@portal.dev | Client@1234 |

---

## User Role Matrix

| Action | Admin | Designer | Client |
|---|:---:|:---:|:---:|
| View all projects | ✅ | ❌ own only | ❌ assigned only |
| Create project | ✅ | ✅ | ❌ |
| Upload design | ✅ | ✅ own projects | ❌ |
| Upload revision | ✅ | ✅ own projects | ❌ |
| Approve / reject | ✅ | ❌ | ✅ assigned |
| Request revision | ✅ | ❌ | ✅ assigned |
| Comment | ✅ | ✅ | ✅ |
| Manage clients | ✅ | ✅ own projects | ❌ |
| Manage users | ✅ | ❌ | ❌ |

---

## Project Structure

```
portal/
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Test data
├── src/
│   ├── app/
│   │   ├── api/          # REST API routes
│   │   │   ├── auth/     # Register + NextAuth handlers
│   │   │   ├── projects/ # Project CRUD + client management
│   │   │   ├── designs/  # Design upload, status, comments, revisions
│   │   │   ├── notifications/
│   │   │   └── users/
│   │   ├── dashboard/    # Protected app pages
│   │   │   ├── page.tsx  # Dashboard home
│   │   │   ├── projects/ # Project list + detail
│   │   │   ├── designs/  # Design detail (approval UI)
│   │   │   ├── notifications/
│   │   │   ├── profile/
│   │   │   └── users/    # Admin only
│   │   ├── login/
│   │   └── register/
│   ├── components/
│   │   ├── layout/       # Navbar, Sidebar
│   │   └── ui/           # Button, Input, Card, Modal, Badge, Toast
│   ├── lib/
│   │   ├── auth.ts       # NextAuth config
│   │   ├── prisma.ts     # Prisma singleton
│   │   ├── cloudinary.ts # File upload helper
│   │   ├── email.ts      # Resend email helpers
│   │   └── utils.ts      # cn(), formatDate, status colors
│   ├── middleware.ts      # Route protection
│   └── types/
│       └── next-auth.d.ts # Session type extensions
└── .env                  # Environment variables
```

---

## Available Scripts

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run db:push      # Sync schema to DB (no migration files)
npm run db:migrate   # Create named migration
npm run db:seed      # Seed test data
npm run db:studio    # Open Prisma Studio GUI
```

---

## Production Deployment Notes

1. **Switch to PostgreSQL**: Change `DATABASE_URL` to a Postgres connection string and update `provider = "postgresql"` in `prisma/schema.prisma` (enums can then be re-added).
2. **Set `NEXTAUTH_SECRET`** to a cryptographically random 32+ character string.
3. **Configure Cloudinary** with your real account credentials.
4. **Configure Resend** with a verified domain for outbound email.
5. Run `npx prisma migrate deploy` on first deploy.

---

## Assumptions Made

- Authentication is credentials-only (no OAuth providers); OAuth can be added to `src/lib/auth.ts`
- File storage uses Cloudinary; files up to 20 MB are supported
- SQLite is used for development; production should use PostgreSQL
- Email notifications are skipped if `RESEND_API_KEY` is not set (graceful fallback)
- Design files are images or PDFs; video support can be enabled via Cloudinary resource_type
