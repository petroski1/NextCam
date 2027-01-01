// Dispara o aviso por e-mail em segundo plano (não bloqueia a tela se falhar).
export function avisar(evento: string, dados: { os_id?: string; fatura_id?: string; cliente_id?: string }) {
  fetch("/api/notificar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evento, ...dados }) }).catch(() => {});
}
