"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function CompanyOnboarding() {
  const router = useRouter();
  const [legalName,setLegalName] = useState("");
  const [tradeName,setTradeName] = useState("");
  const [locationName,setLocationName] = useState("Établissement principal");
  const [currency,setCurrency] = useState<"HTG"|"USD">("HTG");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/companies",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({legalName,tradeName,locationName,currency})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Création impossible.");
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Une erreur est survenue."); }
    finally { setBusy(false); }
  }

  return <section className="panel">
    <p className="eyebrow">NOUVEL ESPACE</p><h2>Créer une entreprise</h2><p className="muted">Vous deviendrez automatiquement propriétaire de cette entreprise.</p>
    <form onSubmit={submit}>
      <label>Raison sociale<input required minLength={2} maxLength={180} value={legalName} onChange={e=>setLegalName(e.target.value)} placeholder="Ex. : Société ABC S.A." /></label>
      <label>Nom commercial <span>(facultatif)</span><input maxLength={180} value={tradeName} onChange={e=>setTradeName(e.target.value)} placeholder="Nom affiché dans l'application" /></label>
      <label>Établissement initial<input required value={locationName} onChange={e=>setLocationName(e.target.value)} /></label>
      <label>Devise fonctionnelle<select value={currency} onChange={e=>setCurrency(e.target.value as "HTG"|"USD")}><option value="HTG">HTG — Gourde haïtienne</option><option value="USD">USD — Dollar américain</option></select></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Création…" : "Créer mon entreprise"}</button>
    </form>
    <style jsx>{`
      .panel{padding:26px;border:1px solid rgba(148,163,184,.25);border-radius:22px;background:rgba(255,255,255,.84);box-shadow:0 15px 50px rgba(15,41,74,.06)}
      .eyebrow{font-size:11px;letter-spacing:.18em;color:#b18a19;font-weight:800}.panel h2{margin:0;font-size:20px}.muted{color:#64748b;font-size:13px;line-height:1.5}
      form{display:grid;gap:14px;margin-top:22px}label{display:grid;gap:7px;font-size:13px;font-weight:700}label span{display:inline;color:#94a3b8;font-weight:400}
      input,select{width:100%;padding:12px 13px;border:1px solid #dbe2ec;border-radius:11px;background:white;outline:none}
      input:focus,select:focus{border-color:#173f83;box-shadow:0 0 0 3px rgba(23,63,131,.1)}
      button{padding:13px;border:0;border-radius:11px;background:#173f83;color:white;font-weight:800;cursor:pointer}button:disabled{opacity:.6}.error{color:#b42318;font-size:13px}
    `}</style>
  </section>;
}
