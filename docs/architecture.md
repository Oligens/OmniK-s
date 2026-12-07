# Architecture technique OmniKès

## 1. Décisions structurantes

| Domaine | Décision |
|---|---|
| Entreprises | Multi-tenant logique, plusieurs sociétés indépendantes |
| Établissements | Un établissement actif par entreprise au lancement ; relations préparées pour plusieurs |
| Comptabilité | Comptabilité générale en partie double |
| Connectivité | Online-first avec mode de continuité hors ligne limité |
| Déploiement cible | Vercel + PostgreSQL managé (Neon) |
| Langue initiale | Français ; modèle prêt pour l'internationalisation |
| Devise | HTG et USD configurables par entreprise |

## 2. Stack proposée

- **Application** : Next.js App Router, React, TypeScript strict.
- **UI** : Tailwind CSS, shadcn/ui, composants accessibles, Recharts pour les tableaux de bord.
- **Validation** : Zod aux frontières HTTP et dans les formulaires.
- **Données** : PostgreSQL sur Neon ; SQL versionné comme source de vérité ; Drizzle ORM pour les accès typés.
- **Authentification** : Neon Auth / Better Auth selon compatibilité du projet et des versions retenues. Les sessions sont vérifiées côté serveur.
- **Fichiers** : stockage objet S3-compatible ; Postgres ne conserve que les métadonnées et clés d'objet.
- **Tests** : Vitest (unitaires), Playwright (parcours), tests d'intégration PostgreSQL.
- **Hébergement** : Vercel ; secrets uniquement dans les variables d'environnement.

Les versions exactes des dépendances seront figées au démarrage de l'application, après vérification de leur compatibilité.

## 3. Isolation multi-entreprises

Chaque table métier porte company_id. Les relations entre tables utilisent des contraintes composites (company_id, id) lorsque nécessaire afin d'empêcher les références croisées entre sociétés. Chaque requête métier reçoit un contexte d'entreprise issu de l'adhésion authentifiée, jamais d'un company_id librement accepté depuis le navigateur.

Ajouter des politiques PostgreSQL RLS avant l'ouverture à des utilisateurs réels. Le rôle applicatif ne doit pas être propriétaire des tables ni disposer de BYPASSRLS. Les opérations administratives trans-entreprises doivent être explicitement autorisées et journalisées.

## 4. Frontières applicatives

- **UI** : affichage et saisie ; aucune logique comptable faisant autorité.
- **Services métier** : ventes, caisse, inventaire, créances, achats, comptabilité.
- **Repositories** : accès SQL tenant-scoped.
- **Transactions** : une vente validée, ses lignes, paiements, mouvements de stock, écritures comptables et audit sont enregistrés dans une seule transaction PostgreSQL.
- **Jobs** : notifications, exports, synchronisation différée et tâches de clôture.
- **API** : endpoints versionnés, schémas Zod, authentification, autorisation et clé d'idempotence.

## 5. Mode hors ligne limité

Le navigateur peut conserver un catalogue minimal et un brouillon de panier. Une opération hors ligne reçoit un UUID client, un appareil, un horodatage client informatif et une clé d'idempotence. Elle est ajoutée à une file locale persistante (IndexedDB).

Au retour de la connexion :
1. le client envoie les opérations en attente dans leur ordre de dépendance ;
2. le serveur revalide prix, taxes, permissions, période comptable, disponibilité et état de la caisse ;
3. le serveur applique chaque opération atomiquement et retourne l'identifiant canonique ;
4. une opération rejetée reste visible comme conflit à résoudre, jamais silencieusement supprimée.

**Limite initiale recommandée :** consultation du catalogue mis en cache et préparation de brouillons hors ligne. L'encaissement définitif hors ligne n'est pas activé au lancement, car il peut créer des doubles ventes, des écarts de caisse et des stocks négatifs. Son éventuelle activation nécessitera des règles de risque, des plafonds, une numérotation locale réservée et une procédure de rapprochement.

## 6. Modèle monétaire et comptable

- Montants : NUMERIC(19,4) pour les valeurs, NUMERIC(19,6) pour les taux ; pas de float/double.
- Chaque document conserve sa devise, son taux vers la devise fonctionnelle et les montants fonctionnels calculés au moment de validation.
- La devise fonctionnelle est définie par entreprise et ne change pas rétroactivement.
- Les journaux comptables sont équilibrés en devise fonctionnelle : total débits = total crédits.
- Les écritures validées ne sont ni modifiées ni supprimées ; correction par contrepassation et nouvelle écriture.
- Une période verrouillée interdit les validations et modifications comptables sur cette période.

## 7. Sécurité et exploitation

- RBAC par entreprise : propriétaire, administrateur, comptable, caissier, vendeur, magasinier, superviseur.
- Contrôle d'accès dans les services serveur, pas seulement dans les composants UI.
- Audit append-only pour les actions sensibles.
- Idempotence sur toutes les commandes de validation.
- Verrouillage transactionnel lors des sorties de stock et validations de caisse.
- Sauvegardes automatisées, restauration testée et politique de rétention définie avant production.
- Ne jamais committer .env, clés API, mots de passe ou données réelles.

## 8. Structure cible

```text
src/
  app/                 # routes et layouts Next.js
  components/          # composants UI réutilisables
  features/
    auth/ companies/ dashboard/
    catalog/ inventory/ sales/ cash/
    customers/ suppliers/ purchasing/
    accounting/ offline/ reports/
  server/
    auth/ db/ policies/ services/ repositories/
  lib/                 # utilitaires purs, validation, formatage
  styles/
db/
  migrations/
  seeds/
docs/
tests/
```

## 9. Variables d'environnement attendues

- DATABASE_URL
- AUTH_SECRET (si requis par le fournisseur d'authentification retenu)
- NEXT_PUBLIC_APP_URL
- OBJECT_STORAGE_ENDPOINT, OBJECT_STORAGE_BUCKET, OBJECT_STORAGE_ACCESS_KEY, OBJECT_STORAGE_SECRET_KEY
- EMAIL_PROVIDER_API_KEY (si notifications e-mail activées)

Les noms sont indicatifs ; aucun secret réel ne doit être ajouté au dépôt.
