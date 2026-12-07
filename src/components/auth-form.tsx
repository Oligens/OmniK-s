"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = mode === "sign-up"
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password });
      if (result.error) throw new Error(result.error.message || "Authentification impossible.");
      router.replace("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <Link href="/" className="back">← OmniKès</Link>
        <p className="eyebrow">ESPACE SÉCURISÉ</p>
        <h1>{mode === "sign-up" ? "Créer votre compte" : "Bon retour"}</h1>
        <p className="muted">{mode === "sign-up" ? "Commencez par créer votre identité de connexion." : "Connectez-vous à votre espace de gestion."}</p>
        <form onSubmit={submit}>
          {mode === "sign-up" && <label>Nom complet<input required autoComplete="name" value={name} onChange={e=>setName(e.target.value)} /></label>}
          <label>Adresse e-mail<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} /></label>
          <label>Mot de passe<input required minLength={8} type="password" autoComplete={mode === "sign-up" ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button disabled={busy}>{busy ? "Veuillez patienter…" : mode === "sign-up" ? "Créer mon compte" : "Se connecter"}</button>
        </form>
        <p className="switch">{mode === "sign-up" ? "Vous avez déjà un compte ?" : "Vous n'avez pas encore de compte ?"} <Link href={mode === "sign-up" ? "/auth/sign-in" : "/auth/sign-up"}>{mode === "sign-up" ? "Se connecter" : "Créer un compte"}</Link></p>
      </section>
      <style jsx>{`
        .auth-shell{min-height:100vh;display:grid;place-items:center;padding:24px}
        .auth-card{width:min(100%,440px);padding:clamp(24px,5vw,42px);border:1px solid rgba(148,163,184,.25);border-radius:28px;background:rgba(255,255,255,.82);backdrop-filter:blur(18px);box-shadow:0 24px 80px rgba(15,41,74,.10)}
        .back{font-weight:800;color:#173f83}.eyebrow{margin:38px 0 8px;color:#b18a19;font-size:11px;letter-spacing:.18em;font-weight:800}
        h1{margin:0;font-size:32px;letter-spacing:-.04em}.muted,.switch{color:#64748b;line-height:1.6}
        form{display:grid;gap:16px;margin-top:28px}label{display:grid;gap:7px;font-size:13px;font-weight:700}
        input{width:100%;padding:13px 14px;border:1px solid #dbe2ec;border-radius:12px;background:white;outline:none}
        input:focus{border-color:#173f83;box-shadow:0 0 0 3px rgba(23,63,131,.1)}
        button{padding:14px;border:0;border-radius:12px;background:#173f83;color:white;font-weight:800;cursor:pointer}
        button:disabled{opacity:.6;cursor:wait}.error{margin:0;color:#b42318;font-size:13px}.switch{margin:22px 0 0;font-size:13px}
        .switch a{color:#173f83;font-weight:800}
      `}</style>
    </main>
  );
}
