-- Fase 2: permissões por perfil, configurações, faturas, estoque e registro de e-mails

create or replace function public.tem_papel(variadic p text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.perfis where id = auth.uid() and ativo and papel = any(p))
$$;
revoke execute on function public.tem_papel(text[]) from public, anon;
grant execute on function public.tem_papel(text[]) to authenticated;

-- ===================== Configurações da empresa =====================
create table public.configuracoes (
  id int primary key default 1 check (id = 1),
  empresa_nome text not null default 'NextCam Solutions',
  cnpj text,
  endereco text,
  telefone text,
  whatsapp text,
  email_equipe text,
  pix_chave text,
  pix_nome text not null default 'NEXTCAM SOLUTIONS',
  pix_cidade text not null default 'CAMPINAS',
  vencimento_dias int not null default 10
);
insert into public.configuracoes default values;
alter table public.configuracoes enable row level security;
create policy "ler configuracoes" on public.configuracoes for select to authenticated using (true);
create policy "admin edita configuracoes" on public.configuracoes for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ===================== OS: data de finalização =====================
alter table public.os add column finalizada_em timestamptz;

create or replace function public.os_antes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.entrega is not null and (tg_op = 'INSERT' or new.entrega is distinct from old.entrega) then
    select valor into new.frete from public.entregas where codigo = new.entrega;
    new.frete := coalesce(new.frete, 0);
  end if;
  new.total := new.subtotal + new.frete;
  if new.numero is null and new.status in ('recebida','producao','pronta','entregue') then
    new.numero := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY') || '-' || lpad(nextval('public.os_numero_seq')::text, 5, '0');
  end if;
  if new.status in ('pronta','entregue') and new.finalizada_em is null then
    new.finalizada_em := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

