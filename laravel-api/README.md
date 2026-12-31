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
`http://localhost:8000/api`

All protected routes require `Authorization: Bearer <token>` header.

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
| GET | /api/dashboard/stats | Dashboard stats |
