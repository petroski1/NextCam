import { getSessao } from "@/lib/supabase/server";
import { brl, dataBR, dataCurta } from "@/lib/format";
import { BarraImpressao } from "@/components/BarraImpressao";

export default async function ImprimirExtrato({ searchParams }: { searchParams: Promise<{ cliente?: string; de?: string; ate?: string }> }) {
  const { cliente = "", de = "", ate = "" } = await searchParams;
  const { supabase } = await getSessao();
  const [{ data: c }, { data: os }] = await Promise.all([
    supabase.from("clientes").select("nome, codigo").eq("id", cliente).maybeSingle(),
    supabase.from("os").select("id, numero, paciente, total, finalizada_em, os_itens(material, elementos, qtd)").eq("cliente_id", cliente).in("status", ["pronta", "entregue"])
      .gte("finalizada_em", `${de}T00:00:00-03:00`).lte("finalizada_em", `${ate}T23:59:59-03:00`).order("finalizada_em"),
  ]);
  const total = (os ?? []).reduce((t, o) => t + Number(o.total), 0);
  return (
    <>
      <BarraImpressao titulo="Extrato do cliente" pagina="size: A4; margin: 14mm;" auto={false} />
      <div className="flex justify-center py-10 print:p-0">
        <div className="bg-white text-black shadow print:shadow-none p-10 print:p-0 flex flex-col gap-4 text-[10.5pt]" style={{ width: "182mm" }}>
          <div className="flex justify-between items-center border-b-2 border-black pb-2"><span className="font-logo text-[15pt]">NEXTCAM</span><span className="font-bold">EXTRATO</span></div>
          <div className="flex justify-between"><span className="font-semibold">{c?.nome} ({c?.codigo})</span><span>{dataCurta(de)} a {dataCurta(ate)}</span></div>
          <table className="w-full border-collapse text-[9.5pt]">
            <thead><tr className="border-b border-black"><th className="text-left py-1">Data</th><th className="text-left py-1">OS</th><th className="text-left py-1">Paciente</th><th className="text-left py-1">Itens</th><th className="text-right py-1">Valor</th></tr></thead>
            <tbody>
              {(os ?? []).map((o) => (
                <tr key={o.id} className="border-b border-neutral-300"><td className="py-1">{dataBR(o.finalizada_em)}</td><td className="py-1">{o.numero}</td><td className="py-1">{o.paciente}</td><td className="py-1">{o.os_itens.map((i) => `${i.material} ${i.elementos?.length ? i.elementos.join(", ") : `(${i.qtd})`}`).join(" + ")}</td><td className="py-1 text-right">{brl(o.total)}</td></tr>
              ))}
              <tr><td colSpan={4} className="py-2 font-bold">Total</td><td className="py-2 text-right font-bold">{brl(total)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
