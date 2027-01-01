"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { AuthShell } from "@/components/AuthShell";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [setup, setSetup] = useState(false);

  useEffect(() => {
    supabase.rpc("precisa_primeiro_admin").then(({ data }) => setSetup(!!data));
  }, [supabase]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error || !data.user) {
      setErro("E-mail ou senha incorretos.");
      setCarregando(false);
      return;
    }
    const { data: perfil } = await supabase.from("perfis").select("papel, ativo, trocar_senha").eq("id", data.user.id).maybeSingle();
    if (!perfil || !perfil.ativo) {
      await supabase.auth.signOut();
      setErro("Seu acesso não está liberado. Fale com a NextCam.");
      setCarregando(false);
      return;
    }
    const next = new URLSearchParams(window.location.search).get("next") ?? "";
    const area = perfil.papel === "cliente" ? "/portal" : "/admin";
    const destino = next.startsWith(area) ? next : area;
    router.replace(perfil.trocar_senha ? `/trocar-senha?next=${encodeURIComponent(destino)}` : destino);
    router.refresh();
  }

  return (
    <AuthShell>
      <form onSubmit={entrar} className="card w-full max-w-[420px] p-10 flex flex-col gap-5 shadow-sm">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-[28px] font-semibold">Entrar</h2>
          <p className="text-[15px] text-muted">Use o acesso enviado pela NextCam. Clientes e equipe entram pelo mesmo lugar.</p>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="label">E-mail</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contato@clinica.com.br" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="senha" className="label">Senha</label>
          <input id="senha" type="password" required autoComplete="current-password" className="input" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        {erro && <p className="text-sm font-medium text-orange-800 bg-orange-50 rounded-xl px-3 py-2">{erro}</p>}
        <button className="btn-primary h-12 text-base" disabled={carregando}>{carregando ? "Entrando…" : "Entrar"}</button>
        <p className="text-[13px] text-muted text-center">Esqueceu a senha? Peça uma nova à NextCam.</p>
        {setup && (
          <Link href="/setup" className="text-center text-sm font-semibold text-brand-dark">Primeiro acesso: criar o administrador</Link>
        )}
      </form>
    </AuthShell>
  );
}
