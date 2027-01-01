import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { ClienteForm } from "@/components/ClienteForm";
import { ClienteDocs } from "@/components/ClienteDocs";
import { brl, dataBR } from "@/lib/format";
import { Status } from "@/components/Status";

export default async function Cliente({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await getSessao();
  const { data: c } = await supabase.from("clientes").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const [tabelas, docs, acessos, os] = await Promise.all([
    supabase.from("tabelas_preco").select("id, nome").order("nome"),
    supabase.from("cliente_documentos").select("*").eq("cliente_id", id).order("created_at"),
    supabase.from("perfis").select("id, nome, email, ativo").eq("cliente_id", id),
    supabase.from("os").select("id, numero, paciente, status, total, created_at").eq("cliente_id", id).order("created_at", { ascending: false }).limit(10),
  ]);
  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href="/admin/clientes" className="text-sm font-semibold text-brand-dark">← Clientes</Link>
        <div className="flex flex-wrap items-center gap-3"><h1 className="h1">{c.nome}</h1><span className="chip bg-soft text-[#3A414B]">{c.codigo}</span></div>
      </div>
      <div className="flex flex-wrap gap-6 items-start">
        <div className="flex-[2_1_600px] min-w-0"><ClienteForm inicial={c} tabelas={tabelas.data ?? []} /></div>
        <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-5">
          <ClienteDocs clienteId={c.id} docs={docs.data ?? []} />
          <section className="card p-5 flex flex-col gap-3">
            <h2 className="text-[17px] font-semibold">Acesso ao portal</h2>
            {(acessos.data ?? []).map((a) => (
              <div key={a.id} className="flex justify-between gap-2 text-sm px-3 py-2.5 rounded-xl bg-[#F6F7F9]"><span className="break-all">{a.email}</span><span className={a.ativo ? "text-green-800 font-semibold" : "text-muted"}>{a.ativo ? "Ativo" : "Bloqueado"}</span></div>
            ))}
            {!acessos.data?.length && <p className="text-sm text-muted">Este cliente ainda não tem acesso ao portal.</p>}
            {perfil?.papel === "admin" && <Link href={`/admin/usuarios?cliente=${c.id}`} className="btn">Criar acesso para este cliente</Link>}
          </section>
          <section className="card p-5 flex flex-col gap-3">
            <h2 className="text-[17px] font-semibold">Últimas OS</h2>
            {(os.data ?? []).map((o) => (
              <Link key={o.id} href={`/admin/os/${o.id}`} className="flex justify-between items-center gap-2 text-sm">
                <span><span className="font-semibold text-brand-dark">{o.numero ?? "Solicitação"}</span> · {o.paciente}<span className="block text-xs text-muted">{dataBR(o.created_at)} · {brl(o.total)}</span></span>
                <Status s={o.status} />
              </Link>
            ))}
            {!os.data?.length && <p className="text-sm text-muted">Nenhuma OS ainda.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
