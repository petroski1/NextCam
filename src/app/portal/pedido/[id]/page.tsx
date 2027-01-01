import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataBR, dataHoraBR } from "@/lib/format";
import { Status } from "@/components/Status";
import { Arquivos } from "@/components/Arquivos";
import { Reenviar } from "@/components/Reenviar";

export default async function Pedido({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ enviado?: string }> }) {
  const { id } = await params;
  const { enviado } = await searchParams;
  const { supabase } = await getSessao();
  const { data: os } = await supabase.from("os").select("*, entregas(nome)").eq("id", id).maybeSingle();
  if (!os) notFound();
  const [itens, arquivos] = await Promise.all([
    supabase.from("os_itens").select("*").eq("os_id", id),
    supabase.from("os_arquivos").select("*").eq("os_id", id).order("created_at"),
  ]);
  const passos = ["solicitada", "producao", "pronta", "entregue"];
  const atual = os.status === "ajuste" ? 0 : os.status === "entregue" ? passos.length : Math.max(0, passos.indexOf(os.status === "recebida" ? "producao" : os.status));

  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href="/portal" className="text-sm font-semibold text-brand-dark">← Meus pedidos</Link>
        <div className="flex flex-wrap items-center gap-3"><h1 className="h1">{os.numero ? `OS ${os.numero}` : "Caso enviado"}</h1><Status s={os.status} /></div>
        <p className="text-[15px] text-muted">Paciente {os.paciente} · enviado em {dataHoraBR(os.created_at)}</p>
      </div>
      {enviado && os.status === "solicitada" && (
        <div className="rounded-2xl bg-green-50 border border-green-200 px-5 py-4 text-[15px] text-green-900"><strong>Caso enviado.</strong> A NextCam vai conferir e você acompanha o andamento por aqui.</div>
      )}
      {os.status === "ajuste" && <Reenviar id={os.id} mensagem={os.mensagem_cliente} />}
      {os.status === "recusada" && <div className="rounded-2xl bg-slate-100 px-5 py-4 text-[15px]">A NextCam recusou este caso{os.mensagem_cliente ? `: “${os.mensagem_cliente}”` : "."}</div>}
      {!["recusada", "cancelada"].includes(os.status) && (
        <section className="card px-6 py-5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
          {["Enviado", "Em produção", "Pronto", "Entregue"].map((l, k) => (
            <div key={l} className="flex items-center gap-3">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${k < atual ? "bg-green-700 text-white" : k === atual ? "bg-brand text-white" : "border-2 border-[#C9CED6] text-muted"}`}>{k < atual ? "✓" : k + 1}</span>
              <span className={`text-[14.5px] font-semibold ${k > atual ? "text-muted" : ""}`}>{l}{k === 3 && os.previsao && os.status !== "entregue" ? ` · previsão ${dataBR(os.previsao)}` : ""}</span>
            </div>
          ))}
        </section>
      )}
      <div className="flex flex-wrap gap-6 items-start">
        <section className="card flex-[2_1_520px] min-w-0 overflow-hidden">
          <h2 className="text-[17px] font-semibold px-5 py-4">Itens</h2>
          <div className="overflow-x-auto">
            <table className="tbl min-w-[480px]">
              <thead><tr><th>Material</th><th>Elementos</th><th className="text-right">Qtd.</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {(itens.data ?? []).map((i) => <tr key={i.id}><td className="font-semibold">{i.material}</td><td>{i.elementos?.length ? i.elementos.join(", ") : i.descricao ?? "—"}</td><td className="text-right">{i.qtd}</td><td className="text-right whitespace-nowrap">{brl(i.total)}</td></tr>)}
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {Number(os.frete) > 0 && <tr><td className="font-semibold">Frete</td><td>{(os.entregas as any)?.nome}</td><td className="text-right">1</td><td className="text-right whitespace-nowrap">{brl(os.frete)}</td></tr>}
                <tr><td className="font-bold">Total</td><td /><td /><td className="text-right font-bold whitespace-nowrap">{brl(os.total)}</td></tr>
              </tbody>
            </table>
          </div>
          {os.obs_externa && <p className="px-5 py-4 border-t border-[#E6E9ED] text-sm"><strong>Observações:</strong> {os.obs_externa}</p>}
        </section>
        <div className="flex-[1_1_320px] min-w-0">
          <Arquivos arquivos={arquivos.data ?? []} osId={os.id} clienteId={os.cliente_id} podeEnviar={["solicitada", "ajuste"].includes(os.status)} />
        </div>
      </div>
      <Link href={`/portal/novo?duplicar=${os.id}`} className="btn self-start">Repetir este pedido para outro paciente</Link>
    </>
  );
}
