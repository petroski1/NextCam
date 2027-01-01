"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { brl } from "@/lib/format";

export function GerarFatura({ clienteId, de, ate, vencimentoPadrao, total, qtd }: { clienteId: string; de: string; ate: string; vencimentoPadrao: string; total: number; qtd: number }) {
  const router = useRouter();
  const [venc, setVenc] = useState(vencimentoPadrao);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function gerar() {
    setOcupado(true);
    setErro("");
    const { data, error } = await createClient().rpc("gerar_fatura", { p_cliente: clienteId, p_inicio: de, p_fim: ate, p_vencimento: venc });
    setOcupado(false);
    if (error) return setErro(error.message);
    router.push(`/admin/faturas/${data.id}`);
  }
  return (
    <div className="card p-5 flex flex-wrap items-end gap-4 border-brand/40 bg-brand-soft/40">
      <div className="flex-1 min-w-[220px] flex flex-col gap-1">
        <span className="text-[15px] font-semibold">{qtd} OS sem fatura · {brl(total)}</span>
        <span className="text-sm text-muted">Gerar a fatura junta essas OS e cria o QR Code Pix com o valor.</span>
      </div>
      <div className="flex flex-col gap-1.5"><label htmlFor="venc" className="label">Vencimento</label><input id="venc" type="date" className="input w-44" value={venc} onChange={(e) => setVenc(e.target.value)} /></div>
      <button className="btn-primary h-11" disabled={ocupado} onClick={gerar}>{ocupado ? "Gerando…" : "Gerar fatura"}</button>
      {erro && <p className="w-full text-sm text-orange-800">{erro}</p>}
    </div>
  );
}
