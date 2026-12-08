# Tontine Backend — Starter Laravel 13

## Installation
```bash
composer create-project laravel/laravel:^13.0 tontine-backend
cd tontine-backend
php artisan install:api
```

Configure PostgreSQL in `.env`:
```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=tontine_db
DB_USERNAME=postgres
DB_PASSWORD=VOTRE_MOT_DE_PASSE
```
Create the `tontine_db` database, then copy the folders in this archive into the Laravel project.

Run:
```bash
php artisan migrate
php artisan route:list --path=api
php artisan test
php artisan serve
```

## API
Register: `POST /api/v1/auth/register`
```json
{"name":"Aminata Ouédraogo","phone":"+22670000000","password":"MotDePasseSolide123","password_confirmation":"MotDePasseSolide123"}
```

Login: `POST /api/v1/auth/login`
```json
{"phone":"+22670000000","password":"MotDePasseSolide123","device_name":"Android"}
```
Use `Authorization: Bearer TOKEN` for protected routes.

Create tontine: `POST /api/v1/tontines`
```json
{"name":"Tontine du quartier","description":"Cotisation mensuelle","type":"rotative","contribution_amount":5000,"currency":"XOF","frequency":"monthly","start_date":"2026-12-01"}
```

Amounts are integer FCFA units, not floats. This starter covers authentication and initial tontine creation/listing. Financial contributions and payouts must be implemented and tested separately before real use. It is not a payment institution and does not execute transfers.
