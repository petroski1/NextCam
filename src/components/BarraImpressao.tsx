"use client";
import { useEffect } from "react";

export function BarraImpressao({ titulo, pagina, auto = true, children }: { titulo: string; pagina: string; auto?: boolean; children?: React.ReactNode }) {
  useEffect(() => {
    if (auto) { const t = setTimeout(() => window.print(), 600); return () => clearTimeout(t); }
  }, [auto]);
  return (
    <>
      <style>{`@page { ${pagina} } @media print { .no-print { display: none !important; } body { background: #fff; } }`}</style>
      <div className="no-print sticky top-0 z-10 bg-white border-b border-line px-6 py-3 flex flex-wrap items-center gap-3">
        <span className="font-semibold">{titulo}</span>
        <div className="flex flex-wrap gap-2 items-center">{children}</div>
        <button className="btn-primary ml-auto" onClick={() => window.print()}>Imprimir</button>
        <button className="btn" onClick={() => window.close()}>Fechar</button>
      </div>
    </>
  );
}
