# ArtacomDeliveryCURD

Aplikasi **Delivery Tracker** untuk mencatat pengiriman dari gudang ke ekspedisi dan menampilkannya pada layar TV Monitoring (Kanban) secara real-time tanpa login.

## Tech Stack

- **Backend**: PHP 8.3, Laravel (REST API), MySQL 8, PHPUnit
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form + Zod, Recharts
- **Infrastruktur**: Docker, Docker Compose, Nginx, Jenkins CI/CD

## Struktur Direktori

```text
.
├── backend/                # REST API Laravel + PHPUnit tests
├── frontend/               # Aplikasi React + Vite + TypeScript
├── docker/nginx/           # Konfigurasi Nginx (SPA + reverse proxy /api)
├── docker-compose.yml      # Orkestrasi db (MySQL 8), app (PHP-FPM), web (Nginx)
└── Jenkinsfile             # Pipeline CI/CD (test, lint, build, deploy, rollback)
```

## Menjalankan dengan Docker

```bash
docker compose up -d --build
docker compose exec app php artisan migrate --force
```

Aplikasi dapat diakses di `http://localhost/`:
- `/` — Dashboard ringkasan & grafik 7 hari
- `/pengiriman` — Manajemen data pengiriman (CRUD, pencarian, filter, pagination)
- `/tv` — Layar TV Monitoring (refresh otomatis tiap 15 detik)

## Menjalankan secara Lokal (Development)

### Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

Menjalankan test dan linter:

```bash
php artisan test
php vendor/bin/pint --test
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Menjalankan lint, type-check, dan build:

```bash
npm run lint
npx tsc -b --noEmit
npm run build
```

## Endpoint API

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/api/deliveries` | Daftar pengiriman (search, filter, pagination) |
| POST | `/api/deliveries` | Tambah pengiriman baru |
| GET | `/api/deliveries/{id}` | Detail pengiriman |
| PUT | `/api/deliveries/{id}` | Ubah data pengiriman |
| PATCH | `/api/deliveries/{id}/delivered` | Tandai pengiriman sudah tiba |
| DELETE | `/api/deliveries/{id}` | Hapus pengiriman (soft delete) |
| GET | `/api/summary` | Data ringkasan Dashboard |
| GET | `/api/tv/deliveries` | Data Kanban TV Monitoring |
| GET | `/api/health` | Health check layanan & database |
