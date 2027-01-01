"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { dataBR, nomeArquivoSeguro } from "@/lib/format";

const TIPOS: [string, string][] = [["contrato_social", "Contrato social"], ["comprovante_endereco", "Comprovante de endereço"], ["rg", "RG do responsável"], ["outro", "Outro documento"]];
type Doc = { id: string; tipo: string; nome: string; path: string; created_at: string };

export function ClienteDocs({ clienteId, docs }: { clienteId: string; docs: Doc[] }) {
  const supabase = createClient();
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState("");

  async function enviar(tipo: string, f: File | undefined) {
    if (!f) return;
    setOcupado(tipo);
    const path = `clientes/${clienteId}/${Date.now()}_${nomeArquivoSeguro(f.name)}`;
    const up = await supabase.storage.from("arquivos").upload(path, f);
    if (up.error) { setOcupado(""); return setErro(up.error.message); }
    await supabase.from("cliente_documentos").insert({ cliente_id: clienteId, tipo, nome: f.name, path });
    setOcupado("");
    router.refresh();
  }
  async function ver(d: Doc) {
    const { data } = await supabase.storage.from("arquivos").createSignedUrl(d.path, 120);
    if (data) window.open(data.signedUrl, "_blank");
  }

  return (
    <section className="card p-5 flex flex-col gap-3">
      <h2 className="text-[17px] font-semibold">Documentos</h2>
      {TIPOS.map(([tipo, label]) => {
        const d = docs.filter((x) => x.tipo === tipo);
        return (
          <div key={tipo} className={`flex flex-wrap items-center gap-3 p-3 rounded-xl border ${d.length ? "border-[#E6E9ED]" : "border-dashed border-orange-200 bg-orange-50/40"}`}>
            <div className="flex-1 flex flex-col min-w-[160px]">
              <span className="text-[14.5px] font-semibold">{label}</span>
              {d.map((x) => <button key={x.id} type="button" onClick={() => ver(x)} className="text-left text-xs text-brand-dark break-all">{x.nome} · {dataBR(x.created_at)}</button>)}
              {!d.length && <span className="text-xs text-orange-800">Pendente</span>}
            </div>
            <label className="btn h-9 cursor-pointer">
              <input type="file" className="sr-only" onChange={(e) => enviar(tipo, e.target.files?.[0])} />
              {ocupado === tipo ? "Enviando…" : d.length ? "Substituir" : "Anexar"}
            </label>
          </div>
        );
      })}
      {erro && <p className="text-sm text-orange-800">{erro}</p>}
    </section>
  );
}
