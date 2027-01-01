import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { ClienteForm } from "@/components/ClienteForm";

export default async function NovoCliente() {
  const { supabase } = await getSessao();
  const { data: tabelas } = await supabase.from("tabelas_preco").select("id, nome").order("nome");
  return (
    <>
      <div className="flex flex-col gap-2"><Link href="/admin/clientes" className="text-sm font-semibold text-brand-dark">← Clientes</Link><h1 className="h1">Novo cliente</h1></div>
      <ClienteForm tabelas={tabelas ?? []} />
    </>
  );
}
