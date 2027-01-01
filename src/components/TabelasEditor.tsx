"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type T = { id: string; nome: string };
type P = { id: string; nome: string; unidade: string };
type Pr = { tabela_id: string; produto_id: string; valor: number };

export function TabelasEditor({ tabelas, produtos, precos, contagem, podeEditar }: { tabelas: T[]; produtos: P[]; precos: Pr[]; contagem: Record<string, number>; podeEditar: boolean }) {
  const supabase = createClient();
  const router = useRouter();
  const [atual, setAtual] = useState(tabelas[0]?.id ?? "");
  const [valores, setValores] = useState<Record<string, string>>(() => Object.fromEntries(precos.map((p) => [`${p.tabela_id}:${p.produto_id}`, String(p.valor).replace(".", ",")])));
  const [nova, setNova] = useState("");
  const [msg, setMsg] = useState("");

  async function salvar() {
    const linhas = produtos.map((p) => ({ tabela_id: atual, produto_id: p.id, valor: Number((valores[`${atual}:${p.id}`] ?? "0").replace(/\./g, "").replace(",", ".")) || 0 }));
    const { error } = await supabase.from("precos").upsert(linhas);
    setMsg(error ? error.message : "Preços salvos. As próximas OS já usam estes valores.");
    router.refresh();
  }
  async function criar() {
    if (!nova.trim()) return;
    const { data, error } = await supabase.from("tabelas_preco").insert({ nome: nova.trim() }).select("id").single();
    if (error) return setMsg(error.message);
    await supabase.from("precos").insert(produtos.map((p) => ({ tabela_id: data.id, produto_id: p.id, valor: Number((valores[`${atual}:${p.id}`] ?? "0").replace(",", ".")) || 0 })));
    setNova("");
    setMsg("Tabela criada com os valores da tabela atual. Ajuste e salve.");
    router.refresh();
    setAtual(data.id);
  }

  const t = tabelas.find((x) => x.id === atual);
  return (
    <div className="flex flex-wrap gap-6 items-start">
      <nav aria-label="Tabelas" className="flex-[1_1_240px] flex flex-col gap-2">
        {tabelas.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === atual} onClick={() => setAtual(x.id)} className={`card text-left px-4 py-3.5 ${x.id === atual ? "border-2 border-brand" : ""}`}>
            <span className="block text-[15px] font-semibold">{x.nome}</span>
            <span className="text-[13px] text-muted">{contagem[x.id] ?? 0} cliente(s)</span>
          </button>
        ))}
        {podeEditar && (
          <div className="card p-3 flex flex-col gap-2">
            <label htmlFor="nova" className="label">Nova tabela</label>
            <input id="nova" className="input" placeholder="Ex.: Parceiro 2027" value={nova} onChange={(e) => setNova(e.target.value)} />
            <button type="button" className="btn" onClick={criar}>Criar</button>
          </div>
        )}
      </nav>
      <section className="card flex-[3_1_520px] min-w-0 overflow-hidden">
        <div className="flex flex-wrap justify-between items-center gap-3 px-5 py-4">
          <h2 className="text-[17px] font-semibold">Tabela {t?.nome}</h2>
          {podeEditar && <button type="button" className="btn-primary" onClick={salvar}>Salvar preços</button>}
        </div>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[480px]">
            <thead><tr><th>Produto</th><th>Unidade</th><th>Preço</th></tr></thead>
            <tbody>
              {produtos.map((p) => (
                <tr key={p.id}>
                  <td className="font-semibold">{p.nome}</td>
                  <td className="text-muted">{p.unidade}</td>
                  <td>
                    <div className="flex items-center gap-1.5 w-40 h-10 border border-[#C9CED6] rounded-lg px-2.5">
                      <span className="text-muted text-sm">R$</span>
                      <input aria-label={`Preço de ${p.nome}`} disabled={!podeEditar} className="w-full outline-none font-semibold bg-transparent" value={valores[`${atual}:${p.id}`] ?? "0"} onChange={(e) => setValores({ ...valores, [`${atual}:${p.id}`]: e.target.value })} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {msg && <p className="text-sm text-muted px-5 py-3 border-t border-[#E6E9ED]">{msg}</p>}
      </section>
    </div>
  );
}
