import Link from "next/link";

export default function DashboardPage() {
  return (
    <main className="dashboard">
      <header>
        <div>
          <p className="eyebrow">OMNIKÈS · APERÇU</p>
          <h1>Bienvenue sur OmniKès</h1>
          <p className="muted">L'espace de gestion est en préparation.</p>
        </div>
        <Link className="button secondary" href="/">Retour à l'accueil</Link>
      </header>
      <section className="panel">
        <h2>Authentification temporairement désactivée</h2>
        <p className="muted">
          Le module de connexion est suspendu pendant la préparation du déploiement.
          Les fonctions nécessitant une identité utilisateur et un accès à une entreprise
          restent désactivées pour protéger les données.
        </p>
        <p className="muted">
          Les prochaines étapes permettront de réactiver la connexion, la création
          d'entreprise et la gestion des membres après configuration sécurisée.
        </p>
      </section>
    </main>
  );
}
