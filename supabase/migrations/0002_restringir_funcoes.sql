revoke execute on function public.admin_criar_usuario(text, text, text, uuid), public.admin_redefinir_senha(uuid),
  public.is_admin(), public.is_staff(), public.meu_cliente_id(), public.nome_usuario(),
  public.reenviar_solicitacao(uuid), public.responder_solicitacao(uuid, text, text), public.senha_trocada()
  from public, anon;
revoke execute on function public.os_antes(), public.os_arquivos_log(), public.os_itens_log(), public.os_itens_preco(),
  public.os_itens_total(), public.os_log(), public.os_recalcular(uuid)
  from public, anon, authenticated;
grant execute on function public.admin_criar_usuario(text, text, text, uuid), public.admin_redefinir_senha(uuid),
  public.is_admin(), public.is_staff(), public.meu_cliente_id(), public.nome_usuario(),
  public.reenviar_solicitacao(uuid), public.responder_solicitacao(uuid, text, text), public.senha_trocada()
  to authenticated;
grant execute on function public.precisa_primeiro_admin(), public.criar_primeiro_admin(text, text, text) to anon, authenticated;
