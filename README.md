# NextCam · Sistema de produção

Sistema web da NextCam Solutions em duas partes:

- **Parte da NextCam (admin)** — painel, solicitações do portal, ordens de serviço, clientes, tabelas de preço, usuários.
- **Parte do cliente (portal)** — cada clínica entra com o próprio login, envia casos com arquivos STL/PLY e acompanha o status.

## Tecnologia
- Next.js 15 (App Router) + Tailwind CSS
- Supabase (Postgres, autenticação, armazenamento de arquivos)
- Hospedagem: Vercel

## Variáveis de ambiente
Copie `.env.example` para `.env.local` e preencha com a URL e a chave pública do projeto Supabase.

## Banco de dados
As migrações ficam em `supabase/migrations`. A segurança é feita por RLS no Postgres:
o cliente só lê e grava os próprios dados; preços são calculados no servidor a partir da tabela do cliente.

## Primeiro acesso
Com o banco vazio, abra `/setup` para criar o administrador. Depois disso, a tela se desativa e os
demais usuários (equipe e clientes) são criados em **Usuários e acessos**, com senha provisória.

## Desenvolvimento
```bash
npm install
npm run dev
```
