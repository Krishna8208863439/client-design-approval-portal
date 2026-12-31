# Database Design — Client Design Approval Portal

## Overview

Single MySQL 8 database. All tables are owned by Laravel migrations. No other service writes to it directly.

---

## Entity Relationship Summary

```
users ──< designed projects (designer_id)
users ──< project_clients >── projects          (many-to-many via pivot)
projects ──< designs
designs ──< design_revisions
designs ──< comments
designs ──< annotations
designs ──< approvals
users ──< comments (author_id)
users ──< annotations (author_id)
users ──< approvals (user_id)
users ──< portal_notifications
users ──< audit_logs (nullable, nullOnDelete)
```

---

## Tables

### `users`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | BIGINT UNSIGNED | PK AUTO_INCREMENT | |
| name | VARCHAR(255) | nullable | |
| email | VARCHAR(255) | UNIQUE NOT NULL | |
| email_verified_at | TIMESTAMP | nullable | |
| password | VARCHAR(255) | NOT NULL | bcrypt hashed |
| role | ENUM('ADMIN','DESIGNER','CLIENT') | NOT NULL DEFAULT 'CLIENT' | |
| image | VARCHAR(255) | nullable | Cloudinary URL |
| remember_token | VARCHAR(100) | nullable | |
| created_at | TIMESTAMP | NOT NULL | |
| updated_at | TIMESTAMP | NOT NULL | |

**Indexes:** `email` UNIQUE

---

### `personal_access_tokens` (Sanctum)
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| tokenable_type | VARCHAR(255) | NOT NULL |
| tokenable_id | BIGINT UNSIGNED | NOT NULL |
| name | VARCHAR(255) | NOT NULL |
| token | VARCHAR(64) | UNIQUE NOT NULL |
| abilities | TEXT | nullable |
| last_used_at | TIMESTAMP | nullable |
| expires_at | TIMESTAMP | nullable |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

**Indexes:** `token` UNIQUE; composite `(tokenable_type, tokenable_id)`

---

### `projects`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | BIGINT UNSIGNED | PK AUTO_INCREMENT | |
| name | VARCHAR(255) | NOT NULL | |
| description | TEXT | nullable | |
| status | ENUM('ACTIVE','ARCHIVED','COMPLETED') | NOT NULL DEFAULT 'ACTIVE' | |
| designer_id | BIGINT UNSIGNED | FK → users.id CASCADE DELETE | |
| created_at | TIMESTAMP | NOT NULL | |
| updated_at | TIMESTAMP | NOT NULL | |

**Indexes:** `designer_id`

---

### `project_clients` (pivot)
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| project_id | BIGINT UNSIGNED | FK → projects.id CASCADE DELETE |
| user_id | BIGINT UNSIGNED | FK → users.id CASCADE DELETE |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**Indexes:** UNIQUE `(project_id, user_id)`

**Deletion rule:** Deleting a project removes all pivot rows. Deleting a user removes all their client memberships.

---

### `designs`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | BIGINT UNSIGNED | PK AUTO_INCREMENT | |
| title | VARCHAR(255) | NOT NULL | |
| description | TEXT | nullable | |
| file_url | TEXT | NOT NULL | Cloudinary secure_url |
| file_type | VARCHAR(100) | NOT NULL | MIME type |
| public_id | VARCHAR(255) | nullable | Cloudinary public_id for deletion |
| version | INT UNSIGNED | NOT NULL DEFAULT 1 | Incremented on each revision |
| status | ENUM('PENDING','APPROVED','REVISION_REQUESTED','REJECTED') | NOT NULL DEFAULT 'PENDING' | |
| project_id | BIGINT UNSIGNED | FK → projects.id CASCADE DELETE | |
| created_at | TIMESTAMP | NOT NULL | |
| updated_at | TIMESTAMP | NOT NULL | |

**Indexes:** `project_id`, `status`

---

### `design_revisions`
Archived copies of previous file versions.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| design_id | BIGINT UNSIGNED | FK → designs.id CASCADE DELETE |
| file_url | TEXT | NOT NULL |
| file_type | VARCHAR(100) | NOT NULL |
| public_id | VARCHAR(255) | nullable |
| version | INT UNSIGNED | NOT NULL |
| note | VARCHAR(500) | nullable |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**No `updated_at`** — revisions are immutable once created.

---

### `comments`
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| content | TEXT | NOT NULL |
| design_id | BIGINT UNSIGNED | FK → designs.id CASCADE DELETE |
| author_id | BIGINT UNSIGNED | FK → users.id CASCADE DELETE |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

**Indexes:** `design_id`

---

