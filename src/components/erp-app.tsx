"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Field = { key: string; label: string; type?: string; required?: boolean };
type Item = Record<string, string> & { id: string; createdAt: string };
type ModuleDef = { title: string; singular: string; description: string; icon: string; fields: Field[] };

const modules: Record<string, ModuleDef> = {
  clients: { title: "Clients", singular: "client", description: "Fichier clients, coordonnées et suivi des comptes.", icon: "♙", fields: [{key:"name",label:"Nom complet",required:true},{key:"phone",label:"Téléphone"},{key:"email",label:"E-mail",type:"email"},{key:"address",label:"Adresse"},{key:"balance",label:"Solde dû",type:"number"}] },
  fournisseurs: { title: "Fournisseurs", singular: "fournisseur", description: "Répertoire des fournisseurs et conditions d'achat.", icon: "▤", fields: [{key:"name",label:"Nom du fournisseur",required:true},{key:"phone",label:"Téléphone"},{key:"email",label:"E-mail",type:"email"},{key:"address",label:"Adresse"},{key:"terms",label:"Conditions de paiement"}] },
  produits: { title: "Produits & services", singular: "produit", description: "Catalogue, prix de vente, coûts et codes articles.", icon: "◇", fields: [{key:"sku",label:"Référence / SKU"},{key:"name",label:"Nom du produit",required:true},{key:"category",label:"Catégorie"},{key:"unit",label:"Unité"},{key:"cost",label:"Coût d'achat",type:"number"},{key:"price",label:"Prix de vente",type:"number"},{key:"tax",label:"Taxe (%)",type:"number"}] },
  ventes: { title: "Ventes / Point de vente", singular: "vente", description: "Enregistrement des ventes, factures et paiements clients.", icon: "▣", fields: [{key:"number",label:"N° facture",required:true},{key:"date",label:"Date",type:"date"},{key:"customer",label:"Client (nom)"},{key:"product",label:"Produit (nom ou SKU)",required:true},{key:"quantity",label:"Quantité",type:"number",required:true},{key:"unitPrice",label:"Prix unitaire",type:"number"},{key:"discount",label:"Remise",type:"number"},{key:"tax",label:"Taxes",type:"number"},{key:"paid",label:"Montant encaissé",type:"number"},{key:"method",label:"Mode de paiement"}] },
  achats: { title: "Achats", singular: "achat", description: "Bons de commande, factures fournisseurs et règlements.", icon: "▧", fields: [{key:"number",label:"N° document",required:true},{key:"date",label:"Date",type:"date"},{key:"supplier",label:"Fournisseur (nom)",required:true},{key:"product",label:"Produit (nom ou SKU)",required:true},{key:"quantity",label:"Quantité",type:"number",required:true},{key:"unitCost",label:"Coût unitaire",type:"number"},{key:"tax",label:"Taxes",type:"number"},{key:"paid",label:"Montant payé",type:"number"},{key:"method",label:"Mode de paiement"}] },
  stocks: { title: "Stocks & entrepôts", singular: "mouvement de stock", description: "Niveaux de stock, entrées, sorties et ajustements.", icon: "▦", fields: [{key:"product",label:"Produit (nom ou SKU)",required:true},{key:"type",label:"Type (opening / adjustment_in / adjustment_out)"},{key:"quantity",label:"Quantité",type:"number",required:true},{key:"unitCost",label:"Coût unitaire",type:"number"},{key:"date",label:"Date",type:"date"}] },
  caisse: { title: "Caisse & trésorerie", singular: "opération", description: "Ouverture, clôture, encaissements et décaissements.", icon: "＄", fields: [{key:"date",label:"Date",type:"date"},{key:"type",label:"Type (entrée / sortie)"},{key:"description",label:"Description",required:true},{key:"reference",label:"Référence"},{key:"method",label:"Moyen (espèces, banque, mobile)"},{key:"amount",label:"Montant",type:"number",required:true},{key:"currency",label:"Devise (HTG / USD)"}] },
  comptabilite: { title: "Comptabilité générale", singular: "écriture", description: "Plan comptable, journaux et écritures en partie double.", icon: "▥", fields: [{key:"date",label:"Date",type:"date"},{key:"number",label:"N° écriture",required:true},{key:"journalCode",label:"Journal (OD / VT / AC / CA)"},{key:"accountDebit",label:"Code compte débité",required:true},{key:"accountCredit",label:"Code compte crédité",required:true},{key:"description",label:"Libellé",required:true},{key:"debit",label:"Débit",type:"number",required:true},{key:"credit",label:"Crédit",type:"number",required:true}] },
  rapports: { title: "Rapports & analyses", singular: "rapport", description: "Synthèse des ventes, achats, caisse, stocks et résultats.", icon: "▤", fields: [{key:"name",label:"Nom du rapport",required:true},{key:"period",label:"Période"},{key:"category",label:"Catégorie"},{key:"notes",label:"Notes"}] },
  employes: { title: "Employés & équipes", singular: "employé", description: "Répertoire du personnel et informations professionnelles.", icon: "♧", fields: [{key:"name",label:"Nom complet",required:true},{key:"position",label:"Fonction"},{key:"phone",label:"Téléphone"},{key:"email",label:"E-mail",type:"email"},{key:"salary",label:"Salaire",type:"number"},{key:"status",label:"Statut"}] },
  etablissements: { title: "Établissements", singular: "établissement", description: "Sites, succursales, magasins et entrepôts de l'entreprise.", icon: "⌂", fields: [{key:"code",label:"Code",required:true},{key:"name",label:"Nom",required:true},{key:"address",label:"Adresse"},{key:"phone",label:"Téléphone"},{key:"manager",label:"Responsable"}] },
  parametres: { title: "Paramètres", singular: "paramètre", description: "Informations de l'entreprise, devises et préférences.", icon: "⚙", fields: [{key:"company",label:"Nom de l'entreprise",required:true},{key:"taxId",label:"Matricule fiscal"},{key:"currency",label:"Devise principale"},{key:"address",label:"Adresse"},{key:"phone",label:"Téléphone"},{key:"email",label:"E-mail"}] },
};

