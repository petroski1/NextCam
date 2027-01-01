"use client";
import { mascarar } from "@/lib/format";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type ClienteDados = {
  id?: string; codigo?: string; nome: string; cnpj: string; cpf: string; email: string; telefone: string; celular: string;
  cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string;
  inicio_parceria: string; ativo: boolean; tabela_id: string; regiao: string; responsavel: string;
};

const vazio: ClienteDados = { nome: "", cnpj: "", cpf: "", email: "", telefone: "", celular: "", cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "", inicio_parceria: new Date().toISOString().slice(0, 10), ativo: true, tabela_id: "", regiao: "", responsavel: "" };

export function ClienteForm({ inicial, tabelas }: { inicial?: Partial<ClienteDados>; tabelas: { id: string; nome: string }[] }) {
  const supabase = createClient();
  const router = useRouter();
  const [d, setD] = useState<ClienteDados>({ ...vazio, tabela_id: tabelas[0]?.id ?? "", ...Object.fromEntries(Object.entries(inicial ?? {}).map(([k, v]) => [k, typeof v === "string" ? mascarar(k, v) : v ?? ""])) } as ClienteDados);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const set = (k: keyof ClienteDados) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d, [k]: mascarar(k, e.target.value) });

  async function buscarCep() {
    const cep = d.cep.replace(/\D/g, "");
    if (cep.length !== 8) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const j = await r.json();
      if (!j.erro) setD((x) => ({ ...x, rua: j.logradouro || x.rua, bairro: j.bairro || x.bairro, cidade: j.localidade || x.cidade, uf: j.uf || x.uf }));
    } catch {}
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!d.nome.trim()) return setMsg("Informe o nome.");
    setOcupado(true);
    const { id, codigo, ...campos } = d;
    void codigo;
    const dados = { ...campos, tabela_id: campos.tabela_id || null, inicio_parceria: campos.inicio_parceria || null };
    const r = id ? await supabase.from("clientes").update(dados).eq("id", id).select("id").single() : await supabase.from("clientes").insert(dados).select("id").single();
    setOcupado(false);
    if (r.error) return setMsg("Erro: " + r.error.message);
    setMsg("Cliente salvo.");
    if (!id) router.push(`/admin/clientes/${r.data.id}`);
    router.refresh();
  }

  const campo = (k: keyof ClienteDados, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, span = false) => (
    <div className={`flex flex-col gap-1.5 ${span ? "col-span-full" : ""}`}>
      <label htmlFor={k} className="label">{label}</label>
      <input id={k} className="input" value={String(d[k] ?? "")} onChange={set(k)} {...extra} />
    </div>
  );

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5">
      <section className="card p-6 flex flex-col gap-4">
        <h2 className="text-[17px] font-semibold">Dados do cliente</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          {campo("nome", "Nome / razão social", { required: true }, true)}
          {campo("cnpj", "CNPJ")}{campo("cpf", "CPF (pessoa física)")}{campo("email", "E-mail", { type: "email" })}
          {campo("telefone", "Telefone fixo")}{campo("celular", "Celular")}
        </div>
      </section>
      <section className="card p-6 flex flex-col gap-4">
        <h2 className="text-[17px] font-semibold">Endereço</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4">
          {campo("cep", "CEP", { onBlur: buscarCep, placeholder: "Preenche o endereço" })}
          {campo("rua", "Rua")}{campo("numero", "Número")}{campo("complemento", "Complemento")}
          {campo("bairro", "Bairro")}{campo("cidade", "Cidade")}{campo("uf", "UF", { maxLength: 2 })}
        </div>
      </section>
      <section className="card p-6 flex flex-col gap-4">
        <h2 className="text-[17px] font-semibold">Parceria</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <div className="flex flex-col gap-1.5"><span className="label">Código do cliente</span><div className="input flex items-center bg-[#F6F7F9] border-[#E6E9ED] text-[#3A414B]">{d.codigo ?? "Gerado ao salvar"}</div></div>
          {campo("inicio_parceria", "Início da parceria", { type: "date" })}
          <div className="flex flex-col gap-1.5">
            <span className="label">Status</span>
            <div role="group" aria-label="Status" className="flex bg-soft rounded-xl p-1 gap-1 h-11">
              {[true, false].map((v) => (
                <button key={String(v)} type="button" aria-pressed={d.ativo === v} onClick={() => setD({ ...d, ativo: v })} className={`flex-1 rounded-lg text-sm ${d.ativo === v ? "bg-white shadow-sm font-semibold" : "text-muted"}`}>{v ? "Ativo" : "Inativo"}</button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5"><label htmlFor="tab" className="label">Tabela de preço</label><select id="tab" className="input" value={d.tabela_id} onChange={set("tabela_id")}>{tabelas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></div>
          {campo("regiao", "Região de atendimento")}{campo("responsavel", "Responsável pelo relacionamento")}
        </div>
      </section>
      <div className="flex items-center gap-3">
        <button className="btn-primary h-12" disabled={ocupado}>{ocupado ? "Salvando…" : "Salvar cliente"}</button>
        {msg && <span className="text-sm text-muted">{msg}</span>}
      </div>
    </form>
  );
}
