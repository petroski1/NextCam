import QRCode from "qrcode";
import type { SupabaseClient } from "@supabase/supabase-js";
import { pixCopiaECola } from "./pix";

export async function carregarFatura(supabase: SupabaseClient, id: string) {
  const { data: f } = await supabase.from("faturas").select("*, clientes(id, nome, codigo, cnpj, cpf, email, rua, numero, bairro, cidade, uf)").eq("id", id).maybeSingle();
  if (!f) return null;
  const [{ data: os }, { data: config }] = await Promise.all([
    supabase.from("os").select("id, numero, paciente, total, frete, finalizada_em, os_itens(material, elementos, qtd, total, descricao)").eq("fatura_id", id).order("finalizada_em"),
    supabase.from("configuracoes").select("*").maybeSingle(),
  ]);
  let pix: { codigo: string; svg: string } | null = null;
  if (config?.pix_chave && f.status !== "cancelada") {
    const codigo = pixCopiaECola({ chave: config.pix_chave, nome: config.pix_nome, cidade: config.pix_cidade, valor: Number(f.total), txid: f.numero });
    const svg = await QRCode.toString(codigo, { type: "svg", margin: 1, width: 180, errorCorrectionLevel: "M" });
    pix = { codigo, svg };
  }
  return { f, os: os ?? [], config, pix };
}
