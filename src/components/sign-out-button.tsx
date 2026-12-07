"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignOutButton() {
  const router=useRouter();
  return <>
    <button className="signout" onClick={async()=>{await authClient.signOut();router.replace("/auth/sign-in");router.refresh();}}>Se déconnecter</button>
    <style jsx>{`.signout{border:1px solid #dbe2ec;background:white;padding:10px 13px;border-radius:11px;color:#52627a;cursor:pointer}`}</style>
  </>;
}
