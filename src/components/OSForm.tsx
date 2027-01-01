"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { brl, LOWER, nomeArquivoSeguro, UPPER } from "@/lib/format";
import { avisar } from "./Avisar";

export type Produto = { id: string; nome: string; unidade: string; por_elemento: boolean };
export type Entrega = { codigo: string; nome: string; descricao: string | null; valor: number };
export type ClienteOpt = { id: string; nome: string; codigo: string; tabela_id: string | null; tabela_nome?: string | null };
export type Preco = { tabela_id: string; produto_id: string; valor: number };
type Item = { produto_id: string; elementos: number[]; qtd: number; descricao: string };
export type Inicial = { cliente_id?: string; paciente?: string; cor?: string; entrega?: string; obs_externa?: string; itens?: Item[] };

const CORES = ["A1", "A2", "A3", "A3,5", "A4", "B1", "B2", "B3", "C1", "C2", "D2", "BL1", "BL2", "BL3", "BL4", "Outra"];
const LIMITE = 50 * 1024 * 1024;

export function OSForm(props: {
  modo: "equipe" | "portal";
  clientes: ClienteOpt[];
  produtos: Produto[];
  precos: Preco[];
  entregas: Entrega[];
  inicial?: Inicial;
}) {
  const { modo, clientes, produtos, precos, entregas, inicial } = props;
  const router = useRouter();
  const supabase = createClient();
  const [clienteId, setClienteId] = useState(inicial?.cliente_id ?? (modo === "portal" ? clientes[0]?.id ?? "" : ""));
  const [busca, setBusca] = useState("");
  const [listaAberta, setListaAberta] = useState(false);
  const [paciente, setPaciente] = useState(inicial?.paciente ?? "");
  const [cor, setCor] = useState(inicial?.cor ?? "A2");
  const [entrega, setEntrega] = useState(inicial?.entrega ?? entregas[0]?.codigo ?? "");
  const [obsExt, setObsExt] = useState(inicial?.obs_externa ?? "");
  const [obsInt, setObsInt] = useState("");
  const [produtoId, setProdutoId] = useState(produtos[0]?.id ?? "");
  const [sel, setSel] = useState<number[]>([]);
  const [qtdAvulsa, setQtdAvulsa] = useState(1);
  const [descricao, setDescricao] = useState("");
  const [itens, setItens] = useState<Item[]>(inicial?.itens ?? []);
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState("");

  const cliente = clientes.find((c) => c.id === clienteId);
  const preco = (pid: string) => Number(precos.find((p) => p.tabela_id === cliente?.tabela_id && p.produto_id === pid)?.valor ?? 0);
  const produto = produtos.find((p) => p.id === produtoId);
  const usados = useMemo(() => itens.flatMap((i) => i.elementos), [itens]);
  const subtotal = itens.reduce((t, i) => t + preco(i.produto_id) * i.qtd, 0);
  const frete = Number(entregas.find((e) => e.codigo === entrega)?.valor ?? 0);
  const filtrados = clientes.filter((c) => (c.nome + " " + c.codigo).toLowerCase().includes(busca.toLowerCase())).slice(0, 8);

  function toggle(n: number) {
    setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));
  }

  function adicionar() {
    if (!produto) return;
    if (produto.por_elemento) {
      if (!sel.length) return;
      const els = [...sel].sort((a, b) => a - b);
      setItens((i) => [...i, { produto_id: produto.id, elementos: els, qtd: els.length, descricao: "" }]);
      setSel([]);
    } else {
      setItens((i) => [...i, { produto_id: produto.id, elementos: [], qtd: Math.max(1, qtdAvulsa), descricao }]);
      setDescricao("");
      setQtdAvulsa(1);
    }
  }

  function escolherArquivos(fs: FileList | null) {
    if (!fs) return;
    const novos = Array.from(fs);
    const grandes = novos.filter((f) => f.size > LIMITE);
    if (grandes.length) setErro(`Arquivo acima de 50 MB: ${grandes.map((f) => f.name).join(", ")}`);
    setArquivos((a) => [...a, ...novos.filter((f) => f.size <= LIMITE)]);
  }

  async function salvar() {
    setErro("");
    if (!clienteId) return setErro("Escolha o cliente.");
    if (!paciente.trim()) return setErro("Informe o nome do paciente.");
    if (!itens.length) return setErro("Adicione pelo menos um material à OS.");
    setEnviando("Salvando a OS…");
    const { data: os, error } = await supabase
      .from("os")
      .insert({
        cliente_id: clienteId,
        paciente: paciente.trim(),
        cor,
        entrega: entrega || null,
        obs_externa: obsExt.trim() || null,
        status: modo === "equipe" ? "producao" : "solicitada",
        origem: modo === "equipe" ? "equipe" : "portal",
      })
      .select("id")
      .single();
    if (error || !os) {
      setEnviando("");
      return setErro("Não foi possível salvar: " + (error?.message ?? ""));
    }
    const { error: e2 } = await supabase.from("os_itens").insert(
      itens.map((i) => ({ os_id: os.id, produto_id: i.produto_id, elementos: i.elementos, qtd: i.qtd, descricao: i.descricao || null }))
    );
    if (e2) {
      setEnviando("");
      return setErro("A OS foi criada, mas os itens falharam: " + e2.message);
    }
    if (modo === "equipe" && obsInt.trim()) {
      await supabase.from("os_notas_internas").insert({ os_id: os.id, texto: obsInt.trim() });
    }
    for (let k = 0; k < arquivos.length; k++) {
      const f = arquivos[k];
      setEnviando(`Enviando arquivo ${k + 1} de ${arquivos.length}…`);
      const path = `${clienteId}/${os.id}/${Date.now()}_${nomeArquivoSeguro(f.name)}`;
      const up = await supabase.storage.from("arquivos").upload(path, f, { contentType: f.type || "application/octet-stream" });
      if (up.error) {
        setErro(`Falha ao enviar ${f.name}: ${up.error.message}`);
        continue;
      }
      await supabase.from("os_arquivos").insert({ os_id: os.id, nome: f.name, path, tamanho: f.size });
    }
    if (modo === "portal") avisar("nova_solicitacao", { os_id: os.id });
    router.push(modo === "equipe" ? `/admin/os/${os.id}` : `/portal/pedido/${os.id}?enviado=1`);
    router.refresh();
  }

  const dente = (n: number) => {
    const on = sel.includes(n);
    const usado = usados.includes(n);
    return (
      <button
        key={n}
        type="button"
        aria-pressed={on}
        aria-label={`Dente ${n}`}
        onClick={() => toggle(n)}
        disabled={!produto?.por_elemento}
        className={`w-8 h-11 rounded-lg text-[13px] font-semibold transition ${
          on ? "bg-brand text-white border-2 border-brand" : usado ? "bg-line text-[#3A414B] border border-[#9AA2AD]" : "bg-white text-[#3A414B] border border-[#C9CED6] hover:border-brand"
        } disabled:opacity-40`}
      >
        {n}
      </button>
    );
  };

  return (
    <div className="flex flex-wrap gap-6 items-start">
      <div className="flex-[2_1_600px] min-w-0 flex flex-col gap-5">
        <section className="card p-6 flex flex-col gap-4">
          <h2 className="text-[17px] font-semibold">{modo === "equipe" ? "1. Cliente e paciente" : "1. Paciente"}</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4">
            {modo === "equipe" ? (
              <div className="flex flex-col gap-1.5 relative">
                <label htmlFor="cli" className="label">Cliente</label>
                <input
                  id="cli"
                  className="input"
                  autoComplete="off"
                  placeholder="Digite o nome ou código"
                  value={listaAberta ? busca : cliente ? `${cliente.nome} · ${cliente.codigo}` : busca}
                  onFocus={() => { setListaAberta(true); setBusca(""); }}
                  onBlur={() => setTimeout(() => setListaAberta(false), 150)}
                  onChange={(e) => setBusca(e.target.value)}
                />
                {listaAberta && (
                  <div className="absolute top-[74px] left-0 right-0 z-10 card shadow-lg p-1.5 flex flex-col max-h-72 overflow-auto">
                    {filtrados.map((c) => (
                      <button key={c.id} type="button" onMouseDown={() => { setClienteId(c.id); setListaAberta(false); }} className="text-left px-3 py-2.5 rounded-lg hover:bg-soft">
                        <div className="text-[14.5px] font-semibold">{c.nome}</div>
                        <div className="text-xs text-muted">{c.codigo} · tabela {c.tabela_nome ?? "—"}</div>
                      </button>
                    ))}
                    {!filtrados.length && <p className="text-sm text-muted px-3 py-2">Nenhum cliente encontrado.</p>}
                  </div>
                )}
                <span className="text-xs text-green-800 font-medium">{cliente ? `Valores pela tabela ${cliente.tabela_nome ?? "—"}` : "Digite para buscar o cliente"}</span>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="label">Cliente</span>
                <div className="input flex items-center bg-[#F6F7F9] border-[#E6E9ED] text-[#3A414B]">{cliente?.nome}</div>
                <span className="text-xs text-green-800 font-medium">Valores pela sua tabela</span>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pac" className="label">Nome do paciente</label>
              <input id="pac" className="input" value={paciente} onChange={(e) => setPaciente(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="cor" className="label">Cor para a fresagem</label>
              <select id="cor" className="input" value={cor} onChange={(e) => setCor(e.target.value)}>
                {CORES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </section>

        <section className="card p-6 flex flex-col gap-4">
          <div className="flex flex-wrap justify-between gap-2 items-baseline">
            <h2 className="text-[17px] font-semibold">2. Material e elementos</h2>
            <span className="text-[13.5px] text-muted">Escolha o material, marque os dentes e adicione. Pode repetir com outro material.</span>
          </div>
          <div role="group" aria-label="Material" className="flex flex-wrap gap-2">
            {produtos.map((p) => {
              const on = p.id === produtoId;
              return (
                <button key={p.id} type="button" aria-pressed={on} onClick={() => { setProdutoId(p.id); setSel([]); }}
                  className={`h-11 px-3.5 rounded-xl text-[14.5px] font-semibold flex items-center gap-2 ${on ? "border-2 border-brand bg-brand-soft" : "border border-[#C9CED6] bg-white"}`}>
                  {p.nome} <span className="font-medium text-muted">{cliente ? brl(preco(p.id)) : ""}</span>
                </button>
              );
            })}
          </div>
          {produto?.por_elemento ? (
            <div className="border border-[#E6E9ED] rounded-xl p-5 bg-[#F9FAFB] overflow-x-auto">
              <div className="min-w-[590px] flex flex-col gap-3.5">
                <div className="flex justify-between text-xs font-semibold tracking-wider text-muted"><span>DIREITA DO PACIENTE</span><span>ARCADA SUPERIOR</span><span>ESQUERDA DO PACIENTE</span></div>
                <div className="flex justify-center gap-3"><div className="flex gap-[3px]">{UPPER.slice(0, 8).map(dente)}</div><div className="w-px bg-[#C9CED6]" /><div className="flex gap-[3px]">{UPPER.slice(8).map(dente)}</div></div>
                <div className="h-px bg-[#C9CED6]" />
                <div className="flex justify-center gap-3"><div className="flex gap-[3px]">{LOWER.slice(0, 8).map(dente)}</div><div className="w-px bg-[#C9CED6]" /><div className="flex gap-[3px]">{LOWER.slice(8).map(dente)}</div></div>
                <div className="text-center text-xs font-semibold tracking-wider text-muted">ARCADA INFERIOR</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
              <div className="flex flex-col gap-1.5"><label htmlFor="desc" className="label">Descrição</label><input id="desc" className="input" placeholder="Ex.: guia cirúrgica, placa" value={descricao} onChange={(e) => setDescricao(e.target.value)} /></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="qtd" className="label">Quantidade</label><input id="qtd" type="number" min={1} className="input" value={qtdAvulsa} onChange={(e) => setQtdAvulsa(Number(e.target.value))} /></div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-brand-soft">
            <span className="text-[14.5px]">
              {produto?.por_elemento
                ? sel.length
                  ? `${produto.nome} · elementos ${[...sel].sort((a, b) => a - b).join(", ")} · ${sel.length} × ${brl(preco(produto.id))} = ${brl(sel.length * preco(produto.id))}`
                  : "Nenhum dente marcado. Clique nos números acima."
                : `${produto?.nome} · ${qtdAvulsa} × ${brl(preco(produto?.id ?? ""))}`}
            </span>
            <button type="button" className="btn-primary" onClick={adicionar} disabled={produto?.por_elemento ? !sel.length : false}>Adicionar à OS</button>
          </div>
          <div className="overflow-x-auto border border-[#E6E9ED] rounded-xl">
            <table className="tbl min-w-[560px]">
              <thead><tr><th>Material</th><th>Elementos</th><th className="text-right">Qtd.</th><th className="text-right">Valor unit.</th><th className="text-right">Total</th><th><span className="sr-only">Remover</span></th></tr></thead>
              <tbody>
                {itens.map((i, k) => {
                  const p = produtos.find((x) => x.id === i.produto_id);
                  return (
                    <tr key={k}>
                      <td className="font-semibold">{p?.nome}</td>
                      <td>{i.elementos.length ? i.elementos.join(", ") : i.descricao || "—"}</td>
                      <td className="text-right">{i.qtd}</td>
                      <td className="text-right whitespace-nowrap">{brl(preco(i.produto_id))}</td>
                      <td className="text-right whitespace-nowrap font-semibold">{brl(preco(i.produto_id) * i.qtd)}</td>
                      <td className="text-right"><button type="button" aria-label="Remover item" onClick={() => setItens((it) => it.filter((_, j) => j !== k))} className="text-muted hover:text-orange-800 px-2">✕</button></td>
                    </tr>
                  );
                })}
                {!itens.length && <tr><td colSpan={6} className="text-center text-muted py-6">Nenhum material adicionado ainda.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card p-6 flex flex-col gap-4">
          <h2 className="text-[17px] font-semibold">3. Arquivos STL e PLY</h2>
          <label className="border-2 border-dashed border-[#C9CED6] rounded-xl p-6 flex flex-col items-center gap-2 bg-[#F9FAFB] cursor-pointer hover:border-brand">
            <input type="file" multiple accept=".stl,.ply,.obj,.zip,.pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => escolherArquivos(e.target.files)} />
            <span className="text-[15px] font-semibold">Clique para escolher os arquivos</span>
            <span className="text-[13px] text-muted">STL ou PLY · vários arquivos · até 50 MB cada</span>
          </label>
          {arquivos.map((f, k) => (
            <div key={k} className="flex flex-wrap items-center gap-3 px-3.5 py-3 border border-[#E6E9ED] rounded-xl">
              <span className="px-2 py-1 rounded-md bg-graphite text-white text-xs font-bold">{f.name.split(".").pop()?.toUpperCase()}</span>
              <span className="flex-1 text-[14.5px] font-semibold break-all">{f.name}</span>
              <span className="text-[13px] text-muted">{(f.size / 1024 / 1024).toFixed(1)} MB</span>
              <button type="button" aria-label={`Remover ${f.name}`} className="text-muted hover:text-orange-800 px-2" onClick={() => setArquivos((a) => a.filter((_, j) => j !== k))}>✕</button>
            </div>
          ))}
        </section>

        <section className="card p-6 flex flex-col gap-4">
          <h2 className="text-[17px] font-semibold">4. Entrega e observações</h2>
          <div role="group" aria-label="Tipo de entrega" className="flex flex-wrap gap-2.5">
            {entregas.map((e) => {
              const on = e.codigo === entrega;
              return (
                <button key={e.codigo} type="button" aria-pressed={on} onClick={() => setEntrega(e.codigo)}
                  className={`flex-[1_1_170px] min-h-16 px-3.5 py-2.5 rounded-xl text-left flex flex-col justify-center gap-0.5 ${on ? "border-2 border-brand bg-brand-soft" : "border border-[#C9CED6] bg-white"}`}>
                  <span className="text-[14.5px] font-semibold">{e.nome}{Number(e.valor) > 0 ? ` · ${brl(e.valor)}` : ""}</span>
                  <span className="text-[13px] text-muted">{e.descricao}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="obse" className="label">{modo === "equipe" ? "Observações externas" : "Observações para a NextCam"}</label>
              <textarea id="obse" rows={4} className="input h-auto py-2.5" value={obsExt} onChange={(e) => setObsExt(e.target.value)} />
              <span className="text-xs text-muted">{modo === "equipe" ? "O cliente vê no portal." : "Vão junto com o caso para a produção."}</span>
            </div>
            {modo === "equipe" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="obsi" className="label">Observações internas</label>
                <textarea id="obsi" rows={4} className="input h-auto py-2.5 bg-orange-50/40 border-orange-200" value={obsInt} onChange={(e) => setObsInt(e.target.value)} />
                <span className="text-xs text-orange-800 font-medium">Só a equipe NextCam vê.</span>
              </div>
            )}
          </div>
        </section>
      </div>

      <aside className="flex-[1_1_300px] min-w-0 card p-6 flex flex-col gap-4 lg:sticky lg:top-6">
        <h2 className="text-[17px] font-semibold">Resumo</h2>
        <div className="flex flex-col gap-2.5 text-[14.5px]">
          <div className="flex justify-between gap-3"><span className="text-muted">Cliente</span><span className="font-semibold text-right">{cliente?.nome ?? "—"}</span></div>
          <div className="flex justify-between"><span className="text-muted">Itens</span><span className="font-semibold">{itens.length}</span></div>
          <div className="flex justify-between"><span className="text-muted">Elementos</span><span className="font-semibold">{usados.length}</span></div>
          <div className="flex justify-between"><span className="text-muted">Arquivos</span><span className="font-semibold">{arquivos.length}</span></div>
        </div>
        <div className="h-px bg-[#E6E9ED]" />
        <div className="flex flex-col gap-2.5 text-[14.5px]">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{brl(subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Frete</span><span>{frete > 0 ? brl(frete) : entrega === "sedex" ? "Pago pelo cliente" : "—"}</span></div>
        </div>
        <div className="flex justify-between items-baseline px-4 py-3.5 rounded-xl bg-graphite text-white">
          <span className="text-sm text-[#C3C9D1]">Total</span>
          <span className="font-display text-[26px] font-semibold">{brl(subtotal + frete)}</span>
        </div>
        <p className="text-[13px] text-muted leading-relaxed">
          {modo === "equipe" ? "A OS entra direto em produção e recebe o número na hora." : "A NextCam confere o caso e você acompanha o andamento em Meus pedidos."}
        </p>
        {erro && <p className="text-sm font-medium text-orange-800 bg-orange-50 rounded-xl px-3 py-2">{erro}</p>}
        <button type="button" className="btn-primary h-12 text-[15.5px]" disabled={!!enviando} onClick={salvar}>
          {enviando || (modo === "equipe" ? "Abrir OS" : "Enviar caso")}
        </button>
      </aside>
    </div>
  );
}
