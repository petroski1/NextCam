import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataCurta, hojeSP, isoData, mesAtual } from "@/lib/format";
import { PODE } from "@/lib/perms";
import { BotaoImprimir } from "@/components/BotaoImprimir";

const ABAS = [["entradas", "Entradas"], ["material", "Material produzido"], ["devedores", "Devedores"]];

export default async function Relatorios({ searchParams }: { searchParams: Promise<{ de?: string; ate?: string; aba?: string }> }) {
  const sp = await searchParams;
  const { supabase, perfil } = await getSessao();
  if (!perfil || !PODE.verValores(perfil.papel)) redirect("/admin");
  const mes = mesAtual();
  const de = sp.de || mes.de;
  const ate = sp.ate || mes.ate;
  const aba = sp.aba || "entradas";
  const ini = `${de}T00:00:00-03:00`, fim = `${ate}T23:59:59-03:00`;
  const q = (a: string) => `/admin/relatorios?aba=${a}&de=${de}&ate=${ate}`;

  let corpo: React.ReactNode = null;

  if (aba === "entradas") {
    const { data } = await supabase.from("os").select("created_at, origem, total, status").gte("created_at", ini).lte("created_at", fim).not("status", "in", "(recusada,cancelada)");
    const lista = data ?? [];
    const dias = (new Date(ate).getTime() - new Date(de).getTime()) / 86400000;
    const chave = (d: string) => {
      const x = new Date(new Date(d).toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      return dias > 62 ? `${String(x.getMonth() + 1).padStart(2, "0")}/${x.getFullYear()}` : `${String(x.getDate()).padStart(2, "0")}/${String(x.getMonth() + 1).padStart(2, "0")}`;
    };
    const grupos: Record<string, number> = {};
    lista.forEach((o) => (grupos[chave(o.created_at)] = (grupos[chave(o.created_at)] ?? 0) + 1));
    const max = Math.max(1, ...Object.values(grupos));
    const portal = lista.filter((o) => o.origem === "portal").length;
    const valor = lista.reduce((t, o) => t + Number(o.total), 0);
    corpo = (
      <div className="flex flex-wrap gap-6 items-start">
        <section className="card flex-[2_1_520px] min-w-0 p-6 flex flex-col gap-4">
          <div className="flex justify-between items-baseline"><h2 className="text-[17px] font-semibold">OS abertas por {dias > 62 ? "mês" : "dia"}</h2><span className="text-sm text-muted">{lista.length} OS no período</span></div>
          {!lista.length && <p className="text-sm text-muted">Nenhuma OS aberta no período.</p>}
          <div className="flex flex-col gap-2">
            {Object.entries(grupos).map(([k, v]) => (
              <div key={k} className="flex items-center gap-3 text-sm"><span className="w-14 text-muted tabular-nums">{k}</span><div className="flex-1 h-5 rounded bg-soft"><div className="h-5 rounded bg-brand" style={{ width: `${(v / max) * 100}%` }} /></div><span className="w-8 text-right font-semibold tabular-nums">{v}</span></div>
            ))}
          </div>
        </section>
        <section className="card flex-[1_1_300px] p-6 flex flex-col gap-3 text-[14.5px]">
          <h2 className="text-[17px] font-semibold">Resumo</h2>
          <div className="flex h-3.5 rounded-full overflow-hidden bg-[#9AA2AD]"><div className="bg-brand" style={{ width: `${lista.length ? (portal / lista.length) * 100 : 0}%` }} /></div>
          <div className="flex justify-between"><span>Pelo portal do cliente</span><span className="font-semibold">{portal}</span></div>
          <div className="flex justify-between"><span>Pela equipe</span><span className="font-semibold">{lista.length - portal}</span></div>
          <div className="h-px bg-[#E6E9ED]" />
          <div className="flex justify-between"><span className="text-muted">Valor das OS</span><span className="font-semibold">{brl(valor)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Ticket médio</span><span className="font-semibold">{brl(lista.length ? valor / lista.length : 0)}</span></div>
        </section>
      </div>
    );
  } else if (aba === "material") {
    const { data } = await supabase.from("os_itens").select("material, qtd, total, os_id, os!inner(created_at, status)").gte("os.created_at", ini).lte("os.created_at", fim).in("os.status", ["producao", "pronta", "entregue"]);
    const por: Record<string, { el: number; os: Set<string>; v: number }> = {};
    (data ?? []).forEach((i) => { por[i.material] ??= { el: 0, os: new Set(), v: 0 }; por[i.material].el += i.qtd; por[i.material].os.add(i.os_id); por[i.material].v += Number(i.total); });
    const linhas = Object.entries(por).sort((a, b) => b[1].el - a[1].el);
    const totEl = linhas.reduce((t, [, x]) => t + x.el, 0);
    corpo = (
      <section className="card overflow-hidden">
        <h2 className="text-[17px] font-semibold px-5 py-4">Material usado no período</h2>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[560px]">
            <thead><tr><th>Material</th><th className="text-right">Elementos</th><th className="text-right">Participação</th><th className="text-right">OS</th><th className="text-right">Valor</th></tr></thead>
            <tbody>
              {linhas.map(([m, x]) => <tr key={m}><td className="font-semibold">{m}</td><td className="text-right">{x.el}</td><td className="text-right">{totEl ? Math.round((x.el / totEl) * 100) : 0}%</td><td className="text-right">{x.os.size}</td><td className="text-right whitespace-nowrap">{brl(x.v)}</td></tr>)}
              {!linhas.length && <tr><td colSpan={5} className="text-center text-muted py-8">Sem produção no período.</td></tr>}
              {linhas.length > 0 && <tr><td className="font-bold">Total</td><td className="text-right font-bold">{totEl}</td><td /><td /><td className="text-right font-bold whitespace-nowrap">{brl(linhas.reduce((t, [, x]) => t + x.v, 0))}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    );
  } else {
    const hoje = isoData(hojeSP());
    const { data } = await supabase.from("faturas").select("total, vencimento, cliente_id, clientes(nome)").eq("status", "aberta");
    const por: Record<string, { nome: string; v: number; venc: boolean }> = {};
    (data ?? []).forEach((f) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      por[f.cliente_id] ??= { nome: (f.clientes as any)?.nome, v: 0, venc: false };
      por[f.cliente_id].v += Number(f.total);
      if (f.vencimento < hoje) por[f.cliente_id].venc = true;
    });
    const linhas = Object.values(por).sort((a, b) => b.v - a.v);
    const max = Math.max(1, ...linhas.map((l) => l.v));
    corpo = (
      <section className="card p-6 flex flex-col gap-4">
        <div className="flex justify-between items-baseline"><h2 className="text-[17px] font-semibold">Valores em aberto por cliente</h2><Link href="/admin/devedores" className="text-sm font-semibold text-brand-dark">Abrir lista de devedores</Link></div>
        {!linhas.length && <p className="text-sm text-muted">Nenhuma fatura em aberto.</p>}
        {linhas.map((l) => (
          <div key={l.nome} className="flex flex-col gap-1.5"><div className="flex justify-between text-sm"><span>{l.nome}{l.venc && <span className="text-orange-800 font-semibold"> · vencido</span>}</span><span className="font-semibold">{brl(l.v)}</span></div><div className="h-2.5 rounded bg-soft"><div className={`h-2.5 rounded ${l.venc ? "bg-orange-700" : "bg-brand"}`} style={{ width: `${(l.v / max) * 100}%` }} /></div></div>
        ))}
      </section>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5"><h1 className="h1">Relatórios</h1><p className="text-muted text-[15px]">Período de {dataCurta(de)} a {dataCurta(ate)}.</p></div>
        <form className="flex flex-wrap gap-3 items-end print:hidden">
          <input type="hidden" name="aba" value={aba} />
          <div className="flex flex-col gap-1.5"><label htmlFor="de" className="label">De</label><input id="de" name="de" type="date" defaultValue={de} className="input w-44" /></div>
          <div className="flex flex-col gap-1.5"><label htmlFor="ate" className="label">Até</label><input id="ate" name="ate" type="date" defaultValue={ate} className="input w-44" /></div>
          <button className="btn-primary">Atualizar</button>
          <BotaoImprimir />
        </form>
      </div>
      <nav className="flex flex-wrap gap-1.5 border-b border-line print:hidden">
        {ABAS.map(([k, l]) => <Link key={k} href={q(k)} aria-current={aba === k ? "page" : undefined} className={`h-11 px-3.5 flex items-center -mb-px text-[14.5px] border-b-2 ${aba === k ? "border-brand font-semibold" : "border-transparent text-muted"}`}>{l}</Link>)}
      </nav>
      {corpo}
    </>
  );
}
