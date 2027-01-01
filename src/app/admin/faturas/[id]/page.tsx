import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { carregarFatura } from "@/lib/fatura";
import { FaturaCorpo } from "@/components/FaturaCorpo";
import { FaturaAcoes } from "@/components/FaturaAcoes";
import { HistoricoAvisos } from "@/components/HistoricoAvisos";
import { PODE } from "@/lib/perms";
import { dataHoraBR, hojeSP, isoData } from "@/lib/format";
import { BotaoWhats } from "@/components/BotaoWhats";
import { linkWhats, mensagemCobranca, telefoneWhats } from "@/lib/whatsapp";
import { headers } from "next/headers";

export default async function Fatura({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await getSessao();
  if (!perfil || !PODE.verFaturas(perfil.papel)) redirect("/admin");
  const dados = await carregarFatura(supabase, id);
  if (!dados) notFound();
  const { f } = dados;
  const [{ data: cli }, { data: avisos }] = await Promise.all([
    supabase.from("clientes").select("celular, telefone").eq("id", f.cliente_id).maybeSingle(),
    supabase.from("notificacoes").select("id, created_at, assunto, evento, para, status, erro").eq("fatura_id", f.id).order("created_at", { ascending: false }),
  ]);
  const h = await headers();
  const base = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const hoje = isoData(hojeSP());
  const atraso = f.vencimento < hoje ? Math.round((new Date(hoje).getTime() - new Date(f.vencimento).getTime()) / 86400000) : 0;
  const tel = telefoneWhats(cli?.celular, cli?.telefone);
  const whats = linkWhats(tel, mensagemCobranca(dados.config, f.clientes?.nome ?? "", f, atraso, `${base}/portal/faturas?f=${f.id}`));
  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href={`/admin/extratos?cliente=${f.cliente_id}&de=${f.periodo_inicio}&ate=${f.periodo_fim}`} className="text-sm font-semibold text-brand-dark">← Extratos e faturas</Link>
        <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="h1">Fatura {f.numero}</h1>{f.status === "aberta" && <BotaoWhats href={whats} semNumero={!tel} />}</div>
        <p className="text-[15px] text-muted">{f.clientes?.nome} · {f.clientes?.codigo} · gerada em {dataHoraBR(f.created_at)}</p>
      </div>
      <FaturaCorpo dados={dados} />
      <FaturaAcoes id={f.id} status={f.status} podeFinanceiro={PODE.financeiro(perfil.papel)} />
      <HistoricoAvisos avisos={avisos ?? []} />
    </>
  );
}
