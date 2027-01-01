"use client";
import { useState } from "react";
export function Copiar({ texto, rotulo = "Copiar código Pix" }: { texto: string; rotulo?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="btn" onClick={() => { navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 2000); }}>
      {ok ? "Copiado!" : rotulo}
    </button>
  );
}
