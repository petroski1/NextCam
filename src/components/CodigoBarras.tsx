"use client";
import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

export function CodigoBarras({ valor, altura = 40, largura = 1.6 }: { valor: string; altura?: number; largura?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (ref.current) JsBarcode(ref.current, valor, { format: "CODE128", displayValue: false, height: altura, width: largura, margin: 0 });
  }, [valor, altura, largura]);
  return <svg ref={ref} role="img" aria-label={`Código de barras ${valor}`} className="max-w-full" />;
}
