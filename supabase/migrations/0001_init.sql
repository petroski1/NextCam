-- NextCam · esquema inicial
-- Duas partes: equipe NextCam (admin) e clientes (área restrita).

create extension if not exists pgcrypto with schema extensions;

-- ===================== Tabelas de preço e produtos =====================
create table public.tabelas_preco (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  created_at timestamptz not null default now()
);

create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  unidade text not null default 'Elemento',
  por_elemento boolean not null default true, -- false = cobra por item (ex.: guia)
  ordem int not null default 0,
  ativo boolean not null default true
);

create table public.precos (
  tabela_id uuid not null references public.tabelas_preco(id) on delete cascade,
  produto_id uuid not null references public.produtos(id) on delete cascade,
  valor numeric(10,2) not null default 0,
  primary key (tabela_id, produto_id)
);

create table public.entregas (
  codigo text primary key,
  nome text not null,
  descricao text,
  valor numeric(10,2) not null default 0,
  ordem int not null default 0
);

-- ===================== Clientes =====================
create sequence public.clientes_codigo_seq start 1;

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default ('CLI-' || lpad(nextval('public.clientes_codigo_seq')::text, 4, '0')),
  nome text not null,
  cnpj text, cpf text, email text, telefone text, celular text,
  cep text, rua text, numero text, complemento text, bairro text, cidade text, uf text,
  inicio_parceria date default current_date,
  ativo boolean not null default true,
  tabela_id uuid references public.tabelas_preco(id),
  regiao text, responsavel text,
  created_at timestamptz not null default now()
);

create table public.cliente_documentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  tipo text not null check (tipo in ('contrato_social','comprovante_endereco','rg','outro')),
  nome text not null,
  path text not null,
  created_at timestamptz not null default now()
);

-- ===================== Usuários (perfis) =====================
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  papel text not null check (papel in ('admin','atendimento','producao','financeiro','cliente')),
  cliente_id uuid references public.clientes(id) on delete cascade,
  ativo boolean not null default true,
  trocar_senha boolean not null default true,
  created_at timestamptz not null default now(),
  constraint cliente_tem_vinculo check ((papel = 'cliente') = (cliente_id is not null))
);

-- ===================== Ordens de serviço =====================
create sequence public.os_numero_seq start 1;

create table public.os (
  id uuid primary key default gen_random_uuid(),
  numero text unique, -- gerado quando a OS entra na produção (ou na criação pela equipe)
  cliente_id uuid not null references public.clientes(id),
  paciente text not null,
  cor text,
  entrega text references public.entregas(codigo),
  frete numeric(10,2) not null default 0,
  obs_externa text,
  status text not null default 'solicitada'
    check (status in ('solicitada','ajuste','recusada','recebida','producao','pronta','entregue','cancelada')),
  origem text not null default 'portal' check (origem in ('portal','equipe')),
  mensagem_cliente text, -- mensagem da equipe ao pedir ajuste/recusar
  subtotal numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  previsao date,
  criado_por uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index os_cliente_idx on public.os(cliente_id);
create index os_status_idx on public.os(status);

-- observações internas ficam em tabela separada: o cliente nunca lê
create table public.os_notas_internas (
  os_id uuid primary key references public.os(id) on delete cascade,
  texto text
);

create table public.os_itens (
  id uuid primary key default gen_random_uuid(),
  os_id uuid not null references public.os(id) on delete cascade,
  produto_id uuid not null references public.produtos(id),
  material text not null default '',
  elementos int[] not null default '{}',
  descricao text,
  qtd int not null default 1,
  valor_unit numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0
);

create table public.os_arquivos (
  id uuid primary key default gen_random_uuid(),
  os_id uuid not null references public.os(id) on delete cascade,
  nome text not null,
  path text not null,
  tamanho bigint,
  versao int not null default 1,
  enviado_por uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);

create table public.os_historico (
  id uuid primary key default gen_random_uuid(),
  os_id uuid not null references public.os(id) on delete cascade,
  usuario_id uuid,
  usuario_nome text,
  acao text not null,
  created_at timestamptz not null default now()
);

-- ===================== Funções auxiliares =====================
create or replace function public.meu_perfil() returns public.perfis
language sql stable security definer set search_path = public as $$
  select * from public.perfis where id = auth.uid() and ativo
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.perfis where id = auth.uid() and ativo and papel <> 'cliente')
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.perfis where id = auth.uid() and ativo and papel = 'admin')
$$;