const groups: { label: string; links: { id: string; label: string; icon?: string }[] }[] = [
  { label: "PILOTAGE", links: [{id:"dashboard",label:"Tableau de bord",icon:"⌂"}] },
  { label: "GESTION COMMERCIALE", links: [{id:"clients",label:"Clients"},{id:"fournisseurs",label:"Fournisseurs"},{id:"produits",label:"Produits & services"},{id:"ventes",label:"Ventes / Point de vente"},{id:"achats",label:"Achats"}] },
  { label: "OPÉRATIONS", links: [{id:"stocks",label:"Stocks & entrepôts"},{id:"caisse",label:"Caisse & trésorerie"},{id:"employes",label:"Employés & équipes"},{id:"etablissements",label:"Établissements"}] },
  { label: "FINANCE", links: [{id:"comptabilite",label:"Comptabilité"},{id:"rapports",label:"Rapports & analyses"}] },
  { label: "CONFIGURATION", links: [{id:"parametres",label:"Paramètres"}] },
];
const money = (n: number) => new Intl.NumberFormat("fr-HT", { maximumFractionDigits: 2 }).format(n || 0);

export default function ErpApp({ moduleId = "dashboard" }: { moduleId?: string }) {
  const [data, setData] = useState<Record<string, Item[]>>({});
  const [ready, setReady] = useState(false);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState<Record<string,string>>({});
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  async function loadModule(id: string) {
    const response = await fetch(`/api/erp/${id}`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Impossible de charger Neon.");
    return Array.isArray(payload.data) ? payload.data : [payload.data];
  }
  async function refresh() {
    try {
      if (moduleId === "dashboard") {
        const ids = ["ventes","achats","caisse","stocks","clients","produits"];
        const values = await Promise.all(ids.map(loadModule));
        setData(Object.fromEntries(ids.map((id,i)=>[id,values[i]])));
      } else {
        const rows = await loadModule(moduleId);
        setData(prev => ({ ...prev, [moduleId]: rows }));
      }
      setNotice("");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Erreur Neon."); }
    finally { setReady(true); }
  }
  useEffect(() => { setReady(false); void refresh(); }, [moduleId]);

  const active = modules[moduleId];
  const allRows = Object.values(data).flat();
  const totalSales = (data.ventes || []).reduce((s,r) => s + Number(r.total || 0), 0);
  const totalPurchases = (data.achats || []).reduce((s,r) => s + Number(r.total || 0), 0);
  const cashBalance = (data.caisse || []).reduce((s,r) => s + (String(r.type).toLowerCase().includes("sortie") ? -1 : 1) * Number(r.amount || 0), 0);
  const stockLines = data.stocks || [];
  const rows = useMemo(() => (data[moduleId] || []).filter(row => Object.values(row).join(" ").toLowerCase().includes(search.toLowerCase())), [data,moduleId,search]);

  function openNew() { setEditing(null); setForm({ date: new Date().toISOString().slice(0,10) }); setShowForm(true); }
  function openEdit(row: Item) { setEditing(row); setForm(Object.fromEntries(Object.entries(row).filter(([k])=>k!=="id" && k!=="createdAt"))); setShowForm(true); }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!active) return;
    try {
      const response = await fetch(`/api/erp/${moduleId}`, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { ...form, id: editing.id } : form),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Échec de l'enregistrement.");
      setShowForm(false); setEditing(null); await refresh();
      setNotice("Enregistrement sauvegardé dans Neon.");
    } catch(error) { setNotice(error instanceof Error ? error.message : "Erreur d'enregistrement."); }
  }
  async function remove(id: string) {
    if (!confirm("Désactiver cet élément dans Neon ?")) return;
    try {
      const response = await fetch(`/api/erp/${moduleId}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Suppression impossible.");
      await refresh(); setNotice("Élément désactivé dans Neon.");
    } catch(error) { setNotice(error instanceof Error ? error.message : "Erreur de suppression."); }
  }
  function exportCsv() {
    const fields = active?.fields || [];
    const lines = [fields.map(f=>f.label).join(";"), ...rows.map(r=>fields.map(f=>String(r[f.key] || "").replaceAll("; ",", ")).join(";"))];
    const blob = new Blob(["\ufeff"+lines.join("\n")],{type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=`omnikes-${moduleId}.csv`; a.click(); URL.revokeObjectURL(url);
  }

  return <div className={`erp-shell${sidebarCollapsed ? " sidebar-collapsed" : ""}${sidebarOpen ? " sidebar-open" : ""}`}>
    {sidebarOpen && <button className="sidebar-backdrop" aria-label="Fermer le menu" onClick={() => setSidebarOpen(false)} />}
    <aside className="erp-sidebar">
      <Link href="/dashboard" className="erp-brand"><span className="erp-logo">O</span><span><b>OmniKès</b><small>GESTION INTÉGRÉE</small></span></Link>
      <div className="erp-company"><span className="company-dot">O</span><span><b>Mon entreprise</b><small>Espace de démonstration</small></span><span>⌄</span></div>
      <nav>{groups.map(group=><section key={group.label}><p className="nav-label">{group.label}</p>{group.links.map(link=><Link key={link.id} href={link.id==="dashboard"?"/dashboard":`/gestion/${link.id}`} onClick={() => setSidebarOpen(false)} title={link.label} className={moduleId===link.id?"active":""}><span>{link.icon || "·"}</span><em>{link.label}</em></Link>)}</section>)}</nav>
      <div className="sidebar-foot"><span className="online-dot"/> Mode aperçu ouvert <small>Base de démonstration ouverte</small></div>
    </aside>
    <main className="erp-main">
      <header className="erp-topbar"><button className="menu-toggle" aria-label="Ouvrir ou replier le menu" onClick={() => { if (window.matchMedia("(max-width: 760px)").matches) setSidebarOpen(v => !v); else setSidebarCollapsed(v => !v); }}>☰</button><div className="breadcrumbs">OmniKès <span>/</span> {active?.title || "Vue d'ensemble"}</div><div className="top-actions"><span className="demo-chip">NEON · DÉMO OUVERTE</span><span className="user-avatar">O</span></div></header>
      <div className="erp-content">
        {!active ? <>
          <div className="page-heading"><div><p className="eyebrow">VOTRE ACTIVITÉ EN UN COUP D'ŒIL</p><h1>Tableau de bord</h1><p className="muted">Bienvenue dans votre espace de gestion OmniKès.</p></div><Link className="btn-gold" href="/gestion/ventes">＋ Nouvelle vente</Link></div>
          <div className="stats-grid">
            <Stat title="Chiffre d'affaires" value={money(totalSales)+" HTG"} icon="↗" tone="blue" detail="Total des ventes saisies"/>
            <Stat title="Achats enregistrés" value={money(totalPurchases)+" HTG"} icon="▧" tone="gold" detail="Total des achats saisis"/>
            <Stat title="Mouvements de caisse" value={money(cashBalance)+" HTG"} icon="＄" tone="green" detail="Solde net des opérations"/>
            <Stat title="Articles en stock" value={String(stockLines.length)} icon="◇" tone="violet" detail="Mouvements enregistrés"/>
          </div>
          <div className="dashboard-columns"><section className="surface"><div className="surface-title"><div><h2>Accès rapide</h2><p>Ouvrez un module pour commencer.</p></div></div><div className="quick-grid">{groups.slice(1).flatMap(g=>g.links).map(link=><Link key={link.id} href={`/gestion/${link.id}`} className="quick-link"><span>{link.icon||"◦"}</span><b>{link.label}</b><i>→</i></Link>)}</div></section><section className="surface"><div className="surface-title"><div><h2>Activité récente</h2><p>Derniers enregistrements dans Neon.</p></div></div>{allRows.length===0?<div className="empty-state"><span>◷</span><b>Aucune activité pour le moment</b><p>Ajoutez votre première vente, un client ou un produit pour alimenter le tableau de bord.</p></div>:<div className="recent-list">{allRows.slice(-5).reverse().map(r=><div key={r.id}><span className="recent-dot">•</span><span><b>{r.name||r.description||r.number||"Nouvel élément"}</b><small>{new Date(r.createdAt || r.date || Date.now()).toLocaleString("fr-HT")}</small></span></div>)}</div>}</section></div>
          <div className="notice-banner"><b>Base Neon · démonstration ouverte</b><span>Les données affichées proviennent de PostgreSQL. Cet espace est temporairement accessible sans authentification, selon votre demande.</span></div>
        </> : <>
          <div className="page-heading"><div><p className="eyebrow">GESTION · OMNIKÈS</p><h1>{active.title}</h1><p className="muted">{active.description}</p></div><button className="btn-gold" onClick={openNew}>＋ Ajouter {active.singular}</button></div>
          <div className="module-toolbar"><div className="search-box"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={`Rechercher dans ${active.title.toLowerCase()}...`}/></div><div className="toolbar-right"><span>{rows.length} élément(s)</span><button className="btn-outline" onClick={exportCsv}>↓ Exporter CSV</button></div></div>
          {notice && <div className="success-note">{notice}</div>}
          <section className="surface table-surface">{rows.length===0?<div className="empty-state"><span>{active.icon}</span><b>Aucun {active.singular} enregistré</b><p>Commencez par ajouter un élément. Vous pourrez le modifier ou le supprimer à tout moment.</p><button className="btn-outline" onClick={openNew}>＋ Créer le premier élément</button></div>:<div className="table-wrap"><table><thead><tr>{active.fields.slice(0,5).map(f=><th key={f.key}>{f.label}</th>)}<th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}>{active.fields.slice(0,5).map(f=><td key={f.key}>{f.key==="total"||f.key==="amount"||f.key==="price"?money(Number(row[f.key]||0)):row[f.key]||"—"}</td>)}<td><div className="row-actions">{["clients","fournisseurs","produits","etablissements"].includes(moduleId) ? <><button onClick={()=>openEdit(row)}>Modifier</button><button className="danger" onClick={()=>remove(row.id)}>Désactiver</button></> : <span className="muted">Validé</span>}</div></td></tr>)}</tbody></table></div>}</section>
          {showForm && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false)}}><form className="entry-modal" onSubmit={save}><div className="modal-head"><div><p className="eyebrow">FORMULAIRE</p><h2>{editing?"Modifier":"Ajouter"} {active.singular}</h2></div><button type="button" className="close-btn" onClick={()=>setShowForm(false)}>×</button></div><div className="form-grid">{active.fields.map(field=><label key={field.key}>{field.label}{field.required&&" *"}<input required={field.required} type={field.type||"text"} value={form[field.key]||""} onChange={e=>setForm(v=>({...v,[field.key]:e.target.value}))}/></label>)}</div><div className="modal-actions"><button type="button" className="btn-outline" onClick={()=>setShowForm(false)}>Annuler</button><button className="btn-gold" type="submit">Enregistrer</button></div></form></div>}
          <div className="notice-banner"><b>Stockage local temporaire</b><span>Ces données de démonstration sont enregistrées dans le navigateur utilisé. L'intégration aux tables Neon sera raccordée dans une étape dédiée, après validation du schéma et du projet de base de données.</span></div>
        </>}
      </div>
    </main>
  </div>;
}

function Stat({title,value,icon,tone,detail}:{title:string;value:string;icon:string;tone:string;detail:string}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><p>{title}</p><strong>{value}</strong><small>{detail}</small></div>;
}
