import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataBR } from "@/lib/format";
import { Status } from "@/components/Status";

export default async function Painel() {
  const { supabase, perfil } = await getSessao();
  const hoje = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  hoje.setHours(0, 0, 0, 0);
  const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString();

  const [solic, producao, prontas, mes, ultimas, materiais, estoque] = await Promise.all([
    supabase.from("os").select("id", { count: "exact", head: true }).eq("status", "solicitada"),
    supabase.from("os").select("id", { count: "exact", head: true }).eq("status", "producao"),
    supabase.from("os").select("id", { count: "exact", head: true }).eq("status", "pronta"),
    supabase.from("os").select("total, status").gte("created_at", inicioMes).in("status", ["recebida", "producao", "pronta", "entregue"]),
    supabase.from("os").select("id, numero, paciente, status, total, created_at, clientes(nome)").order("created_at", { ascending: false }).limit(6),
    supabase.from("os_itens").select("material, qtd, os!inner(created_at, status)").gte("os.created_at", inicioMes).in("os.status", ["recebida", "producao", "pronta", "entregue"]),
    supabase.from("estoque_itens").select("nome, quantidade, minimo, unidade").eq("ativo", true),
  ]);
  const baixos = (estoque.data ?? []).filter((e) => Number(e.quantidade) <= Number(e.minimo));
  const totalMes = (mes.data ?? []).reduce((t, o) => t + Number(o.total), 0);
  const porMaterial: Record<string, number> = {};
  (materiais.data ?? []).forEach((i) => (porMaterial[i.material] = (porMaterial[i.material] ?? 0) + i.qtd));
  const maxMat = Math.max(1, ...Object.values(porMaterial));
  const nSolic = solic.count ?? 0;
  const valores = perfil?.papel !== "producao";

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="h1">Olá, {perfil?.nome.split(" ")[0]}</h1>
        <p className="text-muted text-[15px]">Resumo da produção deste mês.</p>
      </div>
      {nSolic > 0 && (
        <Link href="/admin/solicitacoes" className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 rounded-2xl bg-orange-50 border border-orange-200">
          <span className="flex items-center gap-3 text-[15px] text-orange-900">
            <span className="min-w-7 h-7 px-2 rounded-full bg-orange-700 text-white text-[13px] font-bold flex items-center justify-center">{nSolic}</span>
            <strong>{nSolic === 1 ? "Nova solicitação do portal" : "Novas solicitações do portal"}</strong> aguardando conferência
          </span>
          <span className="text-sm font-semibold text-orange-800">Conferir agora →</span>
        </Link>
      )}
      {baixos.length > 0 && (
        <Link href="/admin/estoque" className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 rounded-2xl bg-red-50 border border-red-200">
          <span className="text-[15px] text-red-900">
            <strong>Estoque baixo:</strong>{" "}
            {baixos.slice(0, 3).map((e) => `${e.nome} (${Number(e.quantidade).toLocaleString("pt-BR")} ${e.unidade ?? ""})`).join(" · ")}
            {baixos.length > 3 ? ` e mais ${baixos.length - 3}` : ""}
          </span>
          <span className="text-sm font-semibold text-red-800">Ver estoque →</span>
        </Link>
      )}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {[
          ["Solicitações novas", nSolic],
          ["Em produção", producao.count ?? 0],
          ["Prontas para entrega", prontas.count ?? 0],
        ].map(([l, v]) => (
          <div key={l as string} className="card p-5 flex flex-col gap-2">
            <span className="text-[13.5px] text-muted font-medium">{l}</span>
            <span className="font-display text-[34px] font-semibold">{v}</span>
          </div>
        ))}
        {valores && <div className="rounded-2xl bg-graphite p-5 flex flex-col gap-2">
          <span className="text-[13.5px] text-[#C3C9D1] font-medium">Produzido no mês</span>
          <span className="font-display text-[30px] font-semibold text-white">{brl(totalMes)}</span>
        </div>}
      </div>
      <div className="flex flex-wrap gap-6 items-start">
        <section className="card flex-[2_1_560px] min-w-0 overflow-hidden">
          <div className="flex justify-between items-center px-5 py-4">
            <h2 className="text-[17px] font-semibold">Últimas ordens de serviço</h2>
            <Link href="/admin/os" className="text-sm font-semibold text-brand-dark">Ver todas</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="tbl min-w-[600px]">
              <thead><tr><th>Nº OS</th><th>Cliente</th><th>Paciente</th><th>Status</th>{valores && <th className="text-right">Valor</th>}</tr></thead>
              <tbody>
                {(ultimas.data ?? []).map((o) => (
                  <tr key={o.id}>
                    <td className="whitespace-nowrap"><Link className="font-semibold text-brand-dark" href={`/admin/os/${o.id}`}>{o.numero ?? "Sem nº"}</Link><div className="text-xs text-muted">{dataBR(o.created_at)}</div></td>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    <td>{(o.clientes as any)?.nome}</td>
                    <td>{o.paciente}</td>
                    <td><Status s={o.status} /></td>
                    {valores && <td className="text-right whitespace-nowrap">{brl(o.total)}</td>}
                  </tr>
                ))}
                {!ultimas.data?.length && <tr><td colSpan={5} className="text-center text-muted py-10">Nenhuma OS ainda. <Link className="text-brand-dark font-semibold" href="/admin/os/nova">Abrir a primeira</Link></td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card flex-[1_1_280px] p-5 flex flex-col gap-4">
          <h2 className="text-[17px] font-semibold">Material produzido no mês</h2>
          {Object.keys(porMaterial).length === 0 && <p className="text-sm text-muted">Sem produção registrada neste mês.</p>}
          {Object.entries(porMaterial).sort((a, b) => b[1] - a[1]).map(([m, q]) => (
            <div key={m} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm"><span>{m}</span><span className="font-semibold">{q} {q === 1 ? "elemento" : "elementos"}</span></div>
              <div className="h-2 rounded bg-soft"><div className="h-2 rounded bg-brand" style={{ width: `${(q / maxMat) * 100}%` }} /></div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