create or replace function public.meu_cliente_id() returns uuid
language sql stable security definer set search_path = public as $$
  select cliente_id from public.perfis where id = auth.uid() and ativo and papel = 'cliente'
$$;

create or replace function public.nome_usuario() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select nome || case when papel = 'cliente' then '' else ' (equipe)' end
                   from public.perfis where id = auth.uid()), 'Sistema')
$$;

-- ===================== Preço calculado no servidor =====================
create or replace function public.os_itens_preco() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_tab uuid; v_prod public.produtos; v_valor numeric;
begin
  select c.tabela_id into v_tab from public.os o join public.clientes c on c.id = o.cliente_id where o.id = new.os_id;
  select * into v_prod from public.produtos where id = new.produto_id;
  select valor into v_valor from public.precos where tabela_id = v_tab and produto_id = new.produto_id;
  new.material := v_prod.nome;
  new.valor_unit := coalesce(v_valor, 0);
  if v_prod.por_elemento then
    new.elementos := (select coalesce(array_agg(distinct e order by e), '{}') from unnest(new.elementos) e);
    new.qtd := greatest(coalesce(array_length(new.elementos, 1), 0), 1);
  else
    new.qtd := greatest(coalesce(new.qtd, 1), 1);
  end if;
  new.total := new.qtd * new.valor_unit;
  return new;
end $$;
create trigger os_itens_preco before insert or update on public.os_itens
  for each row execute function public.os_itens_preco();

