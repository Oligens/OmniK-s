import Link from "next/link";

export default function HomePage() {
  return (
    <main className="landing">
      <div className="brand-mark">O</div>
      <p className="eyebrow">GESTION INTÉGRÉE · MULTI-ENTREPRISES</p>
      <h1>Omni<span>Kès</span></h1>
      <p className="lead">Toute votre entreprise, dans un seul espace de gestion.</p>
      <div className="landing-actions">
        <Link className="button primary" href="/auth/sign-in">Se connecter</Link>
        <Link className="button secondary" href="/auth/sign-up">Créer un compte</Link>
      </div>
      <p className="subtle">Gestion commerciale · Caisse · Stocks · Comptabilité</p>
      <style jsx>{`
        .landing{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px 20px}
        .brand-mark{display:grid;place-items:center;width:62px;height:62px;border:1px solid rgba(212,175,55,.7);border-radius:20px;background:rgba(255,255,255,.68);box-shadow:0 12px 40px rgba(15,41,74,.10);font-size:30px;font-weight:800;color:#173f83}
        .eyebrow{margin:28px 0 8px;color:#64748b;font-size:11px;font-weight:800;letter-spacing:.2em}
        h1{margin:0;font-size:clamp(48px,8vw,76px);letter-spacing:-.07em;color:#0b1b35}
        h1 span{color:#b18a19}
        .lead{max-width:540px;margin:16px 0 28px;color:#52627a;font-size:18px;line-height:1.6}
        .landing-actions{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
        .button{padding:13px 20px;border-radius:14px;font-weight:700}
        .primary{background:#173f83;color:white;box-shadow:0 10px 25px rgba(23,63,131,.2)}
        .secondary{border:1px solid rgba(148,163,184,.4);background:rgba(255,255,255,.75)}
        .subtle{margin-top:48px;color:#94a3b8;font-size:12px}
      `}</style>
    </main>
  );
}
