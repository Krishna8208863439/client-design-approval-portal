# Laravel API — Design Approval Portal

REST API built with Laravel 11 + Sanctum. Owns all authentication, authorisation, validation, business logic, file uploads and email.

## Requirements
- PHP 8.2+
- Composer 2+
- MySQL 8+

## Setup

```bash
# 1 — Install dependencies
composer install

# 2 — Configure environment
cp .env.example .env
php artisan key:generate

# 3 — Fill in .env (DB credentials, Cloudinary, Resend, Node URL)

# 4 — Run migrations + seed
php artisan migrate --seed

# 5 — Start dev server
php artisan serve          # listens on http://localhost:8000

# 6 — (Optional) start queue worker for emails
php artisan queue:work
```

## Test accounts after seeding
| Role | Email | Password |
|---|---|---|
| Admin | admin@portal.dev | Admin@1234 |
| Designer | designer@portal.dev | Designer@1234 |
| Client | client@portal.dev | Client@1234 |

## Running tests
```bash
php artisan test
# or
./vendor/bin/phpunit
```

## API base URL
`http://localhost:8000/api/v1`

Health check: `GET /api/v1/health`

All protected routes require `Authorization: Bearer <token>` header.

## Authentication Flow (React SPA + Sanctum)
1. Client submits credentials to `POST /api/v1/auth/login` (rate-limited: 10 req/min).
2. Laravel verifies password hash and `is_active` status, revokes prior tokens, and issues a Sanctum personal access token.
3. React SPA stores the token in memory/session and sends `Authorization: Bearer <token>` on subsequent requests.
4. `POST /api/v1/auth/logout` revokes the current token; `GET /api/v1/auth/me` returns the authenticated user with roles/permissions.
5. Password reset uses `POST /api/v1/auth/forgot-password` and `POST /api/v1/auth/reset-password` with single-use, 60-minute expiring tokens.

## Key endpoints
| Method | Path | Description |
|---|---|---|
| POST | /api/auth/register | Register |
| POST | /api/auth/login | Login → returns token |
| POST | /api/auth/logout | Logout |
| GET | /api/auth/me | Current user |
| GET | /api/projects | List projects (role-scoped) |
| POST | /api/projects | Create project |
| GET | /api/designs/{id} | Design detail |
| POST | /api/designs | Upload design |
| PATCH | /api/designs/{id}/status | Approve / Reject / Revision |
| POST | /api/designs/{id}/comments | Post comment |
| POST | /api/designs/{id}/revision | Upload revision |
| GET/POST | /api/designs/{id}/annotations | Annotations |
| GET | /api/notifications | Notifications |
| PATCH | /api/notifications/read-all | Mark all read |
| GET | /api/v1/dashboard/stats | Dashboard stats |
| GET/POST | /api/v1/clients | List (paginated/filtered) & create clients |
| GET/PATCH | /api/v1/clients/{id} | Client detail & update |
| POST | /api/v1/clients/{id}/deactivate | Safe client deactivation |
| GET | /api/v1/clients/{id}/projects | Paginated client project history |
| GET | /api/v1/clients/{id}/approval-summary | Client approval status counts |
| GET/POST | /api/v1/clients/{id}/users/invite | List & invite client users |
| GET/POST | /api/v1/projects | List (paginated/filtered) & create projects |
| POST | /api/v1/projects/{id}/archive | Archive project |
| POST/DELETE | /api/v1/projects/{id}/members | Assign & remove project members |
| GET/POST | /api/v1/projects/{id}/files | Project file metadata |
| GET | /api/v1/projects/{id}/progress-summary | Project design approval progress |
| POST | /api/v1/designs | Upload design (private storage, v1) |
| POST | /api/v1/designs/bulk | Bulk upload designs with partial failure report |
| GET | /api/v1/designs/files/{file}/signed-url | Generate short-lived signed download URL |
| POST | /api/v1/designs/{id}/submit-internal | Submit design for internal review |
| POST | /api/v1/designs/{id}/submit-client | Submit design for client approval |
| POST | /api/v1/designs/{id}/approve | Approve exact design version |
| POST | /api/v1/designs/{id}/request-changes | Request changes with reason |
| POST | /api/v1/designs/{id}/reject | Reject design with reason |
| GET | /api/v1/approvals/pending | List pending approval requests |
