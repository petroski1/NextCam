import { notFound } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { carregarFatura } from "@/lib/fatura";
import { brl, dataBR, dataCurta, FATURA, situacaoFatura } from "@/lib/format";
import { BarraImpressao } from "@/components/BarraImpressao";

export default async function ImprimirFatura({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getSessao();
  const dados = await carregarFatura(supabase, id);
  if (!dados) notFound();
  const { f, os, pix, config } = dados;
  const c = f.clientes;
  const s = situacaoFatura(f);
  return (
    <>
      <BarraImpressao titulo={`Fatura ${f.numero}`} pagina="size: A4; margin: 14mm;" auto={false} />
      <div className="flex justify-center py-10 print:p-0">
        <div className="bg-white text-black shadow print:shadow-none p-10 print:p-0 flex flex-col gap-5 text-[10.5pt]" style={{ width: "182mm" }}>
          <div className="flex justify-between items-start border-b-2 border-black pb-3">
            <div className="flex flex-col"><span className="font-logo text-[16pt]">NEXTCAM</span><span className="text-[8pt] tracking-[0.3em]">SOLUTIONS</span><span className="text-[9pt] mt-1">{config?.empresa_nome}{config?.cnpj ? ` · CNPJ ${config.cnpj}` : ""}</span>{config?.endereco && <span className="text-[9pt]">{config.endereco}</span>}</div>
            <div className="text-right"><div className="text-[16pt] font-bold">FATURA</div><div className="font-semibold">{f.numero}</div><div className="text-[9pt]">Emitida em {dataBR(f.created_at)}</div></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><div className="text-[9pt] text-neutral-600">Cliente</div><div className="font-semibold">{c?.nome}</div><div className="text-[9pt]">{c?.cnpj ? `CNPJ ${c.cnpj}` : c?.cpf ? `CPF ${c.cpf}` : ""}</div>{c?.rua && <div className="text-[9pt]">{c.rua}, {c.numero} · {c.bairro} · {c.cidade}/{c.uf}</div>}</div>
            <div className="text-right"><div className="text-[9pt] text-neutral-600">Período</div><div className="font-semibold">{dataCurta(f.periodo_inicio)} a {dataCurta(f.periodo_fim)}</div><div className="text-[9pt] text-neutral-600 mt-1">Vencimento</div><div className="font-semibold">{dataCurta(f.vencimento)}</div></div>
          </div>
          <table className="w-full border-collapse text-[9.5pt]">
            <thead><tr className="border-b border-black"><th className="text-left py-1">Data</th><th className="text-left py-1">OS</th><th className="text-left py-1">Paciente</th><th className="text-left py-1">Itens</th><th className="text-right py-1">Valor</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {os.map((o: any) => (
                <tr key={o.id} className="border-b border-neutral-300 align-top">
                  <td className="py-1 whitespace-nowrap">{dataBR(o.finalizada_em)}</td><td className="py-1 whitespace-nowrap">{o.numero}</td><td className="py-1">{o.paciente}</td>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  <td className="py-1">{o.os_itens.map((i: any) => `${i.material} ${i.elementos?.length ? i.elementos.join(", ") : `(${i.qtd})`}`).join(" + ")}{Number(o.frete) > 0 ? " + frete" : ""}</td>
                  <td className="py-1 text-right whitespace-nowrap">{brl(o.total)}</td>
                </tr>
              ))}
              <tr><td colSpan={4} className="py-2 font-bold text-[11pt]">Total</td><td className="py-2 text-right font-bold text-[11pt]">{brl(f.total)}</td></tr>
            </tbody>
          </table>
          {f.status === "aberta" && pix && (
            <div className="flex gap-5 items-center border border-black rounded p-4 break-inside-avoid">
              <div className="w-[40mm] h-[40mm] shrink-0 [&_svg]:w-full [&_svg]:h-full" dangerouslySetInnerHTML={{ __html: pix.svg }} />
              <div className="flex flex-col gap-1 min-w-0">
                <span className="font-bold text-[11pt]">Pague com Pix · {brl(f.total)}</span>
                <span className="text-[9pt]">Favorecido: {config?.pix_nome} · chave {config?.pix_chave}</span>
                <span className="text-[8pt] break-all text-neutral-700">Pix copia e cola: {pix.codigo}</span>
              </div>
            </div>
          )}
          {f.status !== "aberta" && <div className="font-semibold">Situação: {FATURA[s].label}{f.pago_em ? ` em ${dataCurta(f.pago_em)} (${f.forma_pagamento})` : ""}</div>}
        </div>
      </div>
    </>
  );
}
