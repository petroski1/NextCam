import { dataHoraBR } from "@/lib/format";
import { AVISO_ST, motivoErro } from "@/lib/avisos";

type Aviso = { id: string; created_at: string; assunto: string | null; evento: string; para: string | null; status: string; erro: string | null };

export function HistoricoAvisos({ avisos, titulo = "E-mails enviados" }: { avisos: Aviso[]; titulo?: string }) {
  return (
    <section className="card p-5 flex flex-col gap-3">
      <h2 className="text-[17px] font-semibold">{titulo}</h2>
      {!avisos.length && <p className="text-sm text-muted">Nenhum e-mail enviado ainda.</p>}
      <ul className="flex flex-col gap-3">
        {avisos.map((a) => {
          const st = AVISO_ST[a.status] ?? { label: a.status, cls: "bg-[#F1F3F5]" };
          return (
            <li key={a.id} className="flex flex-col gap-1 border-b border-line last:border-0 pb-3 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`chip ${st.cls}`}>{st.label}</span>
                <span className="text-[14px] font-medium">{a.assunto ?? a.evento}</span>
              </div>
              <span className="text-[13px] text-muted">{dataHoraBR(a.created_at)}{a.para ? ` · para ${a.para}` : ""}</span>
              {a.erro && <span className="text-[13px] text-red-800">{motivoErro(a.erro)}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
