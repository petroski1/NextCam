import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { dataHoraBR } from "@/lib/format";
import { PODE } from "@/lib/perms";
import { Movimentar, NovoItemEstoque } from "@/components/EstoqueAcoes";

const num = (v: number) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 3 });

export default async function Estoque() {
  const { supabase, perfil } = await getSessao();
  const pode = perfil ? PODE.estoque(perfil.papel) : false;
  const [{ data: itens }, { data: movs }, { data: produtos }] = await Promise.all([
    supabase.from("estoque_itens").select("*, produtos(nome)").eq("ativo", true).order("nome"),
    supabase.from("estoque_movimentos").select("*, estoque_itens(nome, unidade), os(numero)").order("created_at", { ascending: false }).limit(25),
    supabase.from("produtos").select("id, nome").order("ordem"),
  ]);
  const lista = itens ?? [];
  const baixos = lista.filter((i) => Number(i.quantidade) <= Number(i.minimo));
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="h1">Estoque</h1>
        <p className="text-muted text-[15px]">Quando uma OS entra em produção, o sistema dá baixa sozinho no material da cor usada. Se a OS for cancelada, devolve.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <div className="card p-5 flex flex-col gap-1.5"><span className="text-[13.5px] text-muted">Itens cadastrados</span><span className="font-display text-[30px] font-semibold">{lista.length}</span></div>
        <div className={`card p-5 flex flex-col gap-1.5 ${baixos.length ? "border-orange-200" : ""}`}><span className={`text-[13.5px] ${baixos.length ? "text-orange-800 font-semibold" : "text-muted"}`}>No mínimo ou abaixo</span><span className={`font-display text-[30px] font-semibold ${baixos.length ? "text-orange-800" : ""}`}>{baixos.length}</span></div>
      </div>
      <div className="flex flex-wrap gap-6 items-start">
        <div className="flex-[2_1_600px] min-w-0 flex flex-col gap-5">
          <section className="card overflow-hidden">
            <h2 className="text-[17px] font-semibold px-5 py-4">Itens</h2>
            <div className="overflow-x-auto">
              <table className="tbl min-w-[640px]">
                <thead><tr><th>Item</th><th>Material</th><th>Cor</th><th className="text-right">Quantidade</th><th className="text-right">Mínimo</th><th>Situação</th></tr></thead>
                <tbody>
                  {lista.map((i) => {
                    const baixo = Number(i.quantidade) <= Number(i.minimo);
                    return (
                      <tr key={i.id}>
                        <td className="font-semibold">{i.nome}</td>
                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        <td>{(i.produtos as any)?.nome ?? "—"}</td>
                        <td>{i.cor || "Qualquer"}</td>
                        <td className={`text-right whitespace-nowrap ${baixo ? "text-orange-800 font-semibold" : ""}`}>{num(i.quantidade)} {i.unidade}</td>
                        <td className="text-right whitespace-nowrap">{num(i.minimo)} {i.unidade}</td>
                        <td><span className={`chip ${baixo ? "bg-orange-50 text-orange-800" : "bg-green-50 text-green-800"}`}>{baixo ? "Repor" : "Ok"}</span></td>
                      </tr>
                    );
                  })}
                  {!lista.length && <tr><td colSpan={6} className="text-center text-muted py-8">Nenhum item cadastrado.{pode ? " Use o formulário ao lado." : ""}</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <section className="card p-5 flex flex-col gap-3">
            <h2 className="text-[17px] font-semibold">Movimentações recentes</h2>
            <ol className="flex flex-col gap-2.5">
              {(movs ?? []).map((m) => (
                <li key={m.id} className="flex gap-3 items-start text-sm">
                  <span className={`chip shrink-0 ${Number(m.quantidade) < 0 ? "bg-orange-50 text-orange-800" : "bg-green-50 text-green-800"}`}>{Number(m.quantidade) > 0 ? "+" : ""}{num(m.quantidade)}</span>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  <div><span className="font-semibold">{(m.estoque_itens as any)?.nome}</span> · {m.motivo ?? m.tipo}{m.os_id && <> · <Link className="text-brand-dark font-semibold" href={`/admin/os/${m.os_id}`}>OS {(m.os as any)?.numero ?? ""}</Link></>}<div className="text-xs text-muted">{m.usuario_nome} · {dataHoraBR(m.created_at)}</div></div>
                </li>
              ))}
              {!movs?.length && <p className="text-sm text-muted">Nenhuma movimentação ainda.</p>}
            </ol>
          </section>
        </div>
        {pode && (
          <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-5">
            <Movimentar itens={lista.map((i) => ({ id: i.id, nome: i.nome, unidade: i.unidade }))} />
            <NovoItemEstoque produtos={produtos ?? []} />
          </div>
        )}
      </div>
    </>
  );
}
