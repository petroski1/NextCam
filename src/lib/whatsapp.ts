import { pixCopiaECola } from "./pix";
import { brl, dataCurta } from "./format";

type Config = { pix_chave?: string | null; pix_nome?: string; pix_cidade?: string; mensagem_cobranca?: string | null } | null;
type Fatura = { numero: string; total: number | string; vencimento: string };

export function telefoneWhats(...tels: (string | null | undefined)[]) {
  for (const t of tels) {
    const d = (t ?? "").replace(/\D/g, "");
    if (d.length >= 10) return d.startsWith("55") && d.length >= 12 ? d : "55" + d;
  }
  return "";
}

export function mensagemCobranca(config: Config, cliente: string, f: Fatura, diasAtraso: number, link: string) {
  const pix = config?.pix_chave
    ? pixCopiaECola({ chave: config.pix_chave, nome: config.pix_nome ?? "NEXTCAM", cidade: config.pix_cidade ?? "CAMPINAS", valor: Number(f.total), txid: f.numero })
    : "(chave Pix não cadastrada)";
  const modelo = config?.mensagem_cobranca || "Olá, {cliente}! Lembrete da fatura {fatura}, valor {valor}, vencimento {vencimento}{atraso}. Pix: {pix}";
  return modelo
    .replaceAll("{cliente}", cliente)
    .replaceAll("{fatura}", f.numero)
    .replaceAll("{valor}", brl(f.total))
    .replaceAll("{vencimento}", dataCurta(f.vencimento))
    .replaceAll("{atraso}", diasAtraso > 0 ? ` (vencida há ${diasAtraso} ${diasAtraso === 1 ? "dia" : "dias"})` : "")
    .replaceAll("{pix}", pix)
    .replaceAll("{link}", link);
}

export function linkWhats(telefone: string, texto: string) {
  return `https://wa.me/${telefone}?text=${encodeURIComponent(texto)}`;
}
