import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClienteOpt, Entrega, Inicial, Preco, Produto } from "@/components/OSForm";

export async function carregarCatalogo(supabase: SupabaseClient) {
  const [produtos, precos, entregas] = await Promise.all([
    supabase.from("produtos").select("id, nome, unidade, por_elemento").eq("ativo", true).order("ordem"),
    supabase.from("precos").select("tabela_id, produto_id, valor"),
    supabase.from("entregas").select("codigo, nome, descricao, valor").order("ordem"),
  ]);
  return {
    produtos: (produtos.data ?? []) as Produto[],
    precos: (precos.data ?? []) as Preco[],
    entregas: (entregas.data ?? []) as Entrega[],
  };
}

export async function carregarClientes(supabase: SupabaseClient, apenasId?: string) {
  let q = supabase.from("clientes").select("id, nome, codigo, tabela_id, tabelas_preco(nome)").eq("ativo", true).order("nome");
  if (apenasId) q = q.eq("id", apenasId);
  const { data } = await q;
  return (data ?? []).map((c) => ({
    id: c.id,
    nome: c.nome,
    codigo: c.codigo,
    tabela_id: c.tabela_id,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tabela_nome: (c.tabelas_preco as any)?.nome ?? null,
  })) as ClienteOpt[];
}

export async function carregarDuplicar(supabase: SupabaseClient, id?: string): Promise<Inicial | undefined> {
  if (!id) return undefined;
  const { data: os } = await supabase.from("os").select("cliente_id, paciente, cor, entrega, obs_externa").eq("id", id).maybeSingle();
  if (!os) return undefined;
  const { data: itens } = await supabase.from("os_itens").select("produto_id, elementos, qtd, descricao").eq("os_id", id);
  return {
    cliente_id: os.cliente_id,
    paciente: "",
    cor: os.cor ?? "A2",
    entrega: os.entrega ?? undefined,
    obs_externa: os.obs_externa ?? "",
    itens: (itens ?? []).map((i) => ({ produto_id: i.produto_id, elementos: i.elementos ?? [], qtd: i.qtd, descricao: i.descricao ?? "" })),
  };
}
