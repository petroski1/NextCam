"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avisar } from "./Avisar";

export function Reenviar({ id, mensagem }: { id: string; mensagem: string | null }) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex flex-col gap-3">
      <h2 className="text-[16px] font-semibold text-amber-900">A NextCam pediu um ajuste</h2>
      <p className="text-[15px] text-amber-900">“{mensagem}”</p>
      <p className="text-sm text-amber-900">Envie o que foi pedido no quadro de arquivos abaixo e clique em reenviar.</p>
      {erro && <p className="text-sm text-orange-800">{erro}</p>}
      <button
        className="btn-primary self-start"
        onClick={async () => {
          const { error } = await createClient().rpc("reenviar_solicitacao", { p_os: id });
          if (error) return setErro(error.message);
          avisar("nova_solicitacao", { os_id: id });
          router.refresh();
        }}
      >
        Reenviar para a NextCam
      </button>
    </section>
  );
}
