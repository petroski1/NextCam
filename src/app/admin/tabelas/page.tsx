import { getSessao } from "@/lib/supabase/server";
import { TabelasEditor } from "@/components/TabelasEditor";

export default async function Tabelas() {
  const { supabase, perfil } = await getSessao();
  const [tabelas, produtos, precos, clientes] = await Promise.all([
    supabase.from("tabelas_preco").select("id, nome").order("created_at"),
    supabase.from("produtos").select("id, nome, unidade").eq("ativo", true).order("ordem"),
    supabase.from("precos").select("tabela_id, produto_id, valor"),
    supabase.from("clientes").select("tabela_id"),
  ]);
  const contagem: Record<string, number> = {};
  (clientes.data ?? []).forEach((c) => c.tabela_id && (contagem[c.tabela_id] = (contagem[c.tabela_id] ?? 0) + 1));
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="h1">Tabelas de preço</h1>
        <p className="text-muted text-[15px]">Cada cliente usa uma tabela. Os valores entram sozinhos na OS conforme o material e a quantidade.</p>
      </div>
      <TabelasEditor tabelas={tabelas.data ?? []} produtos={produtos.data ?? []} precos={precos.data ?? []} contagem={contagem} podeEditar={perfil?.papel === "admin"} />
    </>
  );
}
