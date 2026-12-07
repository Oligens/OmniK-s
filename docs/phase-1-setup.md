# Phase 1 — Installation et configuration

## Contenu livré

- Application Next.js App Router avec interface responsive de connexion et inscription.
- Intégration du client Neon Managed Auth (Better Auth) et route proxy.
- Création transactionnelle d'une entreprise, de son établissement et de son entrepôt principal.
- Attribution du rôle propriétaire à l'utilisateur créateur.
- Tableau de bord listant les entreprises accessibles.
- Contexte PostgreSQL tenant-scoped et migration complémentaire de lecture multi-entreprises.
- Exemple d'environnement sans secrets.

## Prérequis de service

Le code suppose que Neon Managed Auth est activé sur la branche PostgreSQL choisie et que son URL de branche est configurée dans `NEON_AUTH_BASE_URL`. Ce dépôt ne peut pas activer Managed Auth sur un projet Neon non sélectionné.

Variables nécessaires :
- `DATABASE_URL` : connexion PostgreSQL poolée pour l'application.
- `NEON_AUTH_BASE_URL` : URL Managed Auth fournie par Neon pour la branche.
- `NEON_AUTH_COOKIE_SECRET` : secret aléatoire de 32 octets minimum.
- `NEXT_PUBLIC_APP_URL` : origine publique de l'application.

Pour produire le secret localement sous PowerShell :
```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$secret = [Convert]::ToBase64String($bytes)
```
Ne jamais committer le fichier `.env.local`.

## Installation locale sous Windows

Après avoir configuré les variables et installé Node.js LTS :
```powershell
npm install
npm run typecheck
npm run lint
npm run build
npm run dev
```

## Déploiement Neon/Vercel

1. Choisir explicitement le projet et la branche Neon destinés à OmniKès.
2. Activer Managed Auth sur cette branche (AWS requis ; vérifier les contraintes réseau et les domaines autorisés).
3. Configurer les variables d'environnement dans Vercel, sans les committer.
4. Appliquer les migrations SQL dans l'ordre avec une connexion directe non poolée.
5. Déployer le projet Vercel et ajouter son domaine aux domaines de confiance Neon Auth.
6. Vérifier inscription, connexion, déconnexion, restauration de session, route protégée et création d'entreprise.

## Attention à la migration RLS

La création d'entreprise utilise une transaction serveur authentifiée. Elle définit un contexte d'utilisateur et un UUID d'entreprise avant l'insertion, puis crée l'adhésion propriétaire, l'établissement et l'entrepôt dans la même transaction.

Le rôle SQL de l'application doit pouvoir effectuer ces opérations tout en restant soumis à RLS ; il ne doit pas être propriétaire des tables ni avoir `BYPASSRLS`. La migration de découverte des entreprises ajoute des politiques de lecture limitées aux adhésions de l'utilisateur.

## Limites connues de cette première tranche

- Invitations de membres, gestion fine des permissions et changement de rôle : prochaine tranche.
- Sélection et espace de travail d'une entreprise : prochaine tranche.
- Vérification d'e-mail, SMTP personnalisé et récupération de mot de passe : à activer/configurer avant production.
- La route de création d'entreprise doit être testée contre la version exacte du schéma déployé avant d'ouvrir l'inscription au public.
