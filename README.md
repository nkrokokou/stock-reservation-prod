# Réservation de stock

Mini-application full stack TypeScript de réservation de stock avec un contrôle
de concurrence strict, conforme au problème Senior (deux requêtes simultanées
sur le dernier article ne peuvent pas conduire à une double réservation ni à un
stock négatif).

- **Backend** : Node.js + Express + TypeScript strict + SQLite (better-sqlite3)
- **Frontend** : React 18 + Vite + TypeScript
- **Tests** : Vitest (backend = supertest, frontend = Testing Library) + CI GitHub Actions

---

## Installation et lancement

Prérequis : Node.js 20+ et npm.

```bash
npm install            # installe backend + frontend (workspaces), à la racine
```

Démarrer le backend (port 3001) :

```bash
npm run dev:backend
```

Démarrer le frontend (port 5173) dans un second terminal :

```bash
npm run dev:frontend
```

Ouvrir `http://localhost:5173`.

> L'origine du frontend est autorisée par CORS par défaut. On peut la changer
> via la variable d'environnement `CORS_ORIGINS` (séparée par des virgules).

### API

| Méthode | Route                     | Corps           | Description                    |
| ------- | ------------------------- | --------------- | ------------------------------ |
| GET     | `/products`               | —               | Liste des produits et stocks   |
| POST    | `/products/:id/reserve`   | `{ quantity }`  | Réserve une quantité           |
| POST    | `/products/:id/release`   | `{ quantity }`  | Libère une quantité            |
| POST    | `/products/reset`         | —               | (démo) re-seed de la base       |
| GET     | `/health`                 | —               | État du serveur                |

### Exemples

```bash
curl http://localhost:3001/products
curl -X POST http://localhost:3001/products/1/reserve \
     -H 'Content-Type: application/json' -d '{"quantity":2}'
curl -X POST http://localhost:3001/products/1/release \
     -H 'Content-Type: application/json' -d '{"quantity":2}'
```

### Tests et vérifications

```bash
npm test      # tests backend + frontend
npm run build # compilation TS + build Vite
npm run lint  # ESLint (backend + frontend)
```

Le test de concurrence (périmètre Senior) est un test Vitest automatisé :
`backend/test/concurrency.test.ts` envoie deux réservations strictement
parallèles sur le produit dont il reste 1 article et vérifie
qu'exactement une réussit.

---

## Modèle de données

Un produit possède `id`, `name` et `quantity`. Le stock est stocké en base
SQLite (table `products`) avec la contrainte `CHECK (quantity >= 0)` en plus
de la vérification applicative. Les réservations consistent à décrémenter une
quantité ; les libérations à l'incrémenter.

---

## Explications techniques

### 1. Concurrence et race conditions (problème Senior)

Le scénario critique : il reste 1 article et deux requêtes (Client A et
Client B) arrivent presque en même temps pour réserver 1 unité. Sans
précaution, les deux liraient le stock à 1, valideraient chacune une
réservation, et le stock deviendrait négatif.

La garantie est obtenue **au niveau de la base de données**, par une
décrémentation atomique et conditionnelle :

```sql
UPDATE products
SET quantity = quantity - ?
WHERE id = ? AND quantity >= ?;
```

- Le moteur SQLite sérialise les écritures : une seule des deux requêtes verra
  `quantity >= 1` et modifiera la ligne.
- La première requête passe, le stock passe à 0.
- La seconde voit `quantity >= 1` faux : `changes = 0` et le serveur répond
  `409 Conflict` avec un message explicite.
- Le stock ne peut jamais passer sous zéro (contrainte métier + `CHECK`).

Ce mécanisme est **persistant** (il reste vrai après un redémarrage) et reste
valable si plusieurs instances du backend partagent la même base, contrairement
à un verrou en mémoire dans le process applicatif.

### 2. Prévention de la double réservation

