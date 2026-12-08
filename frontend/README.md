# Tontine — frontend mobile V0

Frontend React Native + Expo + TypeScript, construit à partir du cahier d'architecture fourni.
Le backend Laravel est disponible dans `../backend`. L'application démarre en **mode démonstration** avec des données locales tant que l'API n'est pas configurée.

## Démarrage
```bash
npm install
npx expo start
```
Pour vérifier TypeScript :
```bash
npm run typecheck
```

## Configuration API
Copier `.env.example` vers `.env` et renseigner `EXPO_PUBLIC_API_URL`.
L'API attendue suit le préfixe `/api/v1` et une authentification Bearer (token Sanctum).

Sur le Web, l'interface utilise la police système locale et les icônes Ionicons intégrées, sans chargement de polices distantes.

Les participants sont ajoutés lors de la création de la tontine. L'écran de paiement sert uniquement à enregistrer une cotisation pour un membre déjà inscrit.

## Comptes de démonstration
- Téléphone : n'importe quel numéro
- Mot de passe : n'importe quelle valeur
Le mode démo est activé tant que `EXPO_PUBLIC_API_URL` n'est pas renseignée.

## Écrans V0
- Connexion et inscription
- Tableau de bord
- Liste et détail des tontines
- Membres
- Cotisations et enregistrement de paiement manuel
- Distributions
- Profil

Les gestionnaires peuvent modifier ou suspendre les participants et les tontines. Un membre ayant un historique financier ne peut pas être supprimé; une cotisation est annulée par contre-passation, sans effacer l'écriture d'origine. Une tontine n'est supprimable que si elle ne contient aucune opération financière.

## Règle financière
Le frontend collecte les informations et affiche les résultats du serveur. Il ne valide jamais la conformité financière d'une cotisation : Laravel reste l'unique autorité métier.