create or replace function public.os_recalcular(p_os uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_sub numeric;
begin
  select coalesce(sum(total), 0) into v_sub from public.os_itens where os_id = p_os;
  update public.os set subtotal = v_sub where id = p_os;
end $$;

create or replace function public.os_itens_total() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.os_recalcular(coalesce(new.os_id, old.os_id));
  return null;
end $$;
create trigger os_itens_total after insert or update or delete on public.os_itens
  for each row execute function public.os_itens_total();

-- frete vem da tabela de entregas; número da OS; updated_at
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
  new.updated_at := now();
  return new;
end $$;
create trigger os_antes before insert or update on public.os
  for each row execute function public.os_antes();

-- histórico automático
create or replace function public.os_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare quem text := public.nome_usuario();
  rotulo jsonb := '{"solicitada":"Solicitada","ajuste":"Ajuste pedido","recusada":"Recusada","recebida":"Recebida","producao":"Em produção","pronta":"Pronta","entregue":"Entregue","cancelada":"Cancelada"}';
begin
  if tg_op = 'INSERT' then
    insert into public.os_historico(os_id, usuario_id, usuario_nome, acao)
    values (new.id, auth.uid(), quem, case when new.origem = 'portal' then 'enviou a solicitação pelo portal' else 'abriu a OS' end);
  else
    if new.status is distinct from old.status then
      insert into public.os_historico(os_id, usuario_id, usuario_nome, acao)
      values (new.id, auth.uid(), quem, 'mudou o status de ' || (rotulo->>old.status) || ' para ' || (rotulo->>new.status));
    end if;
    if new.cor is distinct from old.cor then
      insert into public.os_historico(os_id, usuario_id, usuario_nome, acao)
      values (new.id, auth.uid(), quem, 'mudou a cor de ' || coalesce(old.cor,'—') || ' para ' || coalesce(new.cor,'—'));
    end if;
    if new.paciente is distinct from old.paciente then
      insert into public.os_historico(os_id, usuario_id, usuario_nome, acao)
      values (new.id, auth.uid(), quem, 'corrigiu o nome do paciente');
    end if;
    if new.entrega is distinct from old.entrega then
      insert into public.os_historico(os_id, usuario_id, usuario_nome, acao)
      values (new.id, auth.uid(), quem, 'mudou a entrega para ' || coalesce(new.entrega,'—'));
    end if;
    if new.obs_externa is distinct from old.obs_externa then
      insert into public.os_historico(os_id, usuario_id, usuario_nome, acao)
      values (new.id, auth.uid(), quem, 'alterou as observações');
    end if;
  end if;
  return null;
end $$;
create trigger os_log after insert or update on public.os
  for each row execute function public.os_log();

create or replace function public.os_itens_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  -- só registra mudanças depois que a OS já existe há alguns segundos (não polui a criação)
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  if exists(select 1 from public.os where id = r.os_id and created_at < now() - interval '10 seconds') then
    insert into public.os_historico(os_id, usuario_id, usuario_nome, acao)
    values (r.os_id, auth.uid(), public.nome_usuario(),
      case tg_op when 'INSERT' then 'adicionou ' || r.material || ' (' || r.qtd || ')'
                 when 'DELETE' then 'removeu ' || r.material
                 else 'alterou ' || r.material end);
  end if;
  return null;
end $$;
create trigger os_itens_log after insert or update or delete on public.os_itens
  for each row execute function public.os_itens_log();

create or replace function public.os_arquivos_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists(select 1 from public.os where id = new.os_id and created_at < now() - interval '10 seconds') then
    insert into public.os_historico(os_id, usuario_id, usuario_nome, acao)
    values (new.os_id, auth.uid(), public.nome_usuario(),
      case when new.versao > 1 then 'enviou nova versão de ' || new.nome || ' (v' || new.versao || ')' else 'enviou o arquivo ' || new.nome end);
  end if;
  return null;
end $$;
create trigger os_arquivos_log after insert on public.os_arquivos
  for each row execute function public.os_arquivos_log();

-- ===================== Ações da equipe sobre solicitações =====================
create or replace function public.responder_solicitacao(p_os uuid, p_acao text, p_mensagem text default null)
returns public.os language plpgsql security definer set search_path = public as $$
declare r public.os;
begin
  if not public.is_staff() then raise exception 'Sem permissão'; end if;
  if p_acao not in ('aceitar','ajuste','recusar') then raise exception 'Ação inválida'; end if;
  update public.os set
    status = case p_acao when 'aceitar' then 'producao' when 'ajuste' then 'ajuste' else 'recusada' end,
    mensagem_cliente = case when p_acao = 'aceitar' then null else p_mensagem end
  where id = p_os and status in ('solicitada','ajuste')
  returning * into r;
  if r.id is null then raise exception 'Solicitação não encontrada ou já respondida'; end if;
  return r;
end $$;

-- cliente reenviando depois de um pedido de ajuste
create or replace function public.reenviar_solicitacao(p_os uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.os set status = 'solicitada'
  where id = p_os and status = 'ajuste' and cliente_id = public.meu_cliente_id();
  if not found then raise exception 'Não foi possível reenviar'; end if;
end $$;

-- ===================== Criação de usuários (sem expor chaves secretas) =====================
create or replace function public._criar_auth_user(p_email text, p_senha text, p_nome text) returns uuid
language plpgsql security definer set search_path = public, extensions, auth as $$
declare uid uuid := gen_random_uuid();
begin
  if exists(select 1 from auth.users where lower(email) = lower(p_email)) then
    raise exception 'Já existe um usuário com este e-mail';
  end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', lower(p_email),
    extensions.crypt(p_senha, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('nome', p_nome), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
    jsonb_build_object('sub', uid::text, 'email', lower(p_email), 'email_verified', true), 'email', now(), now(), now());
  return uid;
end $$;
revoke all on function public._criar_auth_user(text, text, text) from public, anon, authenticated;

create or replace function public.precisa_primeiro_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select not exists(select 1 from public.perfis where papel = 'admin')
$$;

-- primeiro acesso: só funciona enquanto não existe nenhum administrador
create or replace function public.criar_primeiro_admin(p_email text, p_senha text, p_nome text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if exists(select 1 from public.perfis where papel = 'admin') then raise exception 'O administrador já foi criado'; end if;
  if length(coalesce(p_senha,'')) < 8 then raise exception 'A senha precisa de pelo menos 8 caracteres'; end if;
  uid := public._criar_auth_user(p_email, p_senha, p_nome);
  insert into public.perfis(id, nome, email, papel, trocar_senha) values (uid, p_nome, lower(p_email), 'admin', false);
end $$;

-- admin cria usuário da equipe ou de cliente; devolve a senha provisória (mostrada uma vez na tela)
create or replace function public.admin_criar_usuario(p_email text, p_nome text, p_papel text, p_cliente uuid default null)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid; senha text;
begin
  if not public.is_admin() then raise exception 'Só administradores criam usuários'; end if;
  if p_papel not in ('admin','atendimento','producao','financeiro','cliente') then raise exception 'Perfil inválido'; end if;
  if p_papel = 'cliente' and p_cliente is null then raise exception 'Escolha o cliente'; end if;
  senha := 'Nc-' || substr(translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/=', 'xyz'), 1, 10);
  uid := public._criar_auth_user(p_email, senha, p_nome);
  insert into public.perfis(id, nome, email, papel, cliente_id, trocar_senha)
  values (uid, p_nome, lower(p_email), p_papel, case when p_papel = 'cliente' then p_cliente end, true);
  return senha;
end $$;

create or replace function public.admin_redefinir_senha(p_usuario uuid) returns text
language plpgsql security definer set search_path = public, extensions, auth as $$
declare senha text;
begin
  if not public.is_admin() then raise exception 'Só administradores'; end if;
  senha := 'Nc-' || substr(translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/=', 'xyz'), 1, 10);
  update auth.users set encrypted_password = extensions.crypt(senha, extensions.gen_salt('bf')), updated_at = now() where id = p_usuario;
  update public.perfis set trocar_senha = true where id = p_usuario;
  return senha;
end $$;

create or replace function public.senha_trocada() returns void
language sql security definer set search_path = public as $$
  update public.perfis set trocar_senha = false where id = auth.uid()
$$;

-- ===================== Segurança por linha (RLS) =====================
alter table public.tabelas_preco enable row level security;
alter table public.produtos enable row level security;
alter table public.precos enable row level security;
alter table public.entregas enable row level security;
alter table public.clientes enable row level security;
alter table public.cliente_documentos enable row level security;
alter table public.perfis enable row level security;
alter table public.os enable row level security;
alter table public.os_notas_internas enable row level security;
alter table public.os_itens enable row level security;
alter table public.os_arquivos enable row level security;
alter table public.os_historico enable row level security;

-- catálogo
create policy "ler produtos" on public.produtos for select to authenticated using (true);
create policy "equipe edita produtos" on public.produtos for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "ler entregas" on public.entregas for select to authenticated using (true);
create policy "admin edita entregas" on public.entregas for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "equipe le tabelas" on public.tabelas_preco for select to authenticated
  using (public.is_staff() or id = (select tabela_id from public.clientes where id = public.meu_cliente_id()));
create policy "admin edita tabelas" on public.tabelas_preco for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "ler precos" on public.precos for select to authenticated
  using (public.is_staff() or tabela_id = (select tabela_id from public.clientes where id = public.meu_cliente_id()));
create policy "admin edita precos" on public.precos for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- clientes
create policy "equipe ve clientes" on public.clientes for select to authenticated using (public.is_staff() or id = public.meu_cliente_id());
create policy "equipe cria clientes" on public.clientes for insert to authenticated with check (public.is_staff());
create policy "equipe edita clientes" on public.clientes for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "equipe documentos" on public.cliente_documentos for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- perfis
create policy "ver o proprio perfil" on public.perfis for select to authenticated using (id = auth.uid() or public.is_staff());
create policy "admin edita perfis" on public.perfis for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- OS
create policy "ver OS" on public.os for select to authenticated using (public.is_staff() or cliente_id = public.meu_cliente_id());
create policy "equipe cria OS" on public.os for insert to authenticated with check (public.is_staff());
create policy "cliente solicita" on public.os for insert to authenticated
  with check (cliente_id = public.meu_cliente_id() and status = 'solicitada' and origem = 'portal' and numero is null);
create policy "equipe edita OS" on public.os for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "notas internas so equipe" on public.os_notas_internas for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "ver itens" on public.os_itens for select to authenticated
  using (exists(select 1 from public.os o where o.id = os_id and (public.is_staff() or o.cliente_id = public.meu_cliente_id())));
create policy "equipe edita itens" on public.os_itens for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "cliente adiciona itens" on public.os_itens for insert to authenticated
  with check (exists(select 1 from public.os o where o.id = os_id and o.cliente_id = public.meu_cliente_id() and o.status in ('solicitada','ajuste')));
create policy "cliente remove itens" on public.os_itens for delete to authenticated
  using (exists(select 1 from public.os o where o.id = os_id and o.cliente_id = public.meu_cliente_id() and o.status in ('solicitada','ajuste')));

create policy "ver arquivos" on public.os_arquivos for select to authenticated
  using (exists(select 1 from public.os o where o.id = os_id and (public.is_staff() or o.cliente_id = public.meu_cliente_id())));
create policy "enviar arquivos" on public.os_arquivos for insert to authenticated
  with check (public.is_staff() or exists(select 1 from public.os o where o.id = os_id and o.cliente_id = public.meu_cliente_id() and o.status in ('solicitada','ajuste')));

create policy "historico so equipe" on public.os_historico for select to authenticated using (public.is_staff());

-- ===================== Armazenamento dos arquivos =====================
insert into storage.buckets (id, name, public, file_size_limit)
values ('arquivos', 'arquivos', false, 52428800)
on conflict (id) do nothing;

-- caminho: <cliente_id>/<os_id>/<arquivo>  ou  clientes/<cliente_id>/<documento>
create policy "equipe le e grava arquivos" on storage.objects for all to authenticated
  using (bucket_id = 'arquivos' and public.is_staff()) with check (bucket_id = 'arquivos' and public.is_staff());
create policy "cliente le seus arquivos" on storage.objects for select to authenticated
  using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = public.meu_cliente_id()::text);
create policy "cliente envia seus arquivos" on storage.objects for insert to authenticated
  with check (bucket_id = 'arquivos' and (storage.foldername(name))[1] = public.meu_cliente_id()::text);

-- ===================== Dados iniciais =====================
insert into public.produtos (nome, unidade, por_elemento, ordem) values
  ('Dissilicato', 'Coroa / elemento', true, 1),
  ('Zircônia', 'Coroa / elemento', true, 2),
  ('PMMA', 'Provisório / elemento', true, 3),
  ('Cerômero', 'Elemento', true, 4),
  ('Outros', 'Guia, placa, modelo', false, 5);

insert into public.tabelas_preco (nome) values ('Padrão'), ('Parceiro'), ('Volume');

insert into public.precos (tabela_id, produto_id, valor)
select t.id, p.id, v.valor
from (values
  ('Padrão','Dissilicato',250),('Padrão','Zircônia',200),('Padrão','PMMA',110),('Padrão','Cerômero',140),('Padrão','Outros',170),
  ('Parceiro','Dissilicato',220),('Parceiro','Zircônia',180),('Parceiro','PMMA',90),('Parceiro','Cerômero',120),('Parceiro','Outros',150),
  ('Volume','Dissilicato',200),('Volume','Zircônia',160),('Volume','PMMA',80),('Volume','Cerômero',110),('Volume','Outros',140)
) as v(tabela, produto, valor)
join public.tabelas_preco t on t.nome = v.tabela
join public.produtos p on p.nome = v.produto;

insert into public.entregas (codigo, nome, descricao, valor, ordem) values
  ('motoboy', 'Motoboy', 'Região de Campinas', 25, 1),
  ('sedex', 'SEDEX', 'Outros estados · pago pelo cliente', 0, 2),
  ('outros', 'Outros', 'Retirada ou transportadora', 0, 3);
