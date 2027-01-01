import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataHoraBR } from "@/lib/format";
import { Status } from "@/components/Status";

export default async function Solicitacoes() {
  const { supabase } = await getSessao();
  const { data } = await supabase
    .from("os")
    .select("id, paciente, status, total, created_at, mensagem_cliente, clientes(nome), os_itens(material, elementos, qtd), os_arquivos(id)")
    .in("status", ["solicitada", "ajuste"])
    .order("created_at", { ascending: true });
  const novas = (data ?? []).filter((o) => o.status === "solicitada");
  const ajuste = (data ?? []).filter((o) => o.status === "ajuste");

  const Cartao = ({ o }: { o: NonNullable<typeof data>[number] }) => (
    <Link href={`/admin/os/${o.id}`} className="card p-4 flex flex-col gap-1.5 hover:border-brand">
      <div className="flex justify-between gap-2 items-center">
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <span className="text-[15px] font-semibold">{(o.clientes as any)?.nome}</span>
        <Status s={o.status} />
      </div>
      <span className="text-[13.5px] text-[#3A414B]">Paciente {o.paciente} · {(o.os_itens ?? []).map((i) => `${i.material}${i.elementos?.length ? " " + i.elementos.join(", ") : ""}`).join(" + ")}</span>
      <span className="text-[12.5px] text-muted">{dataHoraBR(o.created_at)} · {o.os_arquivos?.length ?? 0} arquivo(s) · {brl(o.total)}</span>
      {o.status === "ajuste" && o.mensagem_cliente && <span className="text-[12.5px] text-amber-800">Pedido ao cliente: {o.mensagem_cliente}</span>}
    </Link>
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="h1">Solicitações do portal</h1>
          <p className="text-muted text-[15px]">Casos enviados pelos clientes na área restrita. A equipe confere e aceita, e o caso vira OS em produção.</p>
        </div>
        <span className="chip bg-orange-50 text-orange-800 text-sm px-3.5 py-2">{novas.length} aguardando conferência</span>
      </div>
      <section className="card px-5 py-4 grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3 text-sm">
        {["Cliente envia o caso no portal", "Chega aqui com aviso no sino", "Equipe confere e aceita ou pede ajuste", "Cliente acompanha o status no portal"].map((t, k) => (
          <div key={t} className="flex gap-2.5 items-center"><span className="w-7 h-7 rounded-full bg-brand-soft text-brand-dark font-bold text-[13px] flex items-center justify-center shrink-0">{k + 1}</span>{t}</div>
        ))}
      </section>
      <div className="flex flex-col gap-3">
        <h2 className="text-[17px] font-semibold">Novas</h2>
        {novas.map((o) => <Cartao key={o.id} o={o} />)}
        {!novas.length && <p className="text-sm text-muted">Nenhuma solicitação nova.</p>}
      </div>
      {ajuste.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="text-[17px] font-semibold">Aguardando ajuste do cliente</h2>
          {ajuste.map((o) => <Cartao key={o.id} o={o} />)}
        </div>
      )}
    </>
  );
}
