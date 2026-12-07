# OmniKès

OmniKès est une plateforme web de gestion commerciale, de point de vente et de comptabilité générale destinée à plusieurs entreprises indépendantes.

## Décisions de cadrage

- Multi-entreprises : oui, avec cloisonnement strict des données par entreprise.
- Établissements : un établissement initial par entreprise ; le modèle conserve une clé établissement pour permettre une extension ultérieure.
- Comptabilité : comptabilité générale en partie double.
- Internet : mode hors ligne limité, avec file locale, opérations idempotentes et synchronisation contrôlée.

## Documentation

- [Architecture technique](docs/architecture.md)
- [Modèle de données](docs/data-model.md)
- [Plan de développement](docs/roadmap.md)
- [Installation de la Phase 1](docs/phase-1-setup.md)
- [Règles métier et comptables](docs/business-rules.md)
- [Migration SQL initiale](db/migrations/0001_initial_schema.sql)

## Principes non négociables

1. Chaque donnée métier appartient à une entreprise (company_id).
2. Les écritures comptables validées et les mouvements de stock sont immuables.
3. Toute validation métier est transactionnelle et idempotente.
4. Les montants sont stockés en NUMERIC, jamais en flottants binaires.
5. Le stock, les soldes clients et fournisseurs sont dérivés des mouvements validés.
6. Les opérations hors ligne restent en attente jusqu'à validation serveur ; aucune écriture comptable définitive n'est produite uniquement sur le navigateur.

## Statut

Phase 0 — fondations et spécification. Aucun déploiement ni connexion à une base de production n'est effectué par ce dépôt à ce stade.
