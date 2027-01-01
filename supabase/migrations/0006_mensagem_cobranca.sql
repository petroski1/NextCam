alter table public.configuracoes add column mensagem_cobranca text not null default
'Olá, {cliente}! Tudo bem? Aqui é da NextCam.

Passando para lembrar da fatura {fatura}, no valor de {valor}, com vencimento em {vencimento}{atraso}.

Para pagar, use o Pix copia e cola abaixo (o valor já vem preenchido):

{pix}

A fatura completa está no portal: {link}

Qualquer dúvida, estou à disposição!';
