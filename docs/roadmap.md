# Plan de développement — OmniKès

## Phase 0 — Cadrage et fondations (présente)
- [x] Confirmer multi-entreprises.
- [x] Confirmer un établissement au lancement.
- [x] Confirmer comptabilité générale en partie double.
- [x] Confirmer mode hors ligne limité.
- [x] Définir architecture, modèle de données et règles de sécurité.
- [x] Préparer migration SQL initiale.
- [ ] Faire relire le plan comptable et les règles fiscales locales par un professionnel comptable en Haïti.

## Phase 1 — Socle applicatif et sécurité
- Initialiser Next.js, TypeScript strict, Tailwind et composants UI.
- Configurer Neon par environnements (développement, test, production).
- Installer Drizzle et brancher les migrations versionnées.
- Intégrer l'authentification ; créer entreprise, profil et adhésion.
- Appliquer RLS et tests d'isolation multi-tenant.
- Créer le journal d'audit et les rôles/permissions.

**Critères d'acceptation :** un utilisateur ne peut lire, modifier ou référencer aucune donnée d'une entreprise dont il n'est pas membre.

## Phase 2 — Référentiels et inventaire
- Plan comptable, journaux, périodes et devises.
- Catégories, produits, unités, codes-barres et entrepôt initial.
- Réceptions, sorties, ajustements et inventaires physiques.
- Valorisation des stocks (CMP mobile à confirmer comme méthode de départ).
- États de stock et historique des mouvements.

**Critères :** chaque variation de stock a une pièce source, un auteur, une date et une raison ; le stock n'est jamais édité directement.

## Phase 3 — Vente et caisse (POS)
- Ouverture/fermeture de caisse et fonds initial.
- Panier, remises autorisées, taxes configurées et paiements mixtes.
- Facture/reçu, retours, remboursements et annulations par contre-écriture.
- Validation atomique vente + paiement + stock + comptabilité.
- Clé d'idempotence sur la validation.

**Critères :** une répétition de requête ne crée jamais une seconde vente ni un second encaissement.

## Phase 4 — Clients, créances et fournisseurs
- Fiches clients/fournisseurs.
- Ventes à crédit, échéanciers et paiements partiels.
- Relevés clients, balances âgées et recouvrement.
- Bons de commande, réceptions, factures fournisseurs et dettes.
- Règlements fournisseurs et rapprochement.

## Phase 5 — Comptabilité générale et états
- Génération des écritures depuis les événements métier.
- Grand livre, balance, journaux, bilan et compte de résultat.
- Rapprochement caisse/banque et clôture de période.
- Verrouillage des périodes, contrepassations et piste d'audit.
- Exports PDF/CSV/XLSX.

**Critères :** balance équilibrée ; états réconciliables avec les journaux sources ; aucun document validé modifiable.

## Phase 6 — Mode hors ligne limité
- Cache catalogue et données de référence minimales.
- Brouillons locaux dans IndexedDB.
- File de synchronisation avec UUID et idempotence.
- Interface de suivi : en attente, synchronisé, conflit, rejeté.
- Revalidation serveur et reprise après interruption.
- Tests de perte de réseau, double envoi et conflit de prix/stock.

**Critères :** aucun brouillon ne devient une vente comptabilisée sans acceptation serveur.

## Phase 7 — Rapports, supervision et durcissement
- Dashboard propriétaire multi-entreprises avec sélection explicite de société.
- Ventes, marge, stock, créances, dettes et caisse.
- Alertes et notifications.
- Tests de charge, sauvegarde/restauration, observabilité et sécurité.
- Préparation de production et guide utilisateur.

## Ordre de livraison

Chaque phase doit être livrée sous forme de PR relisible, avec migration, tests et notes de mise à jour. Ne pas connecter ni migrer une base de production avant validation des migrations et des règles comptables.
