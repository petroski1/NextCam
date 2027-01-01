import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { brl, dataBR, dataHoraBR } from "@/lib/format";
import { Status } from "@/components/Status";
import { Arquivos } from "@/components/Arquivos";
import { OSAcoes } from "@/components/OSAcoes";
import { HistoricoAvisos } from "@/components/HistoricoAvisos";
import { Resposta } from "@/components/Resposta";
import { PODE } from "@/lib/perms";
import { Imprimir } from "@/components/Imprimir";

export default async function DetalheOS({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await getSessao();
  const papel = perfil!.papel;
  const valores = PODE.verValores(papel);
  const { data: os } = await supabase.from("os").select("*, clientes(id, nome, codigo, tabelas_preco(nome)), entregas(nome)").eq("id", id).maybeSingle();
  if (!os) notFound();
  const [itens, arquivos, nota, hist, avisos] = await Promise.all([
    supabase.from("os_itens").select("*").eq("os_id", id).order("material"),
    supabase.from("os_arquivos").select("*").eq("os_id", id).order("created_at"),
    supabase.from("os_notas_internas").select("texto").eq("os_id", id).maybeSingle(),
    supabase.from("os_historico").select("*").eq("os_id", id).order("created_at", { ascending: false }),
    supabase.from("notificacoes").select("id, created_at, assunto, evento, para, status, erro").eq("os_id", id).order("created_at", { ascending: false }),
  ]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cli = os.clientes as any;
  const pendente = os.status === "solicitada" || os.status === "ajuste";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Link href={pendente ? "/admin/solicitacoes" : "/admin/os"} className="text-sm font-semibold text-brand-dark">← {pendente ? "Solicitações" : "Ordens de serviço"}</Link>
          <div className="flex flex-wrap items-center gap-3"><h1 className="h1">{os.numero ? `OS ${os.numero}` : "Solicitação do portal"}</h1><Status s={os.status} /></div>
          <p className="text-[15px] text-muted">{cli?.nome} · paciente {os.paciente} · {os.origem === "portal" ? "enviada pelo portal" : "aberta pela equipe"} em {dataHoraBR(os.created_at)}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {os.numero && <Imprimir id={os.id} />}
          {PODE.criarOS(papel) && <Link href={`/admin/os/nova?duplicar=${os.id}`} className="btn">Duplicar</Link>}
        </div>
      </div>
      {pendente && PODE.responderSolicitacao(papel) && <Resposta id={os.id} status={os.status} mensagem={os.mensagem_cliente} />}
      <div className="flex flex-wrap gap-6 items-start">
        <div className="flex-[2_1_560px] min-w-0 flex flex-col gap-5">
          <section className="card overflow-hidden">
            <h2 className="text-[17px] font-semibold px-5 py-4">Itens da OS</h2>
            <div className="overflow-x-auto">
              <table className="tbl min-w-[520px]">
                <thead><tr><th>Material</th><th>Elementos</th><th className="text-right">Qtd.</th>{valores && <><th className="text-right">Valor unit.</th><th className="text-right">Total</th></>}</tr></thead>
                <tbody>
                  {(itens.data ?? []).map((i) => (
                    <tr key={i.id}><td className="font-semibold">{i.material}</td><td>{i.elementos?.length ? i.elementos.join(", ") : i.descricao ?? "—"}</td><td className="text-right">{i.qtd}</td>{valores && <><td className="text-right whitespace-nowrap">{brl(i.valor_unit)}</td><td className="text-right whitespace-nowrap">{brl(i.total)}</td></>}</tr>
                  ))}
                  {valores && Number(os.frete) > 0 && <tr><td className="font-semibold">Frete</td>{/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}<td>{(os.entregas as any)?.nome}</td><td className="text-right">1</td><td className="text-right whitespace-nowrap">{brl(os.frete)}</td><td className="text-right whitespace-nowrap">{brl(os.frete)}</td></tr>}
                  {valores && <tr><td className="font-bold">Total</td><td /><td /><td /><td className="text-right font-bold whitespace-nowrap">{brl(os.total)}</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <Arquivos arquivos={arquivos.data ?? []} osId={os.id} clienteId={os.cliente_id} podeEnviar={papel !== "financeiro"} />
          <section className="card p-5 flex flex-col gap-1.5">
            <h2 className="text-sm font-semibold text-[#3A414B]">Observações do cliente / externas</h2>
            <p className="text-[14.5px] leading-relaxed whitespace-pre-line">{os.obs_externa || "—"}</p>
          </section>
        </div>
        <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-5">
          <section className="card p-5 flex flex-col gap-3 text-[14.5px]">
            <h2 className="text-[17px] font-semibold mb-1">Dados da OS</h2>
            <div className="flex justify-between gap-3"><span className="text-muted">Cliente</span><Link href={`/admin/clientes/${cli?.id}`} className="font-semibold text-brand-dark text-right">{cli?.nome}</Link></div>
            <div className="flex justify-between gap-3"><span className="text-muted">Código</span><span className="font-semibold">{cli?.codigo}</span></div>
            {valores && <div className="flex justify-between gap-3"><span className="text-muted">Tabela</span><span className="font-semibold">{cli?.tabelas_preco?.nome ?? "—"}</span></div>}
            <div className="flex justify-between gap-3"><span className="text-muted">Cor para fresagem</span><span className="font-semibold">{os.cor ?? "—"}</span></div>
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <div className="flex justify-between gap-3"><span className="text-muted">Entrega</span><span className="font-semibold">{(os.entregas as any)?.nome ?? "—"}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted">Previsão</span><span className="font-semibold">{dataBR(os.previsao)}</span></div>
          </section>
          {!pendente && <OSAcoes id={os.id} status={os.status} previsao={os.previsao} nota={nota.data?.texto ?? ""} podeStatus={PODE.mudarStatus(papel)} podeCancelar={PODE.cancelarOS(papel)} />}
          <section className="card p-5 flex flex-col gap-3.5">
            <h2 className="text-[17px] font-semibold">Histórico de alterações</h2>
            <p className="text-[13px] text-muted">Nada é apagado: cada mudança fica registrada com quem fez e quando.</p>
            <ol className="flex flex-col gap-3.5">
              {(hist.data ?? []).map((h, k) => (
                <li key={h.id} className="flex gap-3"><span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${k === 0 ? "bg-brand" : "bg-[#9AA2AD]"}`} /><div className="flex flex-col gap-0.5"><span className="text-sm"><strong>{h.usuario_nome}</strong> {h.acao}</span><span className="text-xs text-muted">{dataHoraBR(h.created_at)}</span></div></li>
              ))}
            </ol>
          </section>
          <HistoricoAvisos avisos={avisos.data ?? []} />
        </div>
      </div>
    </>
  );
}
