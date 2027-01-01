"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Item = { id: string; nome: string; unidade: string };
type Produto = { id: string; nome: string };

export function NovoItemEstoque({ produtos }: { produtos: Produto[] }) {
  const router = useRouter();
  const [d, setD] = useState({ nome: "", produto_id: "", cor: "", unidade: "un.", quantidade: "0", minimo: "0", consumo: "1" });
  const [msg, setMsg] = useState("");
  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const n = (v: string) => Number(v.replace(",", ".")) || 0;
    const { error } = await createClient().from("estoque_itens").insert({ nome: d.nome, produto_id: d.produto_id || null, cor: d.cor || null, unidade: d.unidade, quantidade: n(d.quantidade), minimo: n(d.minimo), consumo_por_elemento: n(d.consumo) || 1 });
    if (error) return setMsg(error.message);
    setD({ nome: "", produto_id: "", cor: "", unidade: "un.", quantidade: "0", minimo: "0", consumo: "1" });
    setMsg("Item cadastrado.");
    router.refresh();
  }
  const f = (k: keyof typeof d, l: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="flex flex-col gap-1.5"><label htmlFor={`n-${k}`} className="label">{l}</label><input id={`n-${k}`} className="input" value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} {...extra} /></div>
  );
  return (
    <form onSubmit={salvar} className="card p-5 flex flex-col gap-3">
      <h2 className="text-[17px] font-semibold">Cadastrar item</h2>
      {f("nome", "Nome", { required: true, placeholder: "Ex.: Disco zircônia 98 mm 14 mm" })}
      <div className="flex flex-col gap-1.5"><label htmlFor="n-prod" className="label">Material (para baixa automática)</label><select id="n-prod" className="input" value={d.produto_id} onChange={(e) => setD({ ...d, produto_id: e.target.value })}><option value="">Nenhum (só controle manual)</option>{produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></div>
      <div className="grid grid-cols-2 gap-3">{f("cor", "Cor (vazio = qualquer)")}{f("unidade", "Unidade")}</div>
      <div className="grid grid-cols-3 gap-3">{f("quantidade", "Quantidade")}{f("minimo", "Mínimo")}{f("consumo", "Gasto por elemento")}</div>
      <p className="text-xs text-muted">Gasto por elemento: quanto do item cada dente consome. Um disco que rende 18 coroas = 0,0556. Um bloco por coroa = 1.</p>
      {msg && <p className="text-sm text-muted">{msg}</p>}
      <button className="btn-primary">Cadastrar</button>
    </form>
  );
}

export function Movimentar({ itens }: { itens: Item[] }) {
  const router = useRouter();
  const [item, setItem] = useState(itens[0]?.id ?? "");
  const [tipo, setTipo] = useState("entrada");
  const [qtd, setQtd] = useState("");
  const [motivo, setMotivo] = useState("");
  const [msg, setMsg] = useState("");
  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(qtd.replace(",", "."));
    if (!n) return setMsg("Informe a quantidade.");
    const quantidade = tipo === "entrada" ? Math.abs(n) : n;
    const { error } = await createClient().from("estoque_movimentos").insert({ item_id: item, tipo, quantidade, motivo: motivo || null });
    if (error) return setMsg(error.message);
    setQtd(""); setMotivo(""); setMsg("Lançado.");
    router.refresh();
  }
  if (!itens.length) return null;
  return (
    <form onSubmit={salvar} className="card p-5 flex flex-col gap-3">
      <h2 className="text-[17px] font-semibold">Entrada ou ajuste</h2>
      <div className="flex flex-col gap-1.5"><label htmlFor="m-item" className="label">Item</label><select id="m-item" className="input" value={item} onChange={(e) => setItem(e.target.value)}>{itens.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></div>
      <div role="group" aria-label="Tipo" className="flex bg-soft rounded-xl p-1 gap-1">
        {[["entrada", "Entrada (compra)"], ["ajuste", "Ajuste (+/−)"]].map(([k, l]) => <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setTipo(k)} className={`flex-1 h-10 rounded-lg text-sm ${tipo === k ? "bg-white shadow-sm font-semibold" : "text-muted"}`}>{l}</button>)}
      </div>
      <div className="flex flex-col gap-1.5"><label htmlFor="m-q" className="label">Quantidade{tipo === "ajuste" ? " (use − para tirar)" : ""}</label><input id="m-q" className="input" value={qtd} onChange={(e) => setQtd(e.target.value)} /></div>
      <div className="flex flex-col gap-1.5"><label htmlFor="m-mot" className="label">Motivo / nota fiscal</label><input id="m-mot" className="input" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></div>
      {msg && <p className="text-sm text-muted">{msg}</p>}
      <button className="btn-primary">Lançar</button>
    </form>
  );
}
