import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataCurta, FATURA, hojeSP, isoData } from "@/lib/format";
import { PODE } from "@/lib/perms";
import { Lembrete } from "@/components/Lembrete";
import { BotaoWhats } from "@/components/BotaoWhats";
import { linkWhats, mensagemCobranca, telefoneWhats } from "@/lib/whatsapp";
import { headers } from "next/headers";

export default async function Devedores() {
  const { supabase, perfil } = await getSessao();
  if (!perfil || !PODE.verFaturas(perfil.papel)) redirect("/admin");
  const hoje = isoData(hojeSP());
  const h = await headers();
  const base = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const [{ data: abertas }, { data: semFatura }, { data: config }] = await Promise.all([
    supabase.from("faturas").select("id, numero, total, vencimento, cliente_id, clientes(nome, email, celular, telefone)").eq("status", "aberta").order("vencimento"),
    supabase.from("os").select("cliente_id, total, clientes(nome)").in("status", ["pronta", "entregue"]).is("fatura_id", null),
    supabase.from("configuracoes").select("pix_chave, pix_nome, pix_cidade, mensagem_cobranca").eq("id", 1).maybeSingle(),
  ]);
  const lista = abertas ?? [];
  const vencidas = lista.filter((f) => f.vencimento < hoje);
  const totalAberto = lista.reduce((t, f) => t + Number(f.total), 0);
  const totalVencido = vencidas.reduce((t, f) => t + Number(f.total), 0);
  const aFaturar: Record<string, { nome: string; total: number; qtd: number; id: string }> = {};
  (semFatura ?? []).forEach((o) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const nome = (o.clientes as any)?.nome ?? "";
    aFaturar[o.cliente_id] ??= { nome, total: 0, qtd: 0, id: o.cliente_id };
    aFaturar[o.cliente_id].total += Number(o.total);
    aFaturar[o.cliente_id].qtd += 1;
  });
  const totalAFaturar = Object.values(aFaturar).reduce((t, c) => t + c.total, 0);
  const dias = (v: string) => Math.round((new Date(hoje).getTime() - new Date(v).getTime()) / 86400000);

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="h1">Devedores</h1>
        <p className="text-muted text-[15px]">Faturas em aberto e OS finalizadas que ainda não foram faturadas. O botão do WhatsApp abre a conversa com o cliente e a mensagem de cobrança pronta.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <div className="rounded-2xl bg-graphite p-5 flex flex-col gap-1.5"><span className="text-[13.5px] text-[#C3C9D1]">Faturas em aberto</span><span className="font-display text-[30px] font-semibold text-white">{brl(totalAberto)}</span><span className="text-[13px] text-[#C3C9D1]">{lista.length} fatura(s)</span></div>
        <div className="card p-5 flex flex-col gap-1.5 border-orange-200"><span className="text-[13.5px] text-orange-800 font-semibold">Vencido</span><span className="font-display text-[30px] font-semibold text-orange-800">{brl(totalVencido)}</span><span className="text-[13px] text-orange-800">{vencidas.length} fatura(s)</span></div>
        <div className="card p-5 flex flex-col gap-1.5"><span className="text-[13.5px] text-muted">A faturar (OS prontas sem fatura)</span><span className="font-display text-[30px] font-semibold">{brl(totalAFaturar)}</span><span className="text-[13px] text-muted">{Object.keys(aFaturar).length} cliente(s)</span></div>
      </div>
      <section className="card overflow-hidden">
        <h2 className="text-[17px] font-semibold px-5 py-4">Faturas em aberto</h2>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[860px]">
            <thead><tr><th>Cliente</th><th>Fatura</th><th>Vencimento</th><th>Situação</th><th className="text-right">Valor</th><th className="text-right"><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>
              {lista.map((f) => {
                const venc = f.vencimento < hoje;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const cli = f.clientes as any;
                const tel = telefoneWhats(cli?.celular, cli?.telefone);
                const texto = mensagemCobranca(config, cli?.nome ?? "", f, venc ? dias(f.vencimento) : 0, `${base}/portal/faturas?f=${f.id}`);
                return (
                  <tr key={f.id}>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    <td className="font-semibold">{(f.clientes as any)?.nome}</td>
                    <td className="whitespace-nowrap"><Link className="text-brand-dark font-semibold" href={`/admin/faturas/${f.id}`}>{f.numero}</Link></td>
                    <td className="whitespace-nowrap">{dataCurta(f.vencimento)}</td>
                    <td><span className={`chip ${venc ? FATURA.vencida.cls : FATURA.aberta.cls}`}>{venc ? `Vencida há ${dias(f.vencimento)} dia(s)` : "Em aberto"}</span></td>
                    <td className={`text-right whitespace-nowrap font-semibold ${venc ? "text-orange-800" : ""}`}>{brl(f.total)}</td>
                    <td className="text-right"><div className="flex gap-2 justify-end"><BotaoWhats compacto href={linkWhats(tel, texto)} semNumero={!tel} /><Lembrete faturaId={f.id} /></div></td>
                  </tr>
                );
              })}
              {!lista.length && <tr><td colSpan={6} className="text-center text-muted py-8">Nenhuma fatura em aberto.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {Object.keys(aFaturar).length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="text-[17px] font-semibold px-5 py-4">A faturar</h2>
          <div className="overflow-x-auto">
            <table className="tbl min-w-[520px]">
              <thead><tr><th>Cliente</th><th className="text-right">OS prontas</th><th className="text-right">Valor</th><th className="text-right"><span className="sr-only">Ação</span></th></tr></thead>
              <tbody>
                {Object.values(aFaturar).sort((a, b) => b.total - a.total).map((c) => (
                  <tr key={c.id}><td className="font-semibold">{c.nome}</td><td className="text-right">{c.qtd}</td><td className="text-right whitespace-nowrap">{brl(c.total)}</td><td className="text-right"><Link className="btn h-9" href={`/admin/extratos?cliente=${c.id}&de=2000-01-01&ate=${hoje}`}>Abrir extrato</Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
