"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function EmailTeste() {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button className="btn disabled:opacity-60" disabled={enviando} onClick={async () => {
        setEnviando(true); setMsg(null);
        const r = await fetch("/api/notificar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evento: "teste" }) });
        const j = await r.json().catch(() => ({}));
        setEnviando(false);
        setMsg(j.ok ? { ok: true, t: "✓ E-mail de teste enviado para o e-mail da equipe. Confira a caixa de entrada (e o spam)." }
          : { ok: false, t: "Não enviou: " + (j.motivo || j.erro || "erro desconhecido") });
        router.refresh();
      }}>{enviando ? "Enviando…" : "Enviar e-mail de teste"}</button>
      {msg && <span className={`text-sm font-semibold rounded-lg px-3 py-1.5 ${msg.ok ? "bg-[#E6F4EC] text-[#187A42]" : "bg-[#FDECEC] text-[#B42318]"}`}>{msg.t}</span>}
    </div>
  );
}
