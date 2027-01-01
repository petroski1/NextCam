"use client";
import { useState } from "react";
import { avisar } from "./Avisar";
export function Lembrete({ faturaId }: { faturaId: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="btn h-9" disabled={ok} onClick={() => { avisar("lembrete", { fatura_id: faturaId }); setOk(true); }}>
      {ok ? "Lembrete enviado" : "Enviar lembrete"}
    </button>
  );
}
