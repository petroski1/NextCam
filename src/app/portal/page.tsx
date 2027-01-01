import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataBR } from "@/lib/format";
import { Status } from "@/components/Status";

export default async function Portal() {
  const { supabase, perfil } = await getSessao();
  const { data: cliente } = await supabase.from("clientes").select("nome").eq("id", perfil!.cliente_id!).maybeSingle();
  const { data: pedidos } = await supabase
    .from("os")
    .select("id, numero, paciente, status, total, previsao, created_at, mensagem_cliente, os_itens(material, elementos, qtd)")
    .order("created_at", { ascending: false })
    .limit(100);
  const lista = pedidos ?? [];
  const cont = (s: string[]) => lista.filter((p) => s.includes(p.status)).length;
  const ajustes = lista.filter((p) => p.status === "ajuste");

  return (
    <>
      <div className="flex flex-wrap gap-6 items-stretch">
        <div className="flex-[2_1_480px] rounded-2xl bg-graphite p-8 flex flex-col gap-4 justify-between">
          <div className="flex flex-col gap-2.5">
            <p className="text-sm font-semibold text-[#8FB6F2]">Olá, {cliente?.nome}</p>
            <h1 className="font-display text-3xl font-semibold text-white leading-tight">Envie um novo caso em poucos minutos.</h1>
            <p className="text-[15.5px] text-[#C3C9D1] leading-relaxed max-w-lg">Marque os dentes, escolha o material, anexe os arquivos STL ou PLY e veja o valor na hora, pela sua tabela.</p>
          </div>
          <Link href="/portal/novo" className="btn-primary h-12 self-start px-6 text-[15.5px]">+ Enviar novo caso</Link>
        </div>
        <div className="flex-[1_1_260px] grid grid-cols-2 gap-4">
          {[["Em conferência", cont(["solicitada"])], ["Em produção", cont(["producao", "recebida"])], ["Prontos", cont(["pronta"])], ["Entregues", cont(["entregue"])]].map(([l, v]) => (
            <div key={l as string} className="card p-4 flex flex-col gap-1.5"><span className="text-[13.5px] text-muted">{l}</span><span className="font-display text-3xl font-semibold">{v}</span></div>
          ))}
        </div>
      </div>
      {ajustes.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex flex-col gap-2">
          <h2 className="text-[16px] font-semibold text-amber-900">A NextCam pediu um ajuste</h2>
          {ajustes.map((p) => (
            <Link key={p.id} href={`/portal/pedido/${p.id}`} className="text-sm text-amber-900">Paciente <strong>{p.paciente}</strong>: “{p.mensagem_cliente}” <span className="font-semibold underline">Ver e reenviar</span></Link>
          ))}
        </section>
      )}
      <section className="card overflow-hidden">
        <h2 className="text-[18px] font-semibold px-5 py-4">Meus pedidos</h2>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[720px]">
            <thead><tr><th>Nº OS</th><th>Paciente</th><th>Material · elementos</th><th>Status</th><th>Previsão</th><th className="text-right">Valor</th></tr></thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap"><Link href={`/portal/pedido/${p.id}`} className="font-semibold text-brand-dark">{p.numero ?? "Aguardando nº"}</Link><div className="text-xs text-muted">{dataBR(p.created_at)}</div></td>
                  <td>{p.paciente}</td>
                  <td className="text-[13.5px]">{(p.os_itens ?? []).map((i) => `${i.material}${i.elementos?.length ? " " + i.elementos.join(", ") : ` (${i.qtd})`}`).join(" + ")}</td>
                  <td><Status s={p.status === "solicitada" ? "solicitada" : p.status} /></td>
                  <td className="whitespace-nowrap">{dataBR(p.previsao)}</td>
                  <td className="text-right whitespace-nowrap">{brl(p.total)}</td>
                </tr>
              ))}
              {!lista.length && <tr><td colSpan={6} className="text-center text-muted py-10">Você ainda não enviou nenhum caso. <Link href="/portal/novo" className="font-semibold text-brand-dark">Enviar o primeiro</Link></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
