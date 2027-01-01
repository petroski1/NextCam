import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { carregarFatura } from "@/lib/fatura";
import { FaturaCorpo } from "@/components/FaturaCorpo";
import { brl, dataCurta, FATURA, situacaoFatura } from "@/lib/format";

export default async function FaturasCliente({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f: escolhida } = await searchParams;
  const { supabase } = await getSessao();
  const { data: faturas } = await supabase.from("faturas").select("id, numero, total, status, vencimento, periodo_inicio, periodo_fim").neq("status", "cancelada").order("created_at", { ascending: false });
  const lista = faturas ?? [];
  const alvo = escolhida ?? lista.find((x) => x.status === "aberta")?.id ?? lista[0]?.id;
  const dados = alvo ? await carregarFatura(supabase, alvo) : null;
  return (
    <>
      <div className="flex flex-col gap-1.5"><h1 className="h1">Faturas</h1><p className="text-muted text-[15px]">Extrato de cada período, com QR Code Pix para pagar.</p></div>
      {dados && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[18px] font-semibold">Fatura {dados.f.numero}</h2>
            <a className="btn" target="_blank" href={`/imprimir/fatura/${dados.f.id}`}>Imprimir / PDF</a>
          </div>
          <FaturaCorpo dados={dados} />
        </>
      )}
      <section className="card overflow-hidden">
        <h2 className="text-[17px] font-semibold px-5 py-4">Todas as faturas</h2>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[560px]">
            <thead><tr><th>Fatura</th><th>Período</th><th>Vencimento</th><th>Situação</th><th className="text-right">Valor</th></tr></thead>
            <tbody>
              {lista.map((x) => {
                const s = situacaoFatura(x);
                return (
                  <tr key={x.id}><td className="whitespace-nowrap"><Link className="font-semibold text-brand-dark" href={`/portal/faturas?f=${x.id}`}>{x.numero}</Link></td><td className="whitespace-nowrap">{dataCurta(x.periodo_inicio)} a {dataCurta(x.periodo_fim)}</td><td className="whitespace-nowrap">{dataCurta(x.vencimento)}</td><td><span className={`chip ${FATURA[s].cls}`}>{FATURA[s].label}</span></td><td className="text-right whitespace-nowrap">{brl(x.total)}</td></tr>
                );
              })}
              {!lista.length && <tr><td colSpan={5} className="text-center text-muted py-8">Nenhuma fatura ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
