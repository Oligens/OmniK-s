import Link from "next/link";

export default function AuthTemporarilyDisabled() {
  return (
    <main className="workspace">
      <p className="eyebrow">OMNIKÈS</p>
      <h1>Connexion temporairement suspendue</h1>
      <p className="muted">Le service d'authentification sera réactivé après configuration.</p>
      <Link href="/" className="back">← Retour à l'accueil</Link>
    </main>
  );
}
