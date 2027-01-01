import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataBR, dataCurta, FATURA, hojeSP, isoData, mesAtual, situacaoFatura } from "@/lib/format";
import { PODE } from "@/lib/perms";
import { GerarFatura } from "@/components/GerarFatura";

export default async function Extratos({ searchParams }: { searchParams: Promise<{ cliente?: string; de?: string; ate?: string }> }) {
  const sp = await searchParams;
  const { supabase, perfil } = await getSessao();
  if (!perfil || !PODE.verFaturas(perfil.papel)) redirect("/admin");
  const mes = mesAtual();
  const de = sp.de || mes.de;
  const ate = sp.ate || mes.ate;
  const clienteId = sp.cliente || "";
  const [{ data: clientes }, { data: config }] = await Promise.all([
    supabase.from("clientes").select("id, nome, codigo").order("nome"),
    supabase.from("configuracoes").select("vencimento_dias").maybeSingle(),
  ]);
  const venc = hojeSP();
  venc.setDate(venc.getDate() + (config?.vencimento_dias ?? 10));

  let os: { id: string; numero: string | null; paciente: string; total: number; finalizada_em: string | null; fatura_id: string | null; os_itens: { material: string; qtd: number }[]; faturas: { numero: string } | null }[] = [];
  if (clienteId) {
    const { data } = await supabase
      .from("os")
      .select("id, numero, paciente, total, finalizada_em, fatura_id, os_itens(material, qtd), faturas(numero)")
      .eq("cliente_id", clienteId)
      .in("status", ["pronta", "entregue"])
      .gte("finalizada_em", `${de}T00:00:00-03:00`)
      .lte("finalizada_em", `${ate}T23:59:59-03:00`)
      .order("finalizada_em");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    os = (data ?? []) as any;
  }
  const semFatura = os.filter((o) => !o.fatura_id);
  const totalSem = semFatura.reduce((t, o) => t + Number(o.total), 0);
  const total = os.reduce((t, o) => t + Number(o.total), 0);
  const elementos = os.reduce((t, o) => t + o.os_itens.reduce((a, i) => a + i.qtd, 0), 0);

  let fq = supabase.from("faturas").select("id, numero, total, status, vencimento, periodo_inicio, periodo_fim, clientes(nome)").order("created_at", { ascending: false }).limit(30);
  if (clienteId) fq = fq.eq("cliente_id", clienteId);
  const { data: faturas } = await fq;

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="h1">Extratos e faturas</h1>
        <p className="text-muted text-[15px]">Escolha o cliente e o período para ver as OS finalizadas e gerar a fatura.</p>
      </div>
      <form className="card p-5 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5 flex-[2_1_260px]">
          <label htmlFor="cliente" className="label">Cliente</label>
          <select id="cliente" name="cliente" defaultValue={clienteId} className="input">
            <option value="">Escolha o cliente</option>
            {(clientes ?? []).map((c) => <option key={c.id} value={c.id}>{c.nome} · {c.codigo}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5"><label htmlFor="de" className="label">De</label><input id="de" name="de" type="date" defaultValue={de} className="input w-44" /></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="ate" className="label">Até</label><input id="ate" name="ate" type="date" defaultValue={ate} className="input w-44" /></div>
        <button className="btn-primary">Ver extrato</button>
        {clienteId && <Link className="btn" target="_blank" href={`/imprimir/extrato?cliente=${clienteId}&de=${de}&ate=${ate}`}>Imprimir extrato</Link>}
      </form>

      {clienteId && (
        <>
          {semFatura.length > 0 && PODE.financeiro(perfil.papel) && (
            <GerarFatura clienteId={clienteId} de={de} ate={ate} vencimentoPadrao={isoData(venc)} total={totalSem} qtd={semFatura.length} />
          )}
          <section className="card overflow-hidden">
            <div className="flex flex-wrap justify-between items-center gap-3 px-5 py-4">
              <h2 className="text-[17px] font-semibold">OS finalizadas de {dataCurta(de)} a {dataCurta(ate)}</h2>
              <span className="text-sm text-muted">{os.length} OS · {elementos} elementos · {brl(total)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="tbl min-w-[720px]">
                <thead><tr><th>Finalizada</th><th>Nº OS</th><th>Paciente</th><th>Material</th><th className="text-right">Qtd.</th><th>Fatura</th><th className="text-right">Valor</th></tr></thead>
                <tbody>
                  {os.map((o) => (
                    <tr key={o.id}>
                      <td className="whitespace-nowrap">{dataBR(o.finalizada_em)}</td>
                      <td className="whitespace-nowrap"><Link className="font-semibold text-brand-dark" href={`/admin/os/${o.id}`}>{o.numero}</Link></td>
                      <td>{o.paciente}</td>
                      <td>{[...new Set(o.os_itens.map((i) => i.material))].join(" + ")}</td>
                      <td className="text-right">{o.os_itens.reduce((a, i) => a + i.qtd, 0)}</td>
                      <td>{o.fatura_id ? <Link className="text-brand-dark font-semibold" href={`/admin/faturas/${o.fatura_id}`}>{o.faturas?.numero}</Link> : <span className="chip bg-soft text-muted">Sem fatura</span>}</td>
                      <td className="text-right whitespace-nowrap">{brl(o.total)}</td>
                    </tr>
                  ))}
                  {!os.length && <tr><td colSpan={7} className="text-center text-muted py-8">Nenhuma OS finalizada neste período. As OS entram aqui quando são marcadas como prontas.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <section className="card overflow-hidden">
        <h2 className="text-[17px] font-semibold px-5 py-4">Faturas {clienteId ? "deste cliente" : "recentes"}</h2>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[680px]">
            <thead><tr><th>Fatura</th><th>Cliente</th><th>Período</th><th>Vencimento</th><th>Situação</th><th className="text-right">Valor</th></tr></thead>
            <tbody>
              {(faturas ?? []).map((f) => {
                const s = situacaoFatura(f);
                return (
                  <tr key={f.id}>
                    <td className="whitespace-nowrap"><Link className="font-semibold text-brand-dark" href={`/admin/faturas/${f.id}`}>{f.numero}</Link></td>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    <td>{(f.clientes as any)?.nome}</td>
                    <td className="whitespace-nowrap">{dataCurta(f.periodo_inicio)} a {dataCurta(f.periodo_fim)}</td>
                    <td className="whitespace-nowrap">{dataCurta(f.vencimento)}</td>
                    <td><span className={`chip ${FATURA[s].cls}`}>{FATURA[s].label}</span></td>
                    <td className="text-right whitespace-nowrap">{brl(f.total)}</td>
                  </tr>
                );
              })}
              {!faturas?.length && <tr><td colSpan={6} className="text-center text-muted py-8">Nenhuma fatura ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
