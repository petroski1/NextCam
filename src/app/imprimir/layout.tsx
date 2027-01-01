import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ImprimirLayout({ children }: { children: React.ReactNode }) {
  const { user, perfil } = await getSessao();
  if (!user || !perfil) redirect("/login");
  return <div className="min-h-screen bg-[#E9ECF0] print:bg-white">{children}</div>;
}
