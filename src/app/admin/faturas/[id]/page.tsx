import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { carregarFatura } from "@/lib/fatura";
import { FaturaCorpo } from "@/components/FaturaCorpo";
import { FaturaAcoes } from "@/components/FaturaAcoes";
import { PODE } from "@/lib/perms";
import { dataHoraBR } from "@/lib/format";

export default async function Fatura({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await getSessao();
  if (!perfil || !PODE.verFaturas(perfil.papel)) redirect("/admin");
  const dados = await carregarFatura(supabase, id);
  if (!dados) notFound();
  const { f } = dados;
  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href={`/admin/extratos?cliente=${f.cliente_id}&de=${f.periodo_inicio}&ate=${f.periodo_fim}`} className="text-sm font-semibold text-brand-dark">← Extratos e faturas</Link>
        <h1 className="h1">Fatura {f.numero}</h1>
        <p className="text-[15px] text-muted">{f.clientes?.nome} · {f.clientes?.codigo} · gerada em {dataHoraBR(f.created_at)}</p>
      </div>
      <FaturaCorpo dados={dados} />
      <FaturaAcoes id={f.id} status={f.status} podeFinanceiro={PODE.financeiro(perfil.papel)} />
    </>
  );
}
