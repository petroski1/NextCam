"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { mascarar } from "@/lib/format";

type C = Record<string, string | number | null>;
const CAMPOS: [string, string, string?][] = [
  ["empresa_nome", "Nome da empresa"], ["cnpj", "CNPJ"], ["endereco", "Endereço"], ["telefone", "Telefone"],
  ["whatsapp", "WhatsApp (só números, com DDD)", "Ex.: 21981566811 — aparece no botão da página de vendas"],
  ["email_equipe", "E-mail da equipe", "Recebe o aviso de nova solicitação do portal"],
  ["pix_chave", "Chave Pix", "Celular no formato +55DDDNÚMERO, CPF/CNPJ só números, e-mail ou chave aleatória"],
  ["pix_nome", "Nome do favorecido no Pix"], ["pix_cidade", "Cidade do favorecido no Pix"],
  ["vencimento_dias", "Vencimento padrão da fatura (dias)"],
];

export function ConfigForm({ inicial }: { inicial: C }) {
  const router = useRouter();
  const [d, setD] = useState<C>({ ...inicial, cnpj: mascarar("cnpj", String(inicial.cnpj ?? "")), telefone: mascarar("telefone", String(inicial.telefone ?? "")) });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true); setMsg(null);
    const { id, ...resto } = d;
    void id;
    const { error } = await createClient().from("configuracoes").update({ ...resto, vencimento_dias: Number(resto.vencimento_dias) || 10 }).eq("id", 1);
    setSalvando(false);
    setMsg(error ? { ok: false, t: "Não foi possível salvar: " + error.message } : { ok: true, t: "✓ Configurações salvas" });
    if (!error) { router.refresh(); setTimeout(() => setMsg(null), 5000); }
  }
  return (
    <form onSubmit={salvar} className="card p-6 flex flex-col gap-4">
      <h2 className="text-[17px] font-semibold">Dados da empresa, Pix e avisos</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {CAMPOS.map(([k, l, dica]) => (
          <div key={k} className="flex flex-col gap-1.5">
            <label htmlFor={k} className="label">{l}</label>
            <input id={k} className="input" value={String(d[k] ?? "")} inputMode={k === "cnpj" || k === "telefone" || k === "whatsapp" || k === "vencimento_dias" ? "numeric" : undefined} onChange={(e) => setD({ ...d, [k]: mascarar(k, e.target.value) })} />
            {dica && <span className="text-xs text-muted">{dica}</span>}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="mensagem_cobranca" className="label">Mensagem de cobrança no WhatsApp</label>
        <textarea id="mensagem_cobranca" rows={10} className="input h-auto py-2.5 font-mono text-[13.5px]" value={String(d.mensagem_cobranca ?? "")} onChange={(e) => setD({ ...d, mensagem_cobranca: e.target.value })} />
        <span className="text-xs text-muted">Campos que o sistema preenche: {"{cliente}"} {"{fatura}"} {"{valor}"} {"{vencimento}"} {"{atraso}"} {"{pix}"} {"{link}"}</span>
      </div>
      <div className="flex items-center gap-3"><button className="btn-primary disabled:opacity-60" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>{msg && <span role="status" className={`text-sm font-semibold rounded-lg px-3 py-1.5 ${msg.ok ? "bg-[#E6F4EC] text-[#187A42]" : "bg-[#FDECEC] text-[#B42318]"}`}>{msg.t}</span>}</div>
    </form>
  );
}
