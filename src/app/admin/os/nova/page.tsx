import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { carregarCatalogo, carregarClientes, carregarDuplicar } from "@/lib/catalogo";
import { OSForm } from "@/components/OSForm";

export default async function NovaOS({ searchParams }: { searchParams: Promise<{ duplicar?: string }> }) {
  const { duplicar } = await searchParams;
  const { supabase } = await getSessao();
  const [cat, clientes, inicial] = await Promise.all([carregarCatalogo(supabase), carregarClientes(supabase), carregarDuplicar(supabase, duplicar)]);
  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href="/admin/os" className="text-sm font-semibold text-brand-dark">← Ordens de serviço</Link>
        <h1 className="h1">{inicial ? "Nova OS (cópia de uma anterior)" : "Nova ordem de serviço"}</h1>
        <p className="text-sm text-muted">O número é gerado ao salvar e nunca se repete, mesmo com várias OS abertas ao mesmo tempo.</p>
      </div>
      {clientes.length === 0 ? (
        <div className="card p-6 text-[15px]">Cadastre um cliente antes de abrir uma OS. <Link className="font-semibold text-brand-dark" href="/admin/clientes/novo">Cadastrar cliente</Link></div>
      ) : (
        <OSForm modo="equipe" clientes={clientes} inicial={inicial} {...cat} />
      )}
    </>
  );
}
