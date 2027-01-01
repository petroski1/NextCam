"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ResultadoAviso } from "./Avisar";

// Mostra no canto da tela o resultado de cada e-mail disparado pela equipe.
export function AvisoToast() {
  const router = useRouter();
  const [r, setR] = useState<ResultadoAviso | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const h = (e: Event) => {
      setR((e as CustomEvent<ResultadoAviso>).detail);
      router.refresh();
      clearTimeout(t);
      t = setTimeout(() => setR(null), 9000);
    };
    window.addEventListener("aviso-email", h);
    return () => { window.removeEventListener("aviso-email", h); clearTimeout(t); };
  }, [router]);
  if (!r) return null;
  return (
    <div role="status" className={`fixed bottom-5 right-5 z-50 max-w-md rounded-2xl border shadow-lg px-5 py-4 flex gap-3 items-start ${r.ok ? "bg-[#E6F4EC] border-green-200 text-[#14532D]" : "bg-[#FDECEC] border-red-200 text-[#7F1D1D]"}`}>
      <div className="flex flex-col gap-1">
        <strong className="text-[14.5px]">{r.ok ? "E-mail enviado" : "E-mail não enviado"}</strong>
        <span className="text-[13.5px]">{r.ok ? `Para: ${r.para}` : r.motivo}</span>
      </div>
      <button aria-label="Fechar" className="ml-auto text-lg leading-none opacity-60 hover:opacity-100" onClick={() => setR(null)}>×</button>
    </div>
  );
}
