import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import { AdminNav } from "@/components/AdminNav";
import { Sair } from "@/components/Sair";
import { AvisoToast } from "@/components/AvisoToast";
import { PAPEIS } from "@/lib/format";
import { PODE } from "@/lib/perms";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, perfil } = await getSessao();
  if (!user || !perfil) redirect("/login");
  if (perfil.trocar_senha) redirect("/trocar-senha");
  if (perfil.papel === "cliente") redirect("/portal");
  const { count } = await supabase.from("os").select("id", { count: "exact", head: true }).eq("status", "solicitada");
  const pendentes = count ?? 0;
  const iniciais = perfil.nome.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-screen flex flex-wrap">
      <aside className="flex-[1_1_240px] max-w-full lg:max-w-[260px] bg-graphite px-3.5 py-6 flex flex-col gap-7">
        <div className="px-2"><Logo tom="escuro" /></div>
        <AdminNav pendentes={pendentes} papel={perfil.papel} />
        <div className="mt-auto flex items-center gap-3 px-2.5 pt-4 border-t border-[#3A414B]">
          <div className="w-9 h-9 rounded-full bg-[#3A414B] text-white flex items-center justify-center text-[13px] font-semibold">{iniciais}</div>
          <div className="flex flex-col flex-1 min-w-0">
            <span className="text-sm text-white font-semibold truncate">{perfil.nome}</span>
            <span className="text-xs text-[#C3C9D1]">{PAPEIS[perfil.papel]} · <Sair className="underline-offset-2 hover:underline" /></span>
          </div>
        </div>
      </aside>
      <main className="flex-[999_1_560px] min-w-0 flex flex-col">
        <header className="flex flex-wrap items-center gap-4 px-6 lg:px-10 py-4 bg-white border-b border-line">
          <form action="/admin/os" className="flex-[1_1_320px] max-w-xl flex items-center gap-2.5 h-11 px-3.5 border border-line rounded-xl bg-[#F6F7F9]">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5A6270" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
            <input aria-label="Buscar" name="q" type="search" placeholder="Buscar nº da OS ou paciente" className="flex-1 bg-transparent outline-none text-[14.5px]" />
          </form>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/admin/solicitacoes" aria-label={`${pendentes} solicitações novas`} className="relative w-11 h-11 rounded-xl border border-line bg-white flex items-center justify-center">
              {pendentes > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-orange-700 text-white text-[11.5px] font-bold flex items-center justify-center">{pendentes}</span>}
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#3A414B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg>
            </Link>
            {PODE.criarOS(perfil.papel) && <Link href="/admin/os/nova" className="btn-primary">+ Nova OS</Link>}
          </div>
        </header>
        <div className="px-6 lg:px-10 pt-8 pb-12 flex flex-col gap-6">{children}</div>
        <AvisoToast />
      </main>
    </div>
  );
}
