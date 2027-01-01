"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PAPEIS } from "@/lib/format";

type U = { id: string; nome: string; email: string; papel: string; ativo: boolean; cliente_id: string | null; clientes?: { nome: string } | null };
type C = { id: string; nome: string; codigo: string };

export function Usuarios({ usuarios, clientes, meuId, clienteInicial }: { usuarios: U[]; clientes: C[]; meuId: string; clienteInicial?: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [aba, setAba] = useState<"equipe" | "cliente">(clienteInicial ? "cliente" : "equipe");
  const [tipo, setTipo] = useState<"equipe" | "cliente">(clienteInicial ? "cliente" : "equipe");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [papel, setPapel] = useState("atendimento");
  const [clienteId, setClienteId] = useState(clienteInicial ?? clientes[0]?.id ?? "");
  const [erro, setErro] = useState("");
  const [senha, setSenha] = useState<{ email: string; senha: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setOcupado(true);
    const { data, error } = await supabase.rpc("admin_criar_usuario", {
      p_email: email.trim(), p_nome: nome.trim(), p_papel: tipo === "cliente" ? "cliente" : papel, p_cliente: tipo === "cliente" ? clienteId : null,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    setSenha({ email: email.trim(), senha: data as string });
    setNome("");
    setEmail("");
    router.refresh();
  }

  async function redefinir(u: U) {
    if (!confirm(`Gerar uma nova senha provisória para ${u.email}?`)) return;
    const { data, error } = await supabase.rpc("admin_redefinir_senha", { p_usuario: u.id });
    if (error) return setErro(error.message);
    setSenha({ email: u.email, senha: data as string });
  }

  async function alternar(u: U) {
    const { error } = await supabase.from("perfis").update({ ativo: !u.ativo }).eq("id", u.id);
    if (error) return setErro(error.message);
    router.refresh();
  }

  const lista = usuarios.filter((u) => (aba === "cliente" ? u.papel === "cliente" : u.papel !== "cliente"));

  return (
    <div className="flex flex-wrap gap-6 items-start">
      <div className="flex-[2_1_600px] min-w-0 flex flex-col gap-5">
        <nav className="flex gap-1.5 border-b border-line">
          {(["equipe", "cliente"] as const).map((a) => (
            <button key={a} type="button" aria-pressed={aba === a} onClick={() => { setAba(a); setTipo(a); }} className={`h-11 px-3.5 -mb-px text-[14.5px] border-b-2 ${aba === a ? "border-brand font-semibold" : "border-transparent text-muted"}`}>
              {a === "equipe" ? "Equipe NextCam" : "Clientes (área restrita)"} <span className="ml-1 chip bg-soft text-muted">{usuarios.filter((u) => (a === "cliente" ? u.papel === "cliente" : u.papel !== "cliente")).length}</span>
            </button>
          ))}
        </nav>
        <section className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="tbl min-w-[640px]">
              <thead><tr><th>Nome</th><th>E-mail</th><th>{aba === "cliente" ? "Cliente" : "Perfil"}</th><th>Status</th><th className="text-right"><span className="sr-only">Ações</span></th></tr></thead>
              <tbody>
                {lista.map((u) => (
                  <tr key={u.id}>
                    <td className="font-semibold">{u.nome}</td>
                    <td className="break-all">{u.email}</td>
                    <td>{aba === "cliente" ? u.clientes?.nome : PAPEIS[u.papel]}</td>
                    <td><span className={`chip ${u.ativo ? "bg-green-50 text-green-800" : "bg-slate-100 text-slate-700"}`}>{u.ativo ? "Ativo" : "Bloqueado"}</span></td>
                    <td className="text-right whitespace-nowrap">
                      {u.id !== meuId && (
                        <>
                          <button type="button" className="btn h-9 mr-2" onClick={() => redefinir(u)}>Nova senha</button>
                          <button type="button" className="btn h-9" onClick={() => alternar(u)}>{u.ativo ? "Bloquear" : "Desbloquear"}</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {!lista.length && <tr><td colSpan={5} className="text-center text-muted py-8">Nenhum usuário aqui ainda.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        {aba === "equipe" && (
          <section className="card p-5 text-sm flex flex-col gap-2">
            <h2 className="text-[17px] font-semibold">O que cada perfil faz</h2>
            <p><strong>Administrador:</strong> tudo, inclusive usuários e preços.</p>
            <p><strong>Atendimento:</strong> solicitações do portal, OS e clientes.</p>
            <p><strong>Produção:</strong> andamento das OS e estoque, sem ver valores.</p>
            <p><strong>Financeiro:</strong> clientes, extratos, faturas e devedores.</p>
          </section>
        )}
      </div>
      <aside className="flex-[1_1_320px] min-w-0 card p-6 flex flex-col gap-4">
        {senha ? (
          <div className="flex flex-col gap-3">
            <h2 className="text-[17px] font-semibold">Acesso pronto</h2>
            <p className="text-sm">Envie estes dados para a pessoa. A senha é provisória: no primeiro acesso ela cria a própria senha. <strong>Esta senha não aparece de novo.</strong></p>
            <div className="rounded-xl bg-soft p-3.5 text-sm flex flex-col gap-1.5">
              <span>Endereço: <strong>{typeof window !== "undefined" ? window.location.origin : ""}/login</strong></span>
              <span>Login: <strong className="break-all">{senha.email}</strong></span>
              <span>Senha provisória: <strong className="font-mono">{senha.senha}</strong></span>
            </div>
            <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(`Acesso ao sistema NextCam\nEndereço: ${window.location.origin}/login\nLogin: ${senha.email}\nSenha provisória: ${senha.senha}`)}>Copiar mensagem</button>
            <button type="button" className="btn-primary" onClick={() => setSenha(null)}>Criar outro usuário</button>
          </div>
        ) : (
          <form onSubmit={criar} className="flex flex-col gap-4">
            <h2 className="text-[17px] font-semibold">Criar usuário</h2>
            <div role="group" aria-label="Tipo" className="flex bg-soft rounded-xl p-1 gap-1">
              {(["equipe", "cliente"] as const).map((t) => (
                <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)} className={`flex-1 h-10 rounded-lg text-sm ${tipo === t ? "bg-white shadow-sm font-semibold" : "text-muted"}`}>{t === "equipe" ? "Equipe NextCam" : "Cliente"}</button>
              ))}
            </div>
            <div className="flex flex-col gap-1.5"><label htmlFor="un" className="label">Nome</label><input id="un" required className="input" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="ue" className="label">E-mail (será o login)</label><input id="ue" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            {tipo === "equipe" ? (
              <div className="flex flex-col gap-1.5"><label htmlFor="up" className="label">Perfil</label><select id="up" className="input" value={papel} onChange={(e) => setPapel(e.target.value)}>{["atendimento", "producao", "financeiro", "admin"].map((p) => <option key={p} value={p}>{PAPEIS[p]}</option>)}</select></div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="uc" className="label">Cliente</label>
                <select id="uc" className="input" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome} · {c.codigo}</option>)}</select>
                <span className="text-xs text-muted">O usuário só vê os pedidos deste cliente.</span>
              </div>
            )}
            <p className="text-[13px] text-[#3A414B] bg-[#F6F7F9] rounded-xl p-3">O sistema gera uma senha provisória e mostra aqui uma única vez. No primeiro acesso, a pessoa cria a própria senha.</p>
            {erro && <p className="text-sm font-medium text-orange-800 bg-orange-50 rounded-xl px-3 py-2">{erro}</p>}
            <button className="btn-primary h-12" disabled={ocupado || (tipo === "cliente" && !clientes.length)}>{ocupado ? "Criando…" : "Criar acesso"}</button>
          </form>
        )}
      </aside>
    </div>
  );
}
