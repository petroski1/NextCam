import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Entrar() {
  const { user, perfil } = await getSessao();
  if (!user || !perfil) redirect("/login");
  if (perfil.trocar_senha) redirect("/trocar-senha");
  redirect(perfil.papel === "cliente" ? "/portal" : "/admin");
}
