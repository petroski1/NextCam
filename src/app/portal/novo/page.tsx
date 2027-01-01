import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";
import { carregarCatalogo, carregarClientes, carregarDuplicar } from "@/lib/catalogo";
import { OSForm } from "@/components/OSForm";

export default async function NovoCaso({ searchParams }: { searchParams: Promise<{ duplicar?: string }> }) {
  const { duplicar } = await searchParams;
  const { supabase, perfil } = await getSessao();
  const [cat, clientes, inicial] = await Promise.all([carregarCatalogo(supabase), carregarClientes(supabase, perfil!.cliente_id!), carregarDuplicar(supabase, duplicar)]);
  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href="/portal" className="text-sm font-semibold text-brand-dark">← Meus pedidos</Link>
        <h1 className="h1">Enviar novo caso</h1>
        <p className="text-sm text-muted">O número da OS é gerado quando a NextCam confere o caso. Você acompanha tudo em Meus pedidos.</p>
      </div>
      <OSForm modo="portal" clientes={clientes} inicial={inicial} {...cat} />
    </>
  );
}
