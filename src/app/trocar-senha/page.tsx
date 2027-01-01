"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthShell } from "@/components/AuthShell";

export default function TrocarSenhaPage() {
  const router = useRouter();
  const supabase = createClient();
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (senha.length < 8) return setErro("A senha precisa de pelo menos 8 caracteres.");
    if (senha !== conf) return setErro("As duas senhas não são iguais.");
    setCarregando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      setErro("Não foi possível trocar a senha: " + error.message);
      setCarregando(false);
      return;
    }
    await supabase.rpc("senha_trocada");
    const next = new URLSearchParams(window.location.search).get("next") ?? "";
    router.replace(next.startsWith("/portal") || next.startsWith("/admin") ? next : "/entrar");
    router.refresh();
  }

  return (
    <AuthShell>
      <form onSubmit={salvar} className="card w-full max-w-[420px] p-10 flex flex-col gap-5 shadow-sm">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-[26px] font-semibold">Crie sua senha</h2>
          <p className="text-[15px] text-muted">Você entrou com uma senha provisória. Escolha uma senha sua para continuar.</p>
        </div>
        <div className="flex flex-col gap-2"><label htmlFor="s1" className="label">Nova senha</label><input id="s1" type="password" autoComplete="new-password" className="input" value={senha} onChange={(e) => setSenha(e.target.value)} /></div>
        <div className="flex flex-col gap-2"><label htmlFor="s2" className="label">Repita a nova senha</label><input id="s2" type="password" autoComplete="new-password" className="input" value={conf} onChange={(e) => setConf(e.target.value)} /></div>
        {erro && <p className="text-sm font-medium text-orange-800 bg-orange-50 rounded-xl px-3 py-2">{erro}</p>}
        <button className="btn-primary h-12" disabled={carregando}>{carregando ? "Salvando…" : "Salvar e entrar"}</button>
      </form>
    </AuthShell>
  );
}
