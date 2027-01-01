"use client";
import { useState } from "react";
import { avisar } from "./Avisar";
export function Lembrete({ faturaId }: { faturaId: string }) {
  const [st, setSt] = useState<"" | "enviando" | "ok" | "erro">("");
  return (
    <button type="button" className={`btn h-9 ${st === "erro" ? "border-red-300 text-red-800" : ""}`} disabled={st === "enviando" || st === "ok"}
      title={st === "erro" ? "Não foi enviado. Veja o motivo no aviso do canto da tela." : undefined}
      onClick={async () => { setSt("enviando"); const r = await avisar("lembrete", { fatura_id: faturaId }); setSt(r.ok ? "ok" : "erro"); }}>
      {st === "enviando" ? "Enviando…" : st === "ok" ? "✓ Lembrete enviado" : st === "erro" ? "Não enviado · tentar de novo" : "Enviar lembrete"}
    </button>
  );
}
