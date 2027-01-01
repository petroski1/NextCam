-- Teste de ponta a ponta: simula cada perfil e desfaz tudo no fim (raise exception = rollback).
do $$
declare
  r text := '';
  adm uuid := (select id from public.perfis where papel = 'admin' order by created_at limit 1);
  u_at uuid; u_pr uuid; u_fi uuid; u_ca uuid; u_cb uuid;
  tab uuid; zir uuid; outros uuid;
  ca uuid; cb uuid; os1 uuid; os2 uuid; os3 uuid; osb uuid; est uuid;
  f public.faturas; o public.os;
  n int; v numeric; t text; q0 numeric; q1 numeric;
begin
  select id into tab from public.tabelas_preco where nome = 'Padrão';
  select id into zir from public.produtos where nome = 'Zircônia';
  select id into outros from public.produtos where nome = 'Outros';

  ---------------------------------------------------------------- ADMIN
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.clientes(nome, tabela_id, celular, email) values ('TESTE Clínica A', tab, '(21) 98156-6811', 'a@teste.local') returning id into ca;
  insert into public.clientes(nome, tabela_id) values ('TESTE Clínica B', tab) returning id into cb;
  r := r || E'\n' || case when (select codigo from public.clientes where id = ca) ~ '^CLI-\d{4}$' then 'OK    ' else 'FALHOU' end || ' código do cliente gerado (CLI-NNNN)';
  perform public.admin_criar_usuario('at@teste.local', 'TESTE Atendimento', 'atendimento', null);
  perform public.admin_criar_usuario('pr@teste.local', 'TESTE Produção', 'producao', null);
  perform public.admin_criar_usuario('fi@teste.local', 'TESTE Financeiro', 'financeiro', null);
  perform public.admin_criar_usuario('ca@teste.local', 'TESTE Cliente A', 'cliente', ca);
  perform public.admin_criar_usuario('cb@teste.local', 'TESTE Cliente B', 'cliente', cb);
  select id into u_at from public.perfis where email = 'at@teste.local';
  select id into u_pr from public.perfis where email = 'pr@teste.local';
  select id into u_fi from public.perfis where email = 'fi@teste.local';
  select id into u_ca from public.perfis where email = 'ca@teste.local';
  select id into u_cb from public.perfis where email = 'cb@teste.local';
  r := r || E'\n' || case when u_at is not null and u_ca is not null then 'OK    ' else 'FALHOU' end || ' admin cria usuários (equipe e cliente)';
  insert into public.estoque_itens(nome, produto_id, quantidade, minimo, consumo_por_elemento) values ('TESTE Disco zircônia', zir, 10, 2, 0.5) returning id into est;
  reset role;

  ---------------------------------------------------------------- CLIENTE A envia caso pelo portal
  perform set_config('request.jwt.claims', json_build_object('sub', u_ca, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.clientes;
  r := r || E'\n' || case when n = 1 then 'OK    ' else 'FALHOU' end || ' cliente A enxerga só o próprio cadastro (' || n || ')';
  insert into public.os(cliente_id, paciente, cor, entrega, status, origem) values (ca, 'TESTE Paciente 1', 'A2', 'motoboy', 'solicitada', 'portal') returning id into os1;
  insert into public.os_itens(os_id, produto_id, elementos, qtd, valor_unit) values (os1, zir, array[11,12,13], 3, 1);
  select total into v from public.os where id = os1;
  r := r || E'\n' || case when v = 625 then 'OK    ' else 'FALHOU' end || ' preço calculado no servidor, ignora valor enviado: 3 × 200 + motoboy 25 = ' || v;
  select numero into t from public.os where id = os1;
  r := r || E'\n' || case when t is null then 'OK    ' else 'FALHOU' end || ' solicitação ainda sem número de OS';
  begin
    insert into public.os(cliente_id, paciente, status, origem) values (cb, 'invasão', 'solicitada', 'portal');
    r := r || E'\nFALHOU cliente A conseguiu criar pedido em nome do cliente B';
  exception when others then r := r || E'\nOK     cliente A não cria pedido em nome de outro cliente';
  end;
  begin
    update public.os set status = 'producao' where id = os1;
    get diagnostics n = row_count;
    r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' cliente não muda o status sozinho';
  exception when others then r := r || E'\nOK     cliente não muda o status sozinho';
  end;
  begin
    perform public.responder_solicitacao(os1, 'aceitar', null);
    r := r || E'\nFALHOU cliente conseguiu aceitar a própria solicitação';
  exception when others then r := r || E'\nOK     cliente não aceita a própria solicitação';
  end;
  select count(*) into n from public.os_historico;
  r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' cliente não vê o histórico interno';
  select count(*) into n from public.configuracoes;
  r := r || E'\n' || 'INFO   cliente lê configurações: ' || n || ' linha(s)';
  begin
    insert into public.notificacoes(evento, para, assunto, status) values ('teste', 'x@x', 'x', 'sem_provedor');
    r := r || E'\nOK     cliente consegue registrar aviso (rota de e-mail)';
  exception when others then r := r || E'\nFALHOU cliente não consegue registrar aviso: ' || sqlerrm;
  end;
  begin
    insert into storage.objects(bucket_id, name, owner) values ('arquivos', ca || '/' || os1 || '/t.stl', u_ca);
    insert into public.os_arquivos(os_id, nome, path, tamanho) values (os1, 't.stl', ca || '/' || os1 || '/t.stl', 10);
    r := r || E'\nOK     cliente envia arquivo na pasta dele';
  exception when others then r := r || E'\nFALHOU cliente não envia arquivo: ' || sqlerrm;
  end;
  begin
    insert into storage.objects(bucket_id, name, owner) values ('arquivos', cb || '/x/t.stl', u_ca);
    r := r || E'\nFALHOU cliente A gravou arquivo na pasta do cliente B';
  exception when others then r := r || E'\nOK     cliente A não grava na pasta do cliente B';
  end;
  reset role;

  ---------------------------------------------------------------- CLIENTE B não vê nada de A
  perform set_config('request.jwt.claims', json_build_object('sub', u_cb, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.os where id = os1;
  r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' cliente B não vê pedido do cliente A';
  select count(*) into n from storage.objects where bucket_id = 'arquivos' and name like ca || '/%';
  r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' cliente B não vê arquivos do cliente A';
  reset role;

  ---------------------------------------------------------------- PRODUÇÃO não responde solicitação
  perform set_config('request.jwt.claims', json_build_object('sub', u_pr, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    perform public.responder_solicitacao(os1, 'aceitar', null);
    r := r || E'\nFALHOU produção aceitou solicitação';
  exception when others then r := r || E'\nOK     produção não responde solicitações';
  end;
  begin
    insert into public.clientes(nome) values ('TESTE invasão');
    r := r || E'\nFALHOU produção cadastrou cliente';
  exception when others then r := r || E'\nOK     produção não cadastra clientes';
  end;
  reset role;

  ---------------------------------------------------------------- ATENDIMENTO: ajuste → reenvio → aceite
  perform set_config('request.jwt.claims', json_build_object('sub', u_at, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.responder_solicitacao(os1, 'ajuste', 'Arquivo do 13 incompleto');
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', u_ca, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select mensagem_cliente into t from public.os where id = os1;
  r := r || E'\n' || case when t = 'Arquivo do 13 incompleto' then 'OK    ' else 'FALHOU' end || ' cliente vê o pedido de ajuste';
  perform public.reenviar_solicitacao(os1);
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', u_at, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select quantidade into q0 from public.estoque_itens where id = est;
  o := public.responder_solicitacao(os1, 'aceitar', null);
  r := r || E'\n' || case when o.status = 'producao' and o.numero ~ '^\d{4}-\d{5}$' then 'OK    ' else 'FALHOU' end || ' aceite gera número da OS: ' || coalesce(o.numero, 'nenhum');
  select quantidade into q1 from public.estoque_itens where id = est;
  r := r || E'\n' || case when q0 - q1 = 1.5 then 'OK    ' else 'FALHOU' end || ' baixa automática no estoque: ' || q0 || ' → ' || q1 || ' (3 dentes × 0,5)';
  begin
    f := public.gerar_fatura(ca, current_date, current_date, current_date + 10);
    r := r || E'\nFALHOU atendimento gerou fatura';
  exception when others then r := r || E'\nOK     atendimento não gera faturas';
  end;
  -- OS feita pela equipe, já em produção, com item "Outros"
  insert into public.os(cliente_id, paciente, entrega, status, origem) values (ca, 'TESTE Paciente 2', 'sedex', 'producao', 'equipe') returning id into os2;
  insert into public.os_itens(os_id, produto_id, elementos, qtd, descricao) values (os2, outros, '{}'::int[], 1, 'Guia cirúrgica'), (os2, zir, array[21,22], 2, null);
  select total into v from public.os where id = os2;
  r := r || E'\n' || case when v = 570 then 'OK    ' else 'FALHOU' end || ' OS da equipe: Outros 170 + 2 × 200 + SEDEX 0 = ' || v;
  select quantidade into q0 from public.estoque_itens where id = est;
  r := r || E'\n' || case when q1 - q0 = 1 then 'OK    ' else 'FALHOU' end || ' baixa ao lançar itens em OS já em produção: ' || q1 || ' → ' || q0;
  update public.os set status = 'cancelada' where id = os2;
  select quantidade into q1 from public.estoque_itens where id = est;
  r := r || E'\n' || case when q1 - q0 = 1 then 'OK    ' else 'FALHOU' end || ' cancelar a OS devolve o material: ' || q0 || ' → ' || q1;
  -- recusa
  insert into public.os(cliente_id, paciente, status, origem) values (ca, 'TESTE Paciente 3', 'solicitada', 'portal') returning id into os3;
  o := public.responder_solicitacao(os3, 'recusar', 'Fora do escopo');
  r := r || E'\n' || case when o.status = 'recusada' and o.numero is null then 'OK    ' else 'FALHOU' end || ' recusa não gera número de OS';
  reset role;

  ---------------------------------------------------------------- PRODUÇÃO finaliza
  perform set_config('request.jwt.claims', json_build_object('sub', u_pr, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.os set status = 'pronta' where id = os1;
  select finalizada_em into o.finalizada_em from public.os where id = os1;
  r := r || E'\n' || case when o.finalizada_em is not null then 'OK    ' else 'FALHOU' end || ' produção marca como pronta (data de finalização gravada)';
  select count(*) into n from public.faturas;
  r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' produção não vê faturas';
  select count(*) into n from public.os_historico where os_id = os1;
  r := r || E'\n' || case when n >= 4 then 'OK    ' else 'FALHOU' end || ' histórico registrado (' || n || ' eventos)';
  reset role;

  ---------------------------------------------------------------- FINANCEIRO
  perform set_config('request.jwt.claims', json_build_object('sub', u_fi, 'role', 'authenticated')::text, true);
  set local role authenticated;
  f := public.gerar_fatura(ca, current_date - 30, current_date, current_date + 10);
  r := r || E'\n' || case when f.total = 625 and f.numero ~ '^FAT-\d{4}-\d{4}$' then 'OK    ' else 'FALHOU' end || ' fatura gerada: ' || f.numero || ' = ' || f.total || ' (só OS finalizadas)';
  select count(*) into n from public.os where fatura_id = f.id;
  r := r || E'\n' || case when n = 1 then 'OK    ' else 'FALHOU' end || ' OS ligada à fatura';
  begin
    f := public.gerar_fatura(ca, current_date - 30, current_date, current_date + 10);
    r := r || E'\nFALHOU faturou a mesma OS duas vezes';
  exception when others then r := r || E'\nOK     não fatura a mesma OS duas vezes';
  end;
  select * into f from public.faturas where cliente_id = ca;
  perform public.registrar_pagamento(f.id, current_date, 'pix');
  r := r || E'\n' || case when (select status from public.faturas where id = f.id) = 'paga' then 'OK    ' else 'FALHOU' end || ' pagamento registrado';
  perform public.reabrir_fatura(f.id);
  r := r || E'\n' || case when (select status from public.faturas where id = f.id) = 'aberta' then 'OK    ' else 'FALHOU' end || ' fatura reaberta';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', u_ca, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.faturas;
  r := r || E'\n' || case when n = 1 then 'OK    ' else 'FALHOU' end || ' cliente A vê a própria fatura no portal';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', u_cb, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.faturas;
  r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' cliente B não vê fatura do cliente A';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', u_fi, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.cancelar_fatura(f.id);
  select count(*) into n from public.os where fatura_id = f.id;
  r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' cancelar fatura libera a OS para faturar de novo';
  reset role;

  ---------------------------------------------------------------- VISITANTE (sem login)
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  select count(*) into n from public.clientes;
  r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' visitante não vê clientes';
  select count(*) into n from public.os;
  r := r || E'\n' || case when n = 0 then 'OK    ' else 'FALHOU' end || ' visitante não vê OS';
  select count(*) into n from public.dados_publicos();
  r := r || E'\n' || case when n = 1 then 'OK    ' else 'FALHOU' end || ' landing page lê os dados públicos';
  begin
    perform public.criar_primeiro_admin('x@x.local', 'Senha123!', 'Invasor');
    r := r || E'\nFALHOU visitante criou um segundo admin';
  exception when others then r := r || E'\nOK     tela /setup bloqueada (já existe admin)';
  end;
  reset role;

  raise exception 'RESULTADO%', r;
end $$;
