# API V1 — Contrat initial

Toutes les réponses sont JSON. Les routes privées nécessitent :
`Authorization: Bearer <sanctum_token>`.

## Inscription
`POST /api/v1/auth/register`
```json
{
  "name": "Awa Ouédraogo",
  "phone": "+22670000001",
  "email": "awa@example.com",
  "password": "MotDePasse123",
  "password_confirmation": "MotDePasse123"
}
```

## Création d'une tontine
`POST /api/v1/tontines`
```json
{
  "name": "Tontine des collègues",
  "type": "rotative",
  "contribution_amount": 10000,
  "frequency": "monthly",
  "start_date": "2026-12-01",
  "additional_members_limit": 10,
  "duration_months": 10
}
```
`additional_members_limit` compte les participants ajoutés, sans le gestionnaire. `duration_months` détermine la date de fin à partir de la date de début.
Pour une tontine rotative, la fréquence est mensuelle et `additional_members_limit` doit être égal à `duration_months`. Chaque participant ajouté reçoit automatiquement un tour dans l'ordre d'ajout; les échéances mensuelles sont créées à partir de la date de début.

Pour compléter le calendrier d'une ancienne tontine :
`POST /api/v1/tontines/{tontine}/schedule/initialize`

## Ajouter une personne
`POST /api/v1/tontines/{tontine}/members`
```json
{
  "full_name": "Awa Ouédraogo",
  "phone": "+22670000001"
}
```
Un compte utilisateur n'est pas nécessaire. La limite de participants actifs est vérifiée côté serveur; le gestionnaire n'est pas inclus dans ce décompte.
Le nom et le téléphone sont enregistrés pour réutilisation aux cotisations suivantes.

## Enregistrer une cotisation
Lister les périodes ouvertes d'une tontine :
`GET /api/v1/tontines/{tontine}/periods`
Ajouter `?include_payments=1` pour obtenir, pour chaque période, les montants agrégés par participant.

Pour les tontines mensuelles, les périodes sont générées automatiquement. Une période ouverte peut aussi être créée explicitement :
`POST /api/v1/tontines/{tontine}/periods`
```json
{
  "label": "Cotisation de décembre",
  "due_date": "2026-12-10"
}
```
Le montant attendu par membre est repris de `contribution_amount` sur la tontine.

`POST /api/v1/contributions`
```json
{
  "tontine_id": 1,
  "period_id": 1,
  "member_id": 2,
  "amount": 5000,
  "payment_method": "orange_money",
  "paid_at": "2026-12-03",
  "reference": "OM-REFERENCE-001",
  "idempotency_key": "mobile-transaction-unique-001"
}
```
Le montant est un entier XOF. La période et le membre doivent appartenir à la tontine. Pour les paiements partiels, envoyer plusieurs paiements jusqu'à atteindre le montant attendu de la période pour ce membre.
