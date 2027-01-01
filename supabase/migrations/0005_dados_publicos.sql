-- Dados de contato exibidos na página de vendas (sem expor o resto das configurações)
create or replace function public.dados_publicos()
returns table(empresa_nome text, telefone text, whatsapp text, email text, endereco text)
language sql stable security definer set search_path = public as $$
  select empresa_nome, telefone, whatsapp, email_equipe, endereco from public.configuracoes where id = 1
$$;
grant execute on function public.dados_publicos() to anon, authenticated;
