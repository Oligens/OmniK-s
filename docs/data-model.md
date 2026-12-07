# Modèle de données — OmniKès

Le schéma initial PostgreSQL est fourni dans `db/migrations/0001_initial_schema.sql`.

## Périmètre couvert

### Identité et cloisonnement
- companies : sociétés indépendantes et paramètres financiers.
- app_users : profil applicatif lié à l'identité d'authentification.
- company_memberships : rôle d'un utilisateur dans une société.
- locations : établissement opérationnel (un par société au lancement).

### Référentiels
- currencies, fiscal_years, accounting_periods.
- accounts, journals : plan comptable et journaux par société.
- product_categories, products, warehouses.

### Opérations commerciales
- customers, suppliers.
- sales, sale_lines, customer_payments.
- purchases, purchase_lines, supplier_payments.
- cash_sessions, cash_movements.

### Inventaire
- stock_movements : journal des entrées, sorties, ajustements et transferts. Le stock courant est une projection agrégée des mouvements validés.
- warehouse_id et product_id sont liés à la même société par clés composites.

### Comptabilité générale
- journal_entries, journal_entry_lines.
- Chaque écriture est équilibrée en devise fonctionnelle.
- Les pièces sources sont identifiées par source_type et source_id ; les références de pièces ne sont pas un substitut aux contraintes d'intégrité.
- Une validation crée les écritures dans la même transaction que le document source.

### Synchronisation et audit
- idempotency_keys : empêche la double application d'une commande.
- sync_operations : file serveur de réception et suivi des commandes hors ligne.
- audit_logs : journal des actions sensibles.

## Règles de conception

1. Les identifiants sont UUID.
2. Toutes les tables opérationnelles portent company_id.
3. Les clés composites limitent les associations inter-entreprises.
4. Les suppressions en cascade sont évitées sur les documents financiers.
5. Les statuts de validation distinguent brouillon, validé et annulé.
6. Les documents validés sont corrigés par contre-document ; aucune suppression.
7. Le solde d'un compte est calculé depuis les lignes comptables validées, jamais saisi manuellement.
8. Le stock disponible est calculé depuis les mouvements, moins les quantités réservées si cette fonctionnalité est introduite.
9. Les tables de base ne remplacent pas les procédures métier : validation et équilibrage doivent aussi être contrôlés dans une transaction serveur.
