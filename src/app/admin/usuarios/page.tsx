import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { Usuarios } from "@/components/Usuarios";

export default async function UsuariosPage({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  const { cliente } = await searchParams;
  const { supabase, perfil } = await getSessao();
  if (perfil?.papel !== "admin") redirect("/admin");
  const [usuarios, clientes] = await Promise.all([
    supabase.from("perfis").select("id, nome, email, papel, ativo, cliente_id, clientes(nome)").order("nome"),
    supabase.from("clientes").select("id, nome, codigo").eq("ativo", true).order("nome"),
  ]);
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="h1">Usuários e acessos</h1>
        <p className="text-muted text-[15px]">Quem entra na parte da NextCam e quem entra na área restrita de cada cliente.</p>
      </div>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <Usuarios usuarios={(usuarios.data ?? []) as any} clientes={clientes.data ?? []} meuId={perfil.id} clienteInicial={cliente} />
    </>
  );
}
