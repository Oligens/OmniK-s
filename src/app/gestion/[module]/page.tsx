import ErpApp from "@/components/erp-app";

const allowed = ["clients","fournisseurs","produits","ventes","achats","stocks","caisse","comptabilite","rapports","employes","etablissements","parametres"];

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  if (!allowed.includes(module)) return <main style={{padding:40}}>Module introuvable. <a href="/dashboard">Retour au tableau de bord</a></main>;
  return <ErpApp moduleId={module} />;
}
