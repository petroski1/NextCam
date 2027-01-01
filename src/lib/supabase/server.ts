import { createServerClient } from "@supabase/ssr";
import { SUPABASE_URL, SUPABASE_KEY } from "@/lib/supabase/config";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // chamado de um Server Component: o middleware renova a sessão
          }
        },
      },
    }
  );
}

export type Perfil = {
  id: string;
  nome: string;
  email: string;
  papel: "admin" | "atendimento" | "producao" | "financeiro" | "cliente";
  cliente_id: string | null;
  ativo: boolean;
  trocar_senha: boolean;
};

export async function getSessao() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, perfil: null as Perfil | null };
  const { data: perfil } = await supabase.from("perfis").select("*").eq("id", user.id).maybeSingle();
  return { supabase, user, perfil: (perfil as Perfil | null) };
}
