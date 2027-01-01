// Dispara o aviso por e-mail e devolve o resultado. Também avisa a tela (toast) quando há alguém da equipe olhando.
export type ResultadoAviso = { ok: boolean; para?: string; motivo?: string };

export async function avisar(evento: string, dados: { os_id?: string; fatura_id?: string; cliente_id?: string }): Promise<ResultadoAviso> {
  let res: ResultadoAviso;
  try {
    const r = await fetch("/api/notificar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evento, ...dados }) });
    res = await r.json();
  } catch {
    res = { ok: false, motivo: "Sem conexão com o servidor." };
  }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("aviso-email", { detail: res }));
  return res;
}

export function textoAviso(r: ResultadoAviso) {
  return r.ok ? `✓ E-mail enviado para ${r.para}` : `E-mail não enviado: ${r.motivo ?? "erro desconhecido"}`;
}
