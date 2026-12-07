# Règles métier et comptables — OmniKès

## 1. Vente au comptant

Pour une vente de 1 500 HTG payée intégralement en espèces (hors taxes pour simplifier) :
- Débit : caisse 1 500
- Crédit : ventes 1 500

Si la vente entraîne une sortie de stock, le coût des marchandises vendues est enregistré séparément :
- Débit : coût des ventes
- Crédit : stock

Les comptes et montants exacts dépendent du plan comptable configuré.

## 2. Vente à crédit et paiement partiel

Pour une vente de 1 500 HTG, dont 1 000 HTG reçus immédiatement :
- Débit : caisse 1 000
- Débit : clients 500
- Crédit : ventes 1 500

Lors du règlement ultérieur des 500 HTG :
- Débit : caisse/banque/mobile money 500
- Crédit : clients 500

Une avance client avant livraison est enregistrée comme avance/passif, pas comme revenu ni comme créance négative.

## 3. Achat à crédit

À réception d'une facture fournisseur :
- Débit : stock ou charge selon la nature
- Crédit : fournisseurs

Au règlement :
- Débit : fournisseurs
- Crédit : caisse/banque

Les retours et avoirs utilisent des pièces correctives reliées à la pièce d'origine.

## 4. Paiements mixtes et devises

Une transaction peut être réglée par plusieurs moyens. Chaque allocation conserve le montant, la devise, le taux et le montant en devise fonctionnelle. Les différences de change réalisées sont comptabilisées selon une règle validée. Aucun taux de change historique n'est écrasé.

## 5. Inventaire

- Les quantités ne sont jamais modifiées directement sur la fiche produit.
- Chaque mouvement indique produit, dépôt, quantité, coût, type, pièce source et auteur.
- Les corrections d'inventaire sont des mouvements d'ajustement autorisés et justifiés.
- Le coût moyen pondéré mobile est une option de départ, à confirmer selon les exigences comptables applicables.
- Les ventes ne doivent pas faire passer le stock sous zéro, sauf politique explicite et auditée.

## 6. Immutabilité

Après validation :
- pas de suppression physique ;
- pas de modification silencieuse des lignes ;
- correction par annulation contrôlée, contrepassation et document de remplacement ;
- période comptable verrouillée respectée ;
- journal d'audit conservé.

## 7. Limites de la spécification

Ce dépôt fournit une architecture logicielle et un schéma initial générique. Il ne prétend pas définir à lui seul les obligations fiscales, les taux de taxes, les comptes réglementaires, les formats de factures ou les règles de clôture applicables en Haïti. Ces paramètres doivent être confirmés avec un expert-comptable local avant la mise en production.
