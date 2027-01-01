import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";

export default async function Clientes({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const { supabase } = await getSessao();
  let query = supabase.from("clientes").select("id, codigo, nome, cnpj, cpf, cidade, regiao, responsavel, ativo, tabelas_preco(nome)").order("nome");
  if (q.trim()) query = query.or(`nome.ilike.%${q.trim()}%,codigo.ilike.%${q.trim()}%,cnpj.ilike.%${q.trim()}%,cpf.ilike.%${q.trim()}%`);
  const { data } = await query;
  const ativos = (data ?? []).filter((c) => c.ativo).length;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5"><h1 className="h1">Clientes</h1><p className="text-muted text-[15px]">{ativos} {ativos === 1 ? "ativo" : "ativos"} · {(data?.length ?? 0) - ativos} {(data?.length ?? 0) - ativos === 1 ? "inativo" : "inativos"}</p></div>
        <div className="flex gap-2 flex-wrap">
          <form className="flex gap-2"><input name="q" defaultValue={q} aria-label="Buscar cliente" placeholder="Nome, código, CNPJ ou CPF" className="input w-64" /><button className="btn">Buscar</button></form>
          <Link href="/admin/clientes/novo" className="btn-primary">+ Novo cliente</Link>
        </div>
      </div>
      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[860px]">
            <thead><tr><th>Código</th><th>Cliente</th><th>CNPJ / CPF</th><th>Cidade</th><th>Tabela</th><th>Responsável</th><th>Status</th></tr></thead>
            <tbody>
              {(data ?? []).map((c) => (
                <tr key={c.id}>
                  <td className="whitespace-nowrap">{c.codigo}</td>
                  <td><Link href={`/admin/clientes/${c.id}`} className="font-semibold text-brand-dark">{c.nome}</Link></td>
                  <td className="whitespace-nowrap">{c.cnpj || c.cpf || "—"}</td>
                  <td>{c.cidade || "—"}</td>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  <td>{(c.tabelas_preco as any)?.nome ?? "—"}</td>
                  <td>{c.responsavel || "—"}</td>
                  <td><span className={`chip ${c.ativo ? "bg-green-50 text-green-800" : "bg-slate-100 text-slate-700"}`}>{c.ativo ? "Ativo" : "Inativo"}</span></td>
                </tr>
              ))}
              {!data?.length && <tr><td colSpan={7} className="text-center text-muted py-10">Nenhum cliente cadastrado. <Link href="/admin/clientes/novo" className="font-semibold text-brand-dark">Cadastrar o primeiro</Link></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
