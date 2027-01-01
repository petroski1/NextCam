"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { dataHoraBR, nomeArquivoSeguro } from "@/lib/format";

type Arq = { id: string; nome: string; path: string; tamanho: number | null; versao: number; created_at: string };

export function Arquivos({ arquivos, osId, clienteId, podeEnviar }: { arquivos: Arq[]; osId: string; clienteId: string; podeEnviar: boolean }) {
  const supabase = createClient();
  const router = useRouter();
  const [enviando, setEnviando] = useState("");
  const [erro, setErro] = useState("");

  async function baixar(a: Arq) {
    const { data, error } = await supabase.storage.from("arquivos").createSignedUrl(a.path, 120, { download: a.nome });
    if (error || !data) return setErro("Não foi possível baixar: " + error?.message);
    window.location.href = data.signedUrl;
  }

  async function baixarTodos() {
    for (const a of arquivos) {
      const { data } = await supabase.storage.from("arquivos").createSignedUrl(a.path, 120, { download: a.nome });
      if (data) window.open(data.signedUrl, "_blank");
    }
  }

  async function enviar(fs: FileList | null) {
    if (!fs) return;
    setErro("");
    const lista = Array.from(fs);
    for (let k = 0; k < lista.length; k++) {
      const f = lista[k];
      if (f.size > 50 * 1024 * 1024) { setErro(`${f.name} passa de 50 MB.`); continue; }
      setEnviando(`Enviando ${k + 1} de ${lista.length}…`);
      const versao = arquivos.filter((a) => a.nome === f.name).length + 1;
      const path = `${clienteId}/${osId}/${Date.now()}_${nomeArquivoSeguro(f.name)}`;
      const up = await supabase.storage.from("arquivos").upload(path, f, { contentType: f.type || "application/octet-stream" });
      if (up.error) { setErro(`Falha ao enviar ${f.name}: ${up.error.message}`); continue; }
      const ins = await supabase.from("os_arquivos").insert({ os_id: osId, nome: f.name, path, tamanho: f.size, versao });
      if (ins.error) setErro(ins.error.message);
    }
    setEnviando("");
    router.refresh();
  }

  return (
    <section className="card p-5 flex flex-col gap-3.5">
      <div className="flex flex-wrap justify-between items-center gap-2.5">
        <h2 className="text-[17px] font-semibold">Arquivos</h2>
        <div className="flex gap-2 flex-wrap">
          {podeEnviar && (
            <label className="btn cursor-pointer">
              <input type="file" multiple className="sr-only" onChange={(e) => enviar(e.target.files)} />
              {enviando || "Enviar arquivo"}
            </label>
          )}
          {arquivos.length > 1 && <button type="button" className="btn bg-graphite text-white border-graphite hover:bg-black" onClick={baixarTodos}>Baixar todos</button>}
        </div>
      </div>
      {arquivos.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-3 px-3.5 py-3 border border-[#E6E9ED] rounded-xl">
          <span className="px-2 py-1 rounded-md bg-graphite text-white text-xs font-bold">{a.nome.split(".").pop()?.toUpperCase()}</span>
          <div className="flex-[1_1_200px] flex flex-col">
            <span className="text-[14.5px] font-semibold break-all">{a.nome} {a.versao > 1 && <span className="font-medium text-brand-dark">versão {a.versao}</span>}</span>
            <span className="text-[13px] text-muted">Enviado em {dataHoraBR(a.created_at)}{a.tamanho ? ` · ${(a.tamanho / 1024 / 1024).toFixed(1)} MB` : ""}</span>
          </div>
          <button type="button" className="btn h-9" onClick={() => baixar(a)}>Baixar</button>
        </div>
      ))}
      {!arquivos.length && <p className="text-sm text-muted">Nenhum arquivo enviado.</p>}
      {erro && <p className="text-sm font-medium text-orange-800 bg-orange-50 rounded-xl px-3 py-2">{erro}</p>}
    </section>
  );
}
