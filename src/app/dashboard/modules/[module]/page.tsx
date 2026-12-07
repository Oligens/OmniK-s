import Link from "next/link";
import { notFound } from "next/navigation";

const moduleInfo: Record<string, { title: string; eyebrow: string; description: string; icon: string; features: string[]; columns: string[]; empty: string }> = {
  products: { title: "Produits & services", eyebrow: "CATALOGUE", description: "Centralisez les articles et services vendus par votre entreprise, leurs prix, catégories et unités de mesure.", icon: "◇", features: ["Fiches produits et services", "Catégories et unités", "Prix de vente et coût d'achat", "Codes SKU et codes-barres"], columns: ["Référence", "Désignation", "Catégorie", "Prix de vente", "Statut"], empty: "Votre catalogue apparaîtra ici lorsque la base de données sera connectée." },
  inventory: { title: "Gestion des stocks", eyebrow: "LOGISTIQUE", description: "Suivez les quantités disponibles, les entrées, les sorties, les transferts et les inventaires par établissement.", icon: "▤", features: ["État du stock par établissement", "Entrées et sorties", "Transferts internes", "Inventaires et ajustements"], columns: ["Référence", "Produit", "Établissement", "Quantité", "Alerte"], empty: "Aucun mouvement de stock à afficher pour le moment." },
  sales: { title: "Ventes & point de vente", eyebrow: "COMMERCE", description: "Préparez les ventes, gérez les tickets et suivez les paiements et les retours clients.", icon: "▣", features: ["Interface de point de vente", "Tickets et factures", "Paiements multiples", "Retours et annulations contrôlés"], columns: ["N° vente", "Date", "Client", "Total", "Paiement"], empty: "Les ventes validées apparaîtront dans cet espace." },
  customers: { title: "Gestion des clients", eyebrow: "RELATION CLIENT", description: "Conservez les coordonnées, les conditions commerciales et l'historique des opérations de vos clients.", icon: "♙", features: ["Fiches et coordonnées", "Historique des ventes", "Soldes et créances", "Limites et conditions de crédit"], columns: ["Code", "Nom du client", "Téléphone", "Solde", "Statut"], empty: "Ajoutez vos clients lorsque l'accès sécurisé sera activé." },
  suppliers: { title: "Gestion des fournisseurs", eyebrow: "APPROVISIONNEMENT", description: "Organisez vos partenaires d'approvisionnement et consultez les achats et soldes associés.", icon: "⇄", features: ["Fiches fournisseurs", "Historique des achats", "Dettes fournisseurs", "Conditions de paiement"], columns: ["Code", "Fournisseur", "Téléphone", "Solde dû", "Statut"], empty: "Les fournisseurs enregistrés seront listés ici." },
  purchases: { title: "Achats & approvisionnements", eyebrow: "ACHATS", description: "Suivez le cycle d'achat, de la commande fournisseur à la réception et à la facture.", icon: "＋", features: ["Bons de commande", "Réceptions partielles", "Factures fournisseurs", "Retours d'achat"], columns: ["N° achat", "Fournisseur", "Date", "Montant", "État"], empty: "Aucune commande ou réception à afficher." },
  cash: { title: "Trésorerie & caisses", eyebrow: "FINANCE", description: "Suivez les caisses, les comptes bancaires, les encaissements, les décaissements et les transferts.", icon: "▱", features: ["Sessions de caisse", "Entrées et sorties", "Comptes bancaires", "Transferts et rapprochements"], columns: ["Référence", "Date", "Compte", "Opération", "Montant"], empty: "Les mouvements de trésorerie apparaîtront après connexion." },
  accounting: { title: "Comptabilité générale", eyebrow: "COMPTABILITÉ", description: "Préparez une comptabilité en partie double avec journaux, écritures, grand livre et balances.", icon: "≋", features: ["Plan comptable", "Journaux comptables", "Écritures débit / crédit", "Grand livre et balance"], columns: ["N° pièce", "Date", "Journal", "Libellé", "Débit / Crédit"], empty: "Aucune écriture comptable n'est disponible en mode aperçu." },
  reports: { title: "Rapports & analyses", eyebrow: "PILOTAGE", description: "Consultez les états de gestion et les indicateurs consolidés de votre entreprise.", icon: "▥", features: ["Rapport des ventes", "Marge et rentabilité", "État des stocks", "Balance et résultats"], columns: ["Rapport", "Période", "Dernière génération", "Format", "État"], empty: "Les rapports seront calculés à partir des opérations validées." },
  company: { title: "Entreprise & paramètres", eyebrow: "ADMINISTRATION", description: "Configurez l'identité de l'entreprise, ses établissements, ses membres et les règles de gestion.", icon: "⚙", features: ["Profil de l'entreprise", "Établissements", "Utilisateurs et rôles", "Préférences et numérotation"], columns: ["Élément", "Description", "Portée", "Configuration", "État"], empty: "La configuration de l'entreprise sera disponible après activation de l'authentification." },
};

export function generateStaticParams() {
  return Object.keys(moduleInfo).map((module) => ({ module }));
}

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const info = moduleInfo[module];
  if (!info) notFound();

  return (
    <div className="page-stack">
      <Link href="/dashboard" className="breadcrumb-link">← Tableau de bord</Link>
      <section className="module-hero">
        <div className="module-hero-icon">{info.icon}</div>
        <div><p className="eyebrow">{info.eyebrow}</p><h1>{info.title}</h1><p>{info.description}</p></div>
        <span className="coming-pill">Module en préparation</span>
      </section>
      <section className="module-detail-grid">
        <article className="surface-card">
          <div className="section-heading compact"><div><p className="eyebrow">FONCTIONNALITÉS</p><h2>Ce module comprend</h2></div></div>
          <div className="feature-list">{info.features.map((feature) => <div key={feature}><span>✓</span>{feature}</div>)}</div>
        </article>
        <article className="surface-card status-card"><p className="eyebrow">ÉTAT DU MODULE</p><div className="status-number">01</div><h3>Interface créée</h3><p>La structure de navigation et l'écran du module sont prêts. Le raccordement aux données et les actions métier seront réalisés dans une prochaine étape.</p><span className="status-line"><i /> Connexion aux données en attente</span></article>
      </section>
      <section className="surface-card data-card">
        <div className="section-heading compact"><div><p className="eyebrow">ESPACE DE DONNÉES</p><h2>Registre</h2><p>Les colonnes prévues pour ce module sont présentées ci-dessous.</p></div><span className="module-count">Aucune donnée chargée</span></div>
        <div className="table-scroll"><table><thead><tr>{info.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead></table></div>
        <div className="empty-state"><span className="empty-icon">{info.icon}</span><strong>{info.empty}</strong><small>Les données réelles ne sont pas simulées.</small></div>
      </section>
      <div className="notice-strip"><span>i</span><p>Pour protéger les données de chaque entreprise, l'ajout, la modification, la suppression et la validation des opérations restent désactivés tant que l'authentification et les droits d'accès ne sont pas configurés.</p></div>
    </div>
  );
}
