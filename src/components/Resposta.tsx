"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avisar } from "./Avisar";

export function Resposta({ id, status, mensagem }: { id: string; status: string; mensagem: string | null }) {
  const supabase = createClient();
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function responder(acao: "aceitar" | "ajuste" | "recusar") {
    if ((acao === "ajuste" || acao === "recusar") && !texto.trim()) return setErro("Escreva uma mensagem para o cliente.");
    setErro("");
    setOcupado(true);
    const { error } = await supabase.rpc("responder_solicitacao", { p_os: id, p_acao: acao, p_mensagem: texto.trim() || null });
    setOcupado(false);
    if (error) return setErro(error.message);
    avisar(acao === "aceitar" ? "aceita" : acao === "ajuste" ? "ajuste" : "recusada", { os_id: id });
    router.refresh();
  }

  return (
    <section className="card p-5 flex flex-col gap-3 border-orange-200 bg-orange-50/30">
      <h2 className="text-[17px] font-semibold">{status === "ajuste" ? "Aguardando o cliente ajustar" : "Conferir esta solicitação"}</h2>
      {status === "ajuste" && mensagem && <p className="text-sm">Mensagem enviada ao cliente: “{mensagem}”</p>}
      <label htmlFor="msg" className="label">Mensagem para o cliente (se pedir ajuste ou recusar)</label>
      <textarea id="msg" rows={2} className="input h-auto py-2.5" placeholder="Ex.: falta o escaneamento do antagonista, pode reenviar?" value={texto} onChange={(e) => setTexto(e.target.value)} />
      {erro && <p className="text-sm font-medium text-orange-800">{erro}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary h-12" disabled={ocupado} onClick={() => responder("aceitar")}>Aceitar e enviar para produção</button>
        {status === "solicitada" && <button className="btn h-12" disabled={ocupado} onClick={() => responder("ajuste")}>Pedir ajuste ao cliente</button>}
        <button className="btn-danger h-12" disabled={ocupado} onClick={() => responder("recusar")}>Recusar</button>
      </div>
    </section>
  );
}
