// Textos e cores dos avisos por e-mail, e tradução dos erros do Resend.
export const AVISO_ST: Record<string, { label: string; cls: string }> = {
  enviado: { label: "Enviado", cls: "bg-green-50 text-green-800" },
  erro: { label: "Não enviado", cls: "bg-red-50 text-red-800" },
  sem_provedor: { label: "Não enviado · e-mail não configurado", cls: "bg-amber-50 text-amber-800" },
  sem_destinatario: { label: "Não enviado · sem e-mail cadastrado", cls: "bg-amber-50 text-amber-800" },
};

export function motivoErro(erro: string | null | undefined): string {
  if (!erro) return "";
  let msg = erro;
  try { msg = JSON.parse(erro).message ?? erro; } catch { /* texto puro */ }
  const teste = msg.match(/only send testing emails to your own email address \(([^)]+)\)/i);
  if (teste) return `O Resend está em modo de teste e só entrega para ${teste[1]}. Para enviar aos clientes, verifique um domínio da NextCam no Resend.`;
  if (/api key is invalid|invalid api key/i.test(msg)) return "A chave do Resend é inválida. Confira a RESEND_API_KEY na Vercel.";
  if (/domain is not verified|not verified/i.test(msg)) return "O domínio do remetente ainda não foi verificado no Resend.";
  if (/rate limit|too many/i.test(msg)) return "Muitos envios seguidos. Tente de novo em alguns segundos.";
  return "O Resend recusou o envio: " + msg.slice(0, 160);
}
