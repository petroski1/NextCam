import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataBR } from "@/lib/format";
import { BarraImpressao } from "@/components/BarraImpressao";
import { CodigoBarras } from "@/components/CodigoBarras";
import { PODE } from "@/lib/perms";

const TAMANHOS: Record<string, { w: number; h: number; nome: string }> = {
  "50x30": { w: 50, h: 30, nome: "50 × 30 mm · pote pequeno" },
  "60x40": { w: 60, h: 40, nome: "60 × 40 mm · pote médio" },
  "100x50": { w: 100, h: 50, nome: "100 × 50 mm · pote grande" },
  "100x150": { w: 100, h: 150, nome: "100 × 150 mm · caixa" },
};

export default async function ImprimirOS({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tipo?: string; tam?: string }> }) {
  const { id } = await params;
  const { tipo = "etiqueta", tam = "60x40" } = await searchParams;
  const { supabase, perfil } = await getSessao();
  const { data: os } = await supabase.from("os").select("*, clientes(nome, codigo, rua, numero, bairro, cidade, uf), entregas(nome)").eq("id", id).maybeSingle();
  if (!os) notFound();
  const { data: itens } = await supabase.from("os_itens").select("*").eq("os_id", id);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cli = os.clientes as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const entrega = (os.entregas as any)?.nome ?? "—";
  const numero = os.numero ?? "SOLICITACAO";
  const resumo = (itens ?? []).map((i) => `${i.material} ${i.elementos?.length ? i.elementos.join("·") : `(${i.qtd})`}`).join(" + ");
  const valores = perfil ? PODE.verValores(perfil.papel) : false;

  if (tipo === "etiqueta") {
    const t = TAMANHOS[tam] ?? TAMANHOS["60x40"];
    const pequeno = t.w <= 50;
    const caixa = t.h >= 150;
    return (
      <>
        <BarraImpressao titulo="Etiqueta térmica" pagina={`size: ${t.w}mm ${t.h}mm; margin: 0;`}>
          {Object.entries(TAMANHOS).map(([k, v]) => (
            <Link key={k} href={`?tipo=etiqueta&tam=${k}`} className={`btn h-9 ${k === tam ? "border-brand text-brand-dark" : ""}`}>{v.nome}</Link>
          ))}
        </BarraImpressao>
        <div className="flex justify-center py-10 print:p-0">
          <div className="bg-white text-black shadow print:shadow-none overflow-hidden flex flex-col" style={{ width: `${t.w}mm`, height: `${t.h}mm`, padding: pequeno ? "2mm" : "3mm", gap: pequeno ? "0.6mm" : "1mm", boxSizing: "border-box" }}>
            <div className="flex justify-between items-baseline" style={{ fontSize: pequeno ? "6pt" : "7pt" }}><span className="font-logo">NEXTCAM</span><span>{dataBR(os.created_at)}</span></div>
            <div className="font-bold leading-none" style={{ fontSize: pequeno ? "11pt" : t.w >= 100 ? "18pt" : "13pt" }}>OS {numero}</div>
            <div className="font-semibold leading-tight" style={{ fontSize: pequeno ? "7pt" : "8.5pt" }}>{os.paciente}</div>
            {!pequeno && <div className="leading-tight" style={{ fontSize: "7.5pt" }}>{cli?.nome}</div>}
            <div className="leading-tight" style={{ fontSize: pequeno ? "6.5pt" : "7.5pt" }}>{resumo} · cor {os.cor ?? "—"}</div>
            {caixa && (
              <div className="border-t border-black mt-1 pt-1 flex flex-col gap-0.5" style={{ fontSize: "9pt" }}>
                <span>Entrega: {entrega}{os.previsao ? ` · previsão ${dataBR(os.previsao)}` : ""}</span>
                {os.obs_externa && <span>Obs.: {os.obs_externa}</span>}
                {cli?.rua && <span>{cli.rua}, {cli.numero} · {cli.bairro} · {cli.cidade}/{cli.uf}</span>}
              </div>
            )}
            <div className="mt-auto"><CodigoBarras valor={numero} altura={pequeno ? 22 : caixa ? 60 : 30} largura={pequeno ? 1 : 1.4} /></div>
          </div>
        </div>
      </>
    );
  }

  const fechamento = tipo === "fechamento";
  return (
    <>
      <BarraImpressao titulo={fechamento ? "Folha de fechamento" : "Folha de abertura"} pagina={fechamento ? "size: A4; margin: 14mm;" : "size: A5; margin: 10mm;"} />
      <div className="flex justify-center py-10 print:p-0">
        <div className="bg-white text-black shadow print:shadow-none p-8 print:p-0 flex flex-col gap-4 text-[11pt]" style={{ width: fechamento ? "182mm" : "128mm" }}>
          <div className="flex justify-between items-center border-b-2 border-black pb-2"><span className="font-logo text-[14pt]">NEXTCAM</span><span className="font-bold">{fechamento ? "FECHAMENTO DA OS" : "ABERTURA DE CASO"}</span></div>
          <div className="flex justify-between items-end"><span className="text-[18pt] font-bold">OS {numero}</span><span>{fechamento ? dataBR(os.finalizada_em ?? new Date().toISOString()) : dataBR(os.created_at)}</span></div>
          <div className="grid grid-cols-2 gap-3">
            <div><div className="text-[9pt] text-neutral-600">Cliente</div><div className="font-semibold">{cli?.nome} ({cli?.codigo})</div></div>
            <div><div className="text-[9pt] text-neutral-600">Paciente</div><div className="font-semibold">{os.paciente}</div></div>
            <div><div className="text-[9pt] text-neutral-600">Cor</div><div className="font-semibold">{os.cor ?? "—"}</div></div>
            <div><div className="text-[9pt] text-neutral-600">Entrega</div><div className="font-semibold">{entrega}{os.previsao ? ` · ${dataBR(os.previsao)}` : ""}</div></div>
          </div>
          <table className="w-full border-collapse text-[10pt]">
            <thead><tr className="border-b border-black"><th className="text-left py-1">Material</th><th className="text-left py-1">Elementos</th><th className="text-right py-1">Qtd.</th>{fechamento && valores && <><th className="text-right py-1">Unit.</th><th className="text-right py-1">Total</th></>}</tr></thead>
            <tbody>
              {(itens ?? []).map((i) => (
                <tr key={i.id} className="border-b border-neutral-300"><td className="py-1">{i.material}</td><td className="py-1">{i.elementos?.length ? i.elementos.join(", ") : i.descricao ?? "—"}</td><td className="py-1 text-right">{i.qtd}</td>{fechamento && valores && <><td className="py-1 text-right">{brl(i.valor_unit)}</td><td className="py-1 text-right">{brl(i.total)}</td></>}</tr>
              ))}
              {fechamento && valores && Number(os.frete) > 0 && <tr className="border-b border-neutral-300"><td className="py-1">Frete</td><td className="py-1">{entrega}</td><td className="py-1 text-right">1</td><td className="py-1 text-right">{brl(os.frete)}</td><td className="py-1 text-right">{brl(os.frete)}</td></tr>}
              {fechamento && valores && <tr><td className="py-1.5 font-bold" colSpan={4}>Total</td><td className="py-1.5 text-right font-bold">{brl(os.total)}</td></tr>}
            </tbody>
          </table>
          {os.obs_externa && <div><div className="text-[9pt] text-neutral-600">Observações</div><div>{os.obs_externa}</div></div>}
          {!fechamento && (
            <div><div className="font-bold mb-1">Etapas</div><div className="flex flex-wrap gap-x-6 gap-y-1">{["Fresagem", "Sinterização", "Acabamento", "Conferência"].map((e) => <span key={e}>☐ {e}</span>)}</div></div>
          )}
          {fechamento && (
            <>
              <div className="text-[10pt] text-neutral-600">Cobrança no extrato do mês, com Pix{" "}ou boleto.</div>
              <div className="grid grid-cols-2 gap-10 mt-8"><div className="border-t border-black pt-1 text-[9pt]">Entregue por · data</div><div className="border-t border-black pt-1 text-[9pt]">Recebido por · data</div></div>
            </>
          )}
          <div className="mt-2"><CodigoBarras valor={numero} altura={36} /></div>
        </div>
      </div>
    </>
  );
}
