import Link from "next/link";

export default async function CompanyWorkspace() {
  return (
    <main className="workspace">
      <Link href="/dashboard" className="back">← Retour au tableau de bord</Link>
      <p className="eyebrow">ESPACE ENTREPRISE</p>
      <h1>Espace temporairement indisponible</h1>
      <p className="muted">
        L'accès aux données d'entreprise est suspendu tant que l'authentification
        et les autorisations multi-entreprises ne sont pas réactivées.
      </p>
    </main>
  );
}