-- ===================== Faturas =====================
create sequence public.faturas_seq start 1;
create table public.faturas (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('FAT-' || to_char(now() at time zone 'America/Sao_Paulo', 'YYYY') || '-' || lpad(nextval('public.faturas_seq')::text, 4, '0')),
  cliente_id uuid not null references public.clientes(id),
  periodo_inicio date not null,
  periodo_fim date not null,
  vencimento date not null,
  total numeric(10,2) not null default 0,
  status text not null default 'aberta' check (status in ('aberta','paga','cancelada')),
  pago_em date,
  forma_pagamento text,
  observacao text,
  boleto_id text,
  boleto_linha text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index faturas_cliente_idx on public.faturas(cliente_id);
alter table public.os add column fatura_id uuid references public.faturas(id) on delete set null;
alter table public.faturas enable row level security;
create policy "ver faturas" on public.faturas for select to authenticated
  using (public.tem_papel('admin','financeiro','atendimento') or cliente_id = public.meu_cliente_id());

create or replace function public.gerar_fatura(p_cliente uuid, p_inicio date, p_fim date, p_vencimento date)
returns public.faturas language plpgsql security definer set search_path = public as $$
declare f public.faturas; v_total numeric; v_qtd int;
begin
  if not public.tem_papel('admin','financeiro') then raise exception 'Só administração ou financeiro geram faturas'; end if;
  select coalesce(sum(total), 0), count(*) into v_total, v_qtd from public.os
  where cliente_id = p_cliente and status in ('pronta','entregue') and fatura_id is null
    and (finalizada_em at time zone 'America/Sao_Paulo')::date between p_inicio and p_fim;
  if v_qtd = 0 then raise exception 'Nenhuma OS finalizada sem fatura neste período'; end if;
  insert into public.faturas(cliente_id, periodo_inicio, periodo_fim, vencimento, total)
  values (p_cliente, p_inicio, p_fim, p_vencimento, v_total) returning * into f;
  update public.os set fatura_id = f.id
  where cliente_id = p_cliente and status in ('pronta','entregue') and fatura_id is null
    and (finalizada_em at time zone 'America/Sao_Paulo')::date between p_inicio and p_fim;
  return f;
end $$;

create or replace function public.registrar_pagamento(p_fatura uuid, p_data date, p_forma text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel('admin','financeiro') then raise exception 'Sem permissão'; end if;
  update public.faturas set status = 'paga', pago_em = coalesce(p_data, current_date), forma_pagamento = p_forma
  where id = p_fatura and status = 'aberta';
  if not found then raise exception 'Fatura não encontrada ou já paga/cancelada'; end if;
end $$;

create or replace function public.reabrir_fatura(p_fatura uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel('admin','financeiro') then raise exception 'Sem permissão'; end if;
  update public.faturas set status = 'aberta', pago_em = null, forma_pagamento = null where id = p_fatura and status = 'paga';
end $$;

create or replace function public.cancelar_fatura(p_fatura uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel('admin','financeiro') then raise exception 'Sem permissão'; end if;
  update public.faturas set status = 'cancelada' where id = p_fatura and status = 'aberta';
  if not found then raise exception 'Só faturas em aberto podem ser canceladas'; end if;
  update public.os set fatura_id = null where fatura_id = p_fatura;
end $$;

revoke execute on function public.gerar_fatura(uuid, date, date, date), public.registrar_pagamento(uuid, date, text),
  public.reabrir_fatura(uuid), public.cancelar_fatura(uuid) from public, anon;
grant execute on function public.gerar_fatura(uuid, date, date, date), public.registrar_pagamento(uuid, date, text),
  public.reabrir_fatura(uuid), public.cancelar_fatura(uuid) to authenticated;

-- ===================== Estoque =====================
create table public.estoque_itens (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  produto_id uuid references public.produtos(id),
  cor text,
  unidade text not null default 'un.',
  quantidade numeric(12,3) not null default 0,
  minimo numeric(12,3) not null default 0,
  consumo_por_elemento numeric(12,4) not null default 1,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.estoque_movimentos (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.estoque_itens(id) on delete cascade,
  tipo text not null check (tipo in ('entrada','baixa','ajuste','estorno')),
  quantidade numeric(12,3) not null,
  os_id uuid references public.os(id) on delete set null,
  motivo text,
  usuario_nome text,
  created_at timestamptz not null default now()
);
create index estoque_mov_item_idx on public.estoque_movimentos(item_id);

create or replace function public.estoque_mov_aplicar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.usuario_nome is null then new.usuario_nome := public.nome_usuario(); end if;
  update public.estoque_itens set quantidade = quantidade + new.quantidade where id = new.item_id;
  return new;
end $$;
create trigger estoque_mov_aplicar before insert on public.estoque_movimentos
  for each row execute function public.estoque_mov_aplicar();

-- baixa (sinal -1) ou estorno (sinal +1) de um item da OS
create or replace function public.estoque_mover_item(p_item public.os_itens, p_sinal int) returns void
language plpgsql security definer set search_path = public as $$
declare v_cor text; v_est public.estoque_itens;
begin
  select cor into v_cor from public.os where id = p_item.os_id;
  select * into v_est from public.estoque_itens
  where ativo and produto_id = p_item.produto_id and (coalesce(cor, '') = '' or cor = v_cor)
  order by (cor = v_cor) desc nulls last limit 1;
  if v_est.id is null then return; end if;
  insert into public.estoque_movimentos(item_id, tipo, quantidade, os_id, motivo)
  values (v_est.id, case when p_sinal < 0 then 'baixa' else 'estorno' end,
    p_sinal * p_item.qtd * v_est.consumo_por_elemento, p_item.os_id,
    case when p_sinal < 0 then 'Baixa automática' else 'Estorno automático' end);
end $$;

create or replace function public.estoque_os_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare it public.os_itens;
  ativos text[] := array['producao','pronta','entregue'];
begin
  if new.status = any(ativos) and not (old.status = any(ativos)) then
    for it in select * from public.os_itens where os_id = new.id loop perform public.estoque_mover_item(it, -1); end loop;
  elsif new.status = 'cancelada' and old.status = any(ativos) then
    for it in select * from public.os_itens where os_id = new.id loop perform public.estoque_mover_item(it, 1); end loop;
  end if;
  return null;
end $$;
create trigger estoque_os_status after update of status on public.os
  for each row execute function public.estoque_os_status();

create or replace function public.estoque_os_itens() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if exists(select 1 from public.os where id = new.os_id and status in ('producao','pronta','entregue')) then
      perform public.estoque_mover_item(new, -1);
    end if;
  elsif tg_op = 'DELETE' then
    if exists(select 1 from public.os where id = old.os_id and status in ('producao','pronta','entregue')) then
      perform public.estoque_mover_item(old, 1);
    end if;
  end if;
  return null;
end $$;
create trigger estoque_os_itens after insert or delete on public.os_itens
  for each row execute function public.estoque_os_itens();

revoke execute on function public.estoque_mov_aplicar(), public.estoque_mover_item(public.os_itens, int),
  public.estoque_os_status(), public.estoque_os_itens() from public, anon, authenticated;

alter table public.estoque_itens enable row level security;
alter table public.estoque_movimentos enable row level security;
create policy "equipe ve estoque" on public.estoque_itens for select to authenticated using (public.is_staff());
create policy "estoque edita itens" on public.estoque_itens for all to authenticated
  using (public.tem_papel('admin','producao')) with check (public.tem_papel('admin','producao'));
create policy "equipe ve movimentos" on public.estoque_movimentos for select to authenticated using (public.is_staff());
create policy "estoque lanca movimentos" on public.estoque_movimentos for insert to authenticated
  with check (public.tem_papel('admin','producao') and tipo in ('entrada','ajuste'));

-- ===================== Registro de e-mails =====================
create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  evento text not null,
  os_id uuid references public.os(id) on delete set null,
  fatura_id uuid references public.faturas(id) on delete set null,
  para text,
  assunto text,
  status text not null check (status in ('enviado','sem_provedor','sem_destinatario','erro')),
  erro text,
  created_at timestamptz not null default now()
);
alter table public.notificacoes enable row level security;
create policy "equipe ve avisos" on public.notificacoes for select to authenticated using (public.is_staff());
create policy "registrar aviso" on public.notificacoes for insert to authenticated with check (auth.uid() is not null);

-- ===================== Permissões por perfil =====================
-- Admin: tudo. Atendimento: solicitações, OS, clientes. Produção: andamento das OS e estoque.
-- Financeiro: clientes, faturas e devedores.
drop policy "equipe cria clientes" on public.clientes;
drop policy "equipe edita clientes" on public.clientes;
create policy "cria clientes" on public.clientes for insert to authenticated with check (public.tem_papel('admin','atendimento','financeiro'));
create policy "edita clientes" on public.clientes for update to authenticated
  using (public.tem_papel('admin','atendimento','financeiro')) with check (public.tem_papel('admin','atendimento','financeiro'));

drop policy "equipe documentos" on public.cliente_documentos;
create policy "ver documentos" on public.cliente_documentos for select to authenticated using (public.is_staff());
create policy "grava documentos" on public.cliente_documentos for insert to authenticated with check (public.tem_papel('admin','atendimento','financeiro'));

drop policy "equipe cria OS" on public.os;
drop policy "equipe edita OS" on public.os;
create policy "equipe cria OS" on public.os for insert to authenticated with check (public.tem_papel('admin','atendimento'));
create policy "equipe edita OS" on public.os for update to authenticated
  using (public.tem_papel('admin','atendimento','producao')) with check (public.tem_papel('admin','atendimento','producao'));

drop policy "equipe edita itens" on public.os_itens;
create policy "equipe edita itens" on public.os_itens for all to authenticated
  using (public.tem_papel('admin','atendimento')) with check (public.tem_papel('admin','atendimento'));

create or replace function public.responder_solicitacao(p_os uuid, p_acao text, p_mensagem text default null)
returns public.os language plpgsql security definer set search_path = public as $$
declare r public.os;
begin
  if not public.tem_papel('admin','atendimento') then raise exception 'Só administração ou atendimento respondem solicitações'; end if;
  if p_acao not in ('aceitar','ajuste','recusar') then raise exception 'Ação inválida'; end if;
  update public.os set
    status = case p_acao when 'aceitar' then 'producao' when 'ajuste' then 'ajuste' else 'recusada' end,
    mensagem_cliente = case when p_acao = 'aceitar' then null else p_mensagem end
  where id = p_os and status in ('solicitada','ajuste')
  returning * into r;
  if r.id is null then raise exception 'Solicitação não encontrada ou já respondida'; end if;
  return r;
end $$;
