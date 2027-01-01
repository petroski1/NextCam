export const brl = (v: number | string | null | undefined) =>
  Number(v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const dataBR = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—";

export const dataHoraBR = (d: string | null | undefined) =>
  d
    ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

export const STATUS: Record<string, { label: string; cls: string }> = {
  solicitada: { label: "Nova solicitação", cls: "bg-orange-50 text-orange-800" },
  ajuste: { label: "Ajuste pedido", cls: "bg-amber-50 text-amber-800" },
  recusada: { label: "Recusada", cls: "bg-slate-100 text-slate-700" },
  recebida: { label: "Recebida", cls: "bg-slate-100 text-slate-700" },
  producao: { label: "Em produção", cls: "bg-blue-50 text-blue-800" },
  pronta: { label: "Pronta", cls: "bg-green-50 text-green-800" },
  entregue: { label: "Entregue", cls: "bg-[#23282F] text-white" },
  cancelada: { label: "Cancelada", cls: "bg-slate-100 text-slate-500" },
};

export const PAPEIS: Record<string, string> = {
  admin: "Administrador",
  atendimento: "Atendimento",
  producao: "Produção",
  financeiro: "Financeiro",
  cliente: "Cliente",
};

export const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

export function nomeArquivoSeguro(nome: string) {
  return nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]/g, "_");
}
