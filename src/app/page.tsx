import Link from "next/link";

export default function HomePage() {
  return (
    <main className="landing">
      <div className="brand-mark">O</div>
      <p className="eyebrow">GESTION INTÉGRÉE · MULTI-ENTREPRISES</p>
      <h1>Omni<span>Kès</span></h1>
      <p className="lead">Toute votre entreprise, dans un seul espace de gestion.</p>
      <div className="landing-actions">
        <Link className="button primary" href="/dashboard">Découvrir l'application</Link>
      </div>
      <p className="subtle">Gestion commerciale · Caisse · Stocks · Comptabilité</p>
      <p className="subtle">Mode de prévisualisation — authentification temporairement désactivée.</p>
    </main>
  );
}
