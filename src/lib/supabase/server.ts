import { createServerClient } from "@supabase/ssr";
import { SUPABASE_URL, SUPABASE_KEY } from "@/lib/supabase/config";
import { cookies } from "next/headers";
import { cache } from "react";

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

// Uma vez por requisição (o layout e a página compartilham o resultado).
// getClaims confere o token localmente quando o projeto usa chaves assimétricas,
// sem ir ao servidor de login a cada clique.
export const getSessao = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) return { supabase, user: null, perfil: null as Perfil | null };
  const user = { id: sub, email: (data.claims.email as string | undefined) ?? "" };
  const { data: perfil } = await supabase.from("perfis").select("*").eq("id", sub).maybeSingle();
  return { supabase, user, perfil: (perfil as Perfil | null) };
});
