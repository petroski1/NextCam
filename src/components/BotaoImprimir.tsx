"use client";
export function BotaoImprimir({ rotulo = "Imprimir" }: { rotulo?: string }) {
  return <button type="button" className="btn print:hidden" onClick={() => window.print()}>{rotulo}</button>;
}
