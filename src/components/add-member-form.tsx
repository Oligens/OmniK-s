"use client";
import { FormEvent,useState } from "react";

export default function AddMemberForm({companyId}:{companyId:string}) {
  const [email,setEmail]=useState("");const [role,setRole]=useState("seller");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage("");
    try{const response=await fetch(`/api/companies/${companyId}/members`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,role})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Opération impossible.");setMessage("Membre ajouté. Actualisez la page pour voir la liste.");setEmail("");}
    catch(error){setMessage(error instanceof Error?error.message:"Erreur.");}finally{setBusy(false);}}
  return <form onSubmit={submit}>
    <h3>Ajouter un membre existant</h3><p>La personne doit déjà avoir créé son compte OmniKès.</p>
    <div className="fields"><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="adresse@exemple.com"/><select value={role} onChange={e=>setRole(e.target.value)}><option value="seller">Vendeur</option><option value="cashier">Caissier</option><option value="stock_manager">Gestionnaire de stock</option><option value="accountant">Comptable</option><option value="supervisor">Superviseur</option><option value="viewer">Lecture seule</option><option value="admin">Administrateur</option></select><button disabled={busy}>{busy?"Ajout…":"Ajouter"}</button></div>
    {message&&<small role="status">{message}</small>}
    <style jsx>{`
      form{margin-top:26px;padding-top:22px;border-top:1px solid #e8edf4}h3{margin:0;font-size:15px}p{margin:5px 0 13px;color:#64748b;font-size:12px}
      .fields{display:grid;grid-template-columns:1.2fr 1fr auto;gap:8px}input,select{min-width:0;padding:11px;border:1px solid #dbe2ec;border-radius:10px;background:white}button{padding:11px 15px;border:0;border-radius:10px;background:#173f83;color:white;font-weight:800}small{display:block;margin-top:10px;color:#52627a}
      @media(max-width:640px){.fields{grid-template-columns:1fr}.fields button{width:100%}}
    `}</style>
  </form>;
}
