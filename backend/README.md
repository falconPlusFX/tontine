# Backend Tontine — Laravel 13

Backend API REST versionnée pour la gestion de tontines au Burkina Faso.

## Stack
- PHP 8.3+, Laravel 13
- PostgreSQL
- Laravel Sanctum (tokens mobiles)
- Redis (cache et files d'attente)
- Filament 5 (administration)
- Pest (tests)

## Important
Ce dépôt est un **socle backend applicatif** destiné à être installé dans un squelette Laravel neuf. Il ne contient pas `vendor/` ni les fichiers générés par Composer. Les intégrations Orange Money/Moov Money, SMS, WhatsApp et la synchronisation offline avancée ne sont pas activées en V0.

## Installation (Windows PowerShell ou Linux)
```bash
composer create-project laravel/laravel tontine-backend "^13.0"
cd tontine-backend
```
Copier le contenu de ce dossier dans le projet Laravel créé (fusionner `app/`, `database/`, `routes/`, `tests/` et remplacer/compléter `composer.json`).

Puis :
```bash
composer require laravel/sanctum:"^4.3" filament/filament:"^5.0"
php artisan install:api
php artisan filament:install --panels
cp .env.example .env
php artisan key:generate
```
Sous Windows, copier `.env.example` en `.env` manuellement.

Configurer PostgreSQL et Redis dans `.env`, puis :
```bash
php artisan migrate --seed
php artisan make:filament-user
php artisan serve
php artisan queue:work
```
API : `http://127.0.0.1:8000/api/v1`
Admin Filament : `http://127.0.0.1:8000/admin`

## Endpoints V0
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /me`
- `GET|POST /tontines`, `GET|PATCH|DELETE /tontines/{tontine}`
- `GET|POST /tontines/{tontine}/members`
- `POST /contributions`, `POST /contributions/{contribution}/reverse`
- `GET /tontines/{tontine}/contributions`
- `GET|POST /tontines/{tontine}/payout-turns`
- `POST /payout-turns/{payoutTurn}/confirm`
- `GET /dashboard`

Toutes les opérations financières sont validées côté serveur. Une cotisation confirmée n'est pas supprimée : elle est annulée par écriture compensatoire et audit.

## Règles financières
- Montants stockés en entier XOF (pas de flottants).
- Paiement partiel autorisé, sans dépasser le montant dû.
- Une cotisation est créée dans une transaction SQL.
- Clé d'idempotence recommandée via l'en-tête `Idempotency-Key`.
- Les distributions ne doivent jamais dépasser le total réellement encaissé disponible.
- Les règles de partage et de frais doivent être validées avec les utilisateurs métier avant mise en production.

## Vérification
```bash
php artisan route:list --path=api/v1
php artisan test
```
