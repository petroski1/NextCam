"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthShell } from "@/components/AuthShell";

export default function SetupPage() {
  const router = useRouter();
  const supabase = createClient();
  const [pode, setPode] = useState<boolean | null>(null);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    supabase.rpc("precisa_primeiro_admin").then(({ data }) => setPode(!!data));
  }, [supabase]);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const { error } = await supabase.rpc("criar_primeiro_admin", { p_email: email.trim(), p_senha: senha, p_nome: nome.trim() });
    if (error) {
      setErro(error.message);
      setCarregando(false);
      return;
    }
    const { error: e2 } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (e2) {
      router.replace("/login");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <AuthShell>
      <form onSubmit={criar} className="card w-full max-w-[440px] p-10 flex flex-col gap-5 shadow-sm">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-[26px] font-semibold">Primeiro acesso</h2>
          <p className="text-[15px] text-muted">Crie o administrador da NextCam. Esta tela só funciona uma vez; depois, os outros usuários são criados dentro do sistema.</p>
        </div>
        {pode === false ? (
          <p className="text-sm bg-soft rounded-xl px-3 py-3">O administrador já foi criado. <a className="font-semibold text-brand-dark" href="/login">Ir para o login</a></p>
        ) : (
          <>
            <div className="flex flex-col gap-2"><label htmlFor="nome" className="label">Seu nome</label><input id="nome" required className="input" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
            <div className="flex flex-col gap-2"><label htmlFor="email" className="label">E-mail (será o login)</label><input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="flex flex-col gap-2"><label htmlFor="senha" className="label">Senha (mínimo 8 caracteres)</label><input id="senha" type="password" minLength={8} required autoComplete="new-password" className="input" value={senha} onChange={(e) => setSenha(e.target.value)} /></div>
            {erro && <p className="text-sm font-medium text-orange-800 bg-orange-50 rounded-xl px-3 py-2">{erro}</p>}
            <button className="btn-primary h-12" disabled={carregando || pode === null}>{carregando ? "Criando…" : "Criar administrador"}</button>
          </>
        )}
      </form>
    </AuthShell>
  );
}