### `annotations`
Coordinate-based markup on a design canvas.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | BIGINT UNSIGNED | PK | |
| design_id | BIGINT UNSIGNED | FK → designs.id CASCADE DELETE | |
| author_id | BIGINT UNSIGNED | FK → users.id CASCADE DELETE | |
| x | DECIMAL(6,4) | NOT NULL | 0.0–1.0 relative to canvas width |
| y | DECIMAL(6,4) | NOT NULL | 0.0–1.0 relative to canvas height |
| width | DECIMAL(6,4) | NOT NULL DEFAULT 0 | Bounding box width (0 = point) |
| height | DECIMAL(6,4) | NOT NULL DEFAULT 0 | Bounding box height |
| content | TEXT | NOT NULL | Annotation text |
| resolved | TINYINT(1) | NOT NULL DEFAULT 0 | |
| created_at | TIMESTAMP | | |
| updated_at | TIMESTAMP | | |

**Indexes:** `(design_id, resolved)`

**Design decision:** Coordinates are stored as normalized floats (0–1) so they scale correctly when the preview image is resized on different screens.

---

### `approvals`
One approval record per (design, version, user). This separates the aggregate `designs.status` (the latest client decision) from the full per-version history.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| design_id | BIGINT UNSIGNED | FK → designs.id CASCADE DELETE |
| version | INT UNSIGNED | NOT NULL |
| user_id | BIGINT UNSIGNED | FK → users.id CASCADE DELETE |
| decision | ENUM('APPROVED','REJECTED','REVISION_REQUESTED') | NOT NULL |
| note | TEXT | nullable |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

**Indexes:** UNIQUE `(design_id, version, user_id)`; composite `(design_id, version)`

---

### `portal_notifications`
In-app notification rows. The Node.js service pushes these live; browsers also poll this table.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| user_id | BIGINT UNSIGNED | FK → users.id CASCADE DELETE |
| title | VARCHAR(255) | NOT NULL |
| message | TEXT | NOT NULL |
| type | VARCHAR(100) | NOT NULL |
| read | TINYINT(1) | NOT NULL DEFAULT 0 |
| link | VARCHAR(500) | nullable |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**No `updated_at`** — only `read` is ever mutated; that is handled via UPDATE WHERE.

**Indexes:** `(user_id, read)` — covers the most common query pattern

---

### `audit_logs`
Immutable write-once audit trail.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| user_id | BIGINT UNSIGNED | FK → users.id NULL ON DELETE |
| action | VARCHAR(100) | NOT NULL |
| auditable_type | VARCHAR(255) | nullable |
| auditable_id | BIGINT UNSIGNED | nullable |
| old_values | JSON | nullable |
| new_values | JSON | nullable |
| ip_address | VARCHAR(45) | nullable |
| user_agent | VARCHAR(500) | nullable |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**Indexes:** `(auditable_type, auditable_id)`, `(user_id, created_at)`

**Deletion rule:** `user_id` is SET NULL on user deletion — audit history is preserved even if the user is deleted.

---

### `settings`
Key/value store for admin-configurable settings.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| key | VARCHAR(255) | UNIQUE NOT NULL |
| value | TEXT | nullable |
| group | VARCHAR(100) | NOT NULL DEFAULT 'general' |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

## Deletion Rules Summary

| Parent | Child | Rule |
|---|---|---|
| users | projects (designer) | CASCADE DELETE |
| users | project_clients | CASCADE DELETE |
| users | comments | CASCADE DELETE |
| users | annotations | CASCADE DELETE |
| users | approvals | CASCADE DELETE |
| users | portal_notifications | CASCADE DELETE |
| users | audit_logs | SET NULL |
| projects | project_clients | CASCADE DELETE |
| projects | designs | CASCADE DELETE |
| designs | design_revisions | CASCADE DELETE |
| designs | comments | CASCADE DELETE |
| designs | annotations | CASCADE DELETE |
| designs | approvals | CASCADE DELETE |

---

## Scalability Notes

- **Notifications table** will grow fastest. Add a periodic cleanup job to delete `read = 1` rows older than 30 days.
- **Audit logs** are append-only. Partition by month or archive to cold storage after 12 months.
- **Design files** are stored on Cloudinary, not in MySQL — the DB holds only the URL and `public_id`.
- All foreign key columns are indexed by Laravel automatically; additional composite indexes are defined on the highest-frequency query shapes.
- If the portal grows to multi-tenant (multiple agencies), add a `tenant_id` column to `projects` and `users`, and partition reads by tenant at the application layer.

---

## Unresolved Design Decisions

| Decision | Options | Current choice |
|---|---|---|
| Multi-tenancy | Single DB all orgs vs. per-org schema | Not implemented — single namespace for now |
| Soft deletes | Hard delete vs. `deleted_at` | Hard delete — revision history preserved in `design_revisions` |
| File storage | Cloudinary vs. S3 | Cloudinary (swappable via `CloudinaryService`) |
| Queue driver | Database vs. Redis | Database (zero-config); swap to Redis for production scale |
| Approval consensus | Any client approves = approved vs. all must approve | Any client (single decision recorded in `designs.status`) |
