import { EmailTeste } from "@/components/EmailTeste";
import { AVISO_ST, motivoErro } from "@/lib/avisos";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { ConfigForm } from "@/components/ConfigForm";
import { dataHoraBR } from "@/lib/format";


export default async function Configuracoes() {
  const { supabase, perfil } = await getSessao();
  if (perfil?.papel !== "admin") redirect("/admin");
  const [{ data: config }, { data: avisos }] = await Promise.all([
    supabase.from("configuracoes").select("*").eq("id", 1).maybeSingle(),
    supabase.from("notificacoes").select("*").order("created_at", { ascending: false }).limit(30),
  ]);
  const emailAtivo = !!process.env.RESEND_API_KEY;
  return (
    <>
      <div className="flex flex-col gap-1.5"><h1 className="h1">Configurações</h1><p className="text-muted text-[15px]">Dados usados nas faturas, no QR Code Pix, nos avisos e na página de vendas.</p></div>
      <ConfigForm inicial={config ?? {}} />
      <section className="card p-5 flex flex-col gap-3">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h2 className="text-[17px] font-semibold">Avisos por e-mail</h2>
          <span className={`chip ${emailAtivo ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>{emailAtivo ? "Envio ativo" : "Envio não configurado"}</span>
        </div>
        {!emailAtivo && <p className="text-sm text-muted">Os avisos já são registrados abaixo, mas só saem por e-mail depois de configurar um provedor de envio (Resend) na Vercel.</p>}
        {emailAtivo && <EmailTeste />}
        <p className="text-sm">O sistema avisa: a equipe quando chega uma solicitação do portal; o cliente quando a NextCam pede ajuste, recusa, aceita, marca como pronta ou entregue; e o cliente quando uma fatura é enviada ou cobrada.</p>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[620px]">
            <thead><tr><th>Quando</th><th>Aviso</th><th>Para</th><th>Situação</th></tr></thead>
            <tbody>
              {(avisos ?? []).map((a) => <tr key={a.id}><td className="whitespace-nowrap">{dataHoraBR(a.created_at)}</td><td>{a.assunto ?? a.evento}</td><td className="break-all">{a.para ?? "—"}</td><td><span className={`chip ${(AVISO_ST[a.status] ?? { cls: "" }).cls}`}>{(AVISO_ST[a.status] ?? { label: a.status }).label}</span>{a.erro && <div className="text-[13px] text-red-800 mt-1">{motivoErro(a.erro)}</div>}</td></tr>)}
              {!avisos?.length && <tr><td colSpan={4} className="text-center text-muted py-6">Nenhum aviso ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