La double réservation est rendue impossible pour la même raison : chaque
décrémentation est conditionnée à la disponibilité réelle du stock au moment de
l'écriture. Il n'existe aucune fenêtre où une quantité peut être réservée deux
fois, même pendant une forte charge (couvert par un test de 100 requêtes
concurrentes : au plus 10 réussissent sur un produit à 10 unités).

### 3. Idempotence

Les points d'entrée `reserve`/`release` ne sont **pas encore idempotents par
défaut** (chaque appel modifie le stock). Pour un usage production, il faut
ajouter le pattern Idempotency-Key :

1. Le client génère un identifiant unique (`Idempotency-Key`, par exemple un
   UUID) pour chaque opération.
2. Le backend mémorise la clé et le résultat de la première exécution
   (table `operations` ou cache Redis).
3. Toute nouvelle requête portant une clé déjà vue renvoie le résultat
   mémorisé sans re-décrémenter le stock.

Cela protège contre les double-clics et les retries réseau automatiques sans
double comptage.

### 4. Sécurité essentielle

- **Validation stricte des entrées** via Zod : `quantity` doit être un entier
  strictement positif. Corps manquant, type invalide, valeur nulle ou négative
  → `400 Bad Request`.
- **Validation de l'identifiant** : `id` non entier ou ≤ 0 → `400`.
- **CORS restreint** : seules les origines listées dans `CORS_ORIGINS` sont
  autorisées (pas de `*`).
- **Gestion centralisée des erreurs** : les messages d'erreur internes ne sont
  pas exposés au client en production (on renvoie un message générique).
- **Typage strict TypeScript** sur l'ensemble du projet.
- Les secrets et fichiers de base ne sont pas versionnés (`.gitignore`).

### 5. Améliorations pour la production

- **Idempotence** : implémenter le pattern Idempotency-Key (voir section 3).
- **Verrou distribué / verrouillage base** : en multi-instances partagées,
  conserver l'UPDATE atomique en base (déjà fait). Pour un très fort volume,
  envisager PostgreSQL avec `SELECT ... FOR UPDATE` ou un verrou Redis
  (Redlock).
- **Persistance robotisée** : migrations de schéma (outil type `drizzle` /
  `knex`) au lieu du `CREATE TABLE IF NOT EXISTS` au démarrage.
- **Observabilité** : logs structurés (pino), métriques Prometheus, traces
  distribuées, et endpoint `/health` enrichi.
- **Traçabilité** : table `reservations` (id produit, quantité, horodatage,
  utilisateur, état) pour l'audit et l'expiration automatique des réservations.
- **Tests** : augmenter la couverture (contrats OpenAPI, tests e2e Playwright
  du frontend couplé au backend).
- **Déploiement** : conteneurisation Docker, variables d'environnement
  centralisées, et protection de la branche `main` (voir CI ci-dessous).

---

## Architecture

```
stock-reservation-prod/
├─ backend/
│  ├─ src/
│  │  ├─ server.ts                 # point d'entrée (écoute HTTP)
│  │  ├─ app.ts                    # construction Express (testable)
│  │  ├─ config.ts                 # configuration par environnement
│  │  ├─ types.ts / errors/        # types partagés et AppError
│  │  ├─ db/                       # connexion, schéma, seed
│  │  ├─ repositories/             # accès données + UPDATE atomiques
│  │  ├─ services/                 # logique métier
│  │  ├─ validation/               # schémas Zod
│  │  ├─ middleware/               # gestion des erreurs
│  │  └─ routes/                   # routes REST
│  └─ test/                        # Vitest + Supertest (incl. concurrence)
├─ frontend/
│  ├─ src/                         # React (composants, hooks, api, types)
│  └─ test/                        # Vitest + Testing Library
└─ .github/workflows/ci.yml        # CI : install, lint, build, test
```

Séparation des responsabilités (routes → service → repository → base) pour
tester chaque couche indépendamment et remplacer facilement SQLite par une
autre base en production.

