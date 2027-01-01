"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avisar } from "./Avisar";
import { isoData } from "@/lib/format";

export function FaturaAcoes({ id, status, podeFinanceiro }: { id: string; status: string; podeFinanceiro: boolean }) {
  const supabase = createClient();
  const router = useRouter();
  const [data, setData] = useState(isoData(new Date()));
  const [forma, setForma] = useState("Pix");
  const [msg, setMsg] = useState("");

  async function rpc(nome: string, args: Record<string, unknown>, ok: string) {
    const { error } = await supabase.rpc(nome, args);
    setMsg(error ? error.message : ok);
    router.refresh();
  }

  return (
    <section className="card p-5 flex flex-col gap-4">
      <h2 className="text-[17px] font-semibold">Ações</h2>
      <div className="flex flex-wrap gap-2">
        <a href={`/imprimir/fatura/${id}`} target="_blank" className="btn">Imprimir / PDF</a>
        {status !== "cancelada" && <button className="btn" onClick={() => { avisar("fatura", { fatura_id: id }); setMsg("Envio por e-mail solicitado. Veja o resultado em Configurações → Avisos enviados."); }}>Enviar por e-mail</button>}
      </div>
      {podeFinanceiro && status === "aberta" && (
        <div className="flex flex-col gap-3 p-4 rounded-xl bg-green-50/60 border border-green-200">
          <span className="text-[14.5px] font-semibold">Registrar pagamento</span>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex flex-col gap-1.5"><label htmlFor="pg" className="label">Pago em</label><input id="pg" type="date" className="input w-44" value={data} onChange={(e) => setData(e.target.value)} /></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="fm" className="label">Forma</label><select id="fm" className="input w-44" value={forma} onChange={(e) => setForma(e.target.value)}>{["Pix", "Boleto", "Transferência", "Dinheiro", "Cartão"].map((x) => <option key={x}>{x}</option>)}</select></div>
            <button className="btn-primary" onClick={() => rpc("registrar_pagamento", { p_fatura: id, p_data: data, p_forma: forma }, "Pagamento registrado.")}>Confirmar pagamento</button>
          </div>
        </div>
      )}
      {podeFinanceiro && status === "aberta" && (
        <button className="btn-danger self-start" onClick={() => confirm("Cancelar esta fatura? As OS voltam a ficar sem fatura.") && rpc("cancelar_fatura", { p_fatura: id }, "Fatura cancelada.")}>Cancelar fatura</button>
      )}
      {podeFinanceiro && status === "paga" && (
        <button className="btn self-start" onClick={() => confirm("Desfazer o registro de pagamento?") && rpc("reabrir_fatura", { p_fatura: id }, "Fatura reaberta.")}>Desfazer pagamento</button>
      )}
      {msg && <p className="text-sm text-muted">{msg}</p>}
    </section>
  );
}
