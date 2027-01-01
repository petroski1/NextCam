"use client";
import { useState } from "react";

const TAM = [["50x30", "50 × 30"], ["60x40", "60 × 40"], ["100x50", "100 × 50"], ["100x150", "100 × 150 (caixa)"]];

export function Imprimir({ id }: { id: string }) {
  const [aberto, setAberto] = useState(false);
  const abrir = (q: string) => { window.open(`/imprimir/os/${id}?${q}`, "_blank"); setAberto(false); };
  return (
    <div className="relative">
      <button type="button" className="btn" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>Imprimir ▾</button>
      {aberto && (
        <div className="absolute right-0 top-12 z-20 card shadow-lg p-1.5 w-64 flex flex-col">
          <span className="px-3 pt-1.5 pb-1 text-xs font-semibold text-muted">Etiqueta térmica (mm)</span>
          {TAM.map(([k, l]) => <button key={k} type="button" className="text-left px-3 py-2 rounded-lg hover:bg-soft text-sm" onClick={() => abrir(`tipo=etiqueta&tam=${k}`)}>{l}</button>)}
          <div className="h-px bg-line my-1" />
          <button type="button" className="text-left px-3 py-2 rounded-lg hover:bg-soft text-sm" onClick={() => abrir("tipo=abertura")}>Folha de abertura (caixa)</button>
          <button type="button" className="text-left px-3 py-2 rounded-lg hover:bg-soft text-sm" onClick={() => abrir("tipo=fechamento")}>Folha de fechamento</button>
        </div>
      )}
    </div>
  );
}
