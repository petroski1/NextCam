import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import { Sair } from "@/components/Sair";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, perfil } = await getSessao();
  if (!user || !perfil) redirect("/login");
  if (perfil.trocar_senha) redirect("/trocar-senha");
  if (perfil.papel !== "cliente") redirect("/admin");
  const { data: cliente } = await supabase.from("clientes").select("nome").eq("id", perfil.cliente_id!).maybeSingle();
  const nomeBase: string = cliente?.nome ?? perfil.nome;
  const iniciais = nomeBase.split(" ").filter((p: string) => p.length > 2).map((p: string) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-line px-6 lg:px-10 flex flex-wrap items-center gap-x-8 gap-y-3 py-3">
        <Link href="/portal"><Logo /></Link>
        <nav aria-label="Menu do portal" className="flex flex-wrap gap-6 text-[15px] font-medium text-muted">
          <Link href="/portal" className="hover:text-ink">Meus pedidos</Link>
          <Link href="/portal/novo" className="hover:text-ink">Enviar novo caso</Link>
          <Link href="/portal/faturas" className="hover:text-ink">Faturas</Link>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-brand-soft text-brand-dark flex items-center justify-center text-[13px] font-bold">{iniciais}</div>
          <div className="flex flex-col"><span className="text-sm font-semibold">{cliente?.nome}</span><span className="text-xs text-muted">{perfil.nome} · <Sair className="hover:underline" /></span></div>
        </div>
      </header>
      <main className="w-full max-w-[1200px] mx-auto px-6 lg:px-10 pt-8 pb-12 flex flex-col gap-6">{children}</main>
    </div>
  );
}
