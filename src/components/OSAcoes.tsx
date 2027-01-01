"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { STATUS } from "@/lib/format";
import { avisar } from "./Avisar";

const FLUXO = ["producao", "pronta", "entregue"];

export function OSAcoes({ id, status, previsao, nota, podeStatus, podeCancelar }: { id: string; status: string; previsao: string | null; nota: string; podeStatus: boolean; podeCancelar: boolean }) {
  const supabase = createClient();
  const router = useRouter();
  const [prev, setPrev] = useState(previsao ?? "");
  const [texto, setTexto] = useState(nota);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function mudar(s: string) {
    if (s === "cancelada" && !confirm("Cancelar esta OS?")) return;
    setOcupado(true);
    const { error } = await supabase.from("os").update({ status: s }).eq("id", id);
    setOcupado(false);
    if (error) return setMsg(error.message);
    if (s === "pronta" || s === "entregue") avisar(s, { os_id: id });
    router.refresh();
  }

  async function salvarPrevisao() {
    const { error } = await supabase.from("os").update({ previsao: prev || null }).eq("id", id);
    setMsg(error ? error.message : "Previsão salva.");
    router.refresh();
  }

  async function salvarNota() {
    const { error } = await supabase.from("os_notas_internas").upsert({ os_id: id, texto });
    setMsg(error ? error.message : "Observação interna salva.");
  }

  const idx = FLUXO.indexOf(status);
  const proximo = idx >= 0 && idx < FLUXO.length - 1 ? FLUXO[idx + 1] : status === "recebida" ? "producao" : null;

  return (
    <section className="card p-5 flex flex-col gap-4">
      <h2 className="text-[17px] font-semibold">Andamento</h2>
      <div className="flex flex-wrap gap-2">
        {podeStatus && proximo && <button className="btn-primary" disabled={ocupado} onClick={() => mudar(proximo)}>Marcar como {STATUS[proximo].label.toLowerCase()}</button>}
        {podeStatus && idx > 0 && <button className="btn" disabled={ocupado} onClick={() => mudar(FLUXO[idx - 1])}>Voltar para {STATUS[FLUXO[idx - 1]].label.toLowerCase()}</button>}
        {podeCancelar && !["cancelada", "entregue", "recusada", "solicitada", "ajuste"].includes(status) && <button className="btn-danger" disabled={ocupado} onClick={() => mudar("cancelada")}>Cancelar OS</button>}
      </div>
      {podeStatus && <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1.5"><label htmlFor="prev" className="label">Previsão de entrega</label><input id="prev" type="date" className="input w-48" value={prev} onChange={(e) => setPrev(e.target.value)} /></div>
        <button className="btn" onClick={salvarPrevisao}>Salvar previsão</button>
      </div>}
      <div className="flex flex-col gap-1.5 p-3.5 rounded-xl bg-orange-50/50 border border-orange-200">
        <label htmlFor="nota" className="label text-orange-900">Observações internas · só a equipe vê</label>
        <textarea id="nota" rows={3} className="input h-auto py-2 bg-white" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button className="btn self-start" onClick={salvarNota}>Salvar observação</button>
      </div>
      {msg && <p className="text-sm text-muted">{msg}</p>}
    </section>
  );
}
