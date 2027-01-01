import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataBR, STATUS } from "@/lib/format";
import { Status } from "@/components/Status";

const ABAS = [
  ["todas", "Todas"],
  ["producao", "Em produção"],
  ["pronta", "Prontas"],
  ["entregue", "Entregues"],
  ["solicitada", "Solicitações"],
  ["cancelada", "Canceladas"],
];

export default async function ListaOS({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  const { s = "todas", q = "" } = await searchParams;
  const { supabase, perfil } = await getSessao();
  const valores = perfil ? perfil.papel !== "producao" : false;
  let query = supabase
    .from("os")
    .select("id, numero, paciente, status, origem, total, created_at, clientes(nome), os_itens(material, elementos, qtd)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (s !== "todas") query = query.eq("status", s);
  if (q.trim()) query = query.or(`numero.ilike.%${q.trim()}%,paciente.ilike.%${q.trim()}%`);
  const { data } = await query;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="h1">Ordens de serviço</h1>
          <p className="text-muted text-[15px]">Todas as OS abertas pela equipe e pelos clientes no portal.</p>
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="s" value={s} />
          <input name="q" defaultValue={q} aria-label="Buscar" placeholder="Nº da OS ou paciente" className="input w-64" />
          <button className="btn">Buscar</button>
        </form>
      </div>
      <nav aria-label="Filtrar por status" className="flex flex-wrap gap-1.5 border-b border-line">
        {ABAS.map(([k, l]) => (
          <Link key={k} href={`/admin/os?s=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`} aria-current={s === k ? "page" : undefined}
            className={`h-11 px-3.5 flex items-center -mb-px text-[14.5px] border-b-2 ${s === k ? "border-brand font-semibold" : "border-transparent text-muted"}`}>{l}</Link>
        ))}
      </nav>
      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[860px]">
            <thead><tr><th>Nº OS</th><th>Abertura</th><th>Cliente</th><th>Paciente</th><th>Material · elementos</th><th>Origem</th><th>Status</th>{valores && <th className="text-right">Valor</th>}</tr></thead>
            <tbody>
              {(data ?? []).map((o) => (
                <tr key={o.id}>
                  <td className="whitespace-nowrap"><Link href={`/admin/os/${o.id}`} className="font-semibold text-brand-dark">{o.numero ?? "Sem nº"}</Link></td>
                  <td className="whitespace-nowrap">{dataBR(o.created_at)}</td>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  <td>{(o.clientes as any)?.nome}</td>
                  <td>{o.paciente}</td>
                  <td className="text-[13.5px]">{(o.os_itens ?? []).map((i) => `${i.material}${i.elementos?.length ? " · " + i.elementos.join(", ") : ` (${i.qtd})`}`).join(" + ")}</td>
                  <td>{o.origem === "portal" ? "Portal" : "Equipe"}</td>
                  <td><Status s={o.status} /></td>
                  {valores && <td className="text-right whitespace-nowrap">{brl(o.total)}</td>}
                </tr>
              ))}
              {!data?.length && <tr><td colSpan={8} className="text-center text-muted py-10">Nenhuma OS {s !== "todas" ? `com status “${STATUS[s]?.label}”` : ""} encontrada.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
