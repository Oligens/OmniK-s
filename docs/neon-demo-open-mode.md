# Raccordement Neon — mode de démonstration ouvert

OmniKès utilise le projet Neon `omnikes` (`curly-pine-37628410`).

## Modules raccordés

- Clients → `customers`
- Fournisseurs → `suppliers`
- Produits → `products`
- Ventes → `sales`, `sale_lines`, `customer_payments`
- Achats → `purchases`, `purchase_lines`, `supplier_payments`
- Stocks → `stock_movements`
- Caisse → `cash_sessions`, `cash_movements`
- Comptabilité → `journal_entries`, `journal_entry_lines`, `journals`, `accounts`, `accounting_periods`
- Employés → `employees`
- Établissements → `locations`
- Paramètres → `companies`
- Rapports → agrégations des ventes, achats, caisse et produits.

Les ventes et achats créés par le module sont validés immédiatement en mode démo. Ils écrivent les lignes de document, les mouvements de stock lorsque le produit suit l'inventaire, les mouvements de caisse pour le montant payé et une écriture comptable équilibrée. Les écritures validées ne sont pas modifiables ni supprimables directement.

## Migrations

Les migrations à conserver dans Git sont, dans l'ordre :

1. `0001_initial_schema.sql`
2. `0002_tenant_rls.sql`
3. `0003_membership_discovery.sql`
4. `0004_cash_movements.sql`
5. `0005_employees.sql`

Les migrations 0004 et 0005 ont été testées sur une branche temporaire Neon puis appliquées à la branche `production`. Elles ont également été appliquées à la branche de prévisualisation `preview/feat/erp-modules-open-preview`.

## Initialisation de démonstration

`src/lib/demo-tenant.ts` crée au premier appel une société de démonstration, un utilisateur technique de démonstration, une adhésion, un établissement, un entrepôt, un exercice, une période, des journaux, un plan comptable minimal et une session de caisse ouverte.

La société de démonstration utilise l'identifiant stable `11111111-1111-4111-8111-111111111111`. L'utilisateur technique est `omnikes-open-demo`.

## Mode ouvert — ATTENTION

Cette étape est volontairement dépourvue d'authentification. Les API ERP utilisent une identité de démonstration fixe pour établir le contexte RLS existant. Toute personne pouvant atteindre le déploiement de prévisualisation peut donc consulter ou modifier les données de démonstration via les API. Ne jamais y saisir de données personnelles, paie réelle, informations clients réelles ou données financières confidentielles.

Ne pas fusionner cette version ouverte dans la production publique. La réactivation de l'authentification et la vérification des autorisations devront précéder tout usage réel.
