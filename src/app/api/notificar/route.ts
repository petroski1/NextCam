import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { brl } from "@/lib/format";
import { motivoErro } from "@/lib/avisos";

type Corpo = { evento: string; os_id?: string; fatura_id?: string };

function layout(titulo: string, linhas: string[], link: string, botao: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#15181D">
  <div style="background:#23282F;color:#fff;padding:18px 22px;border-radius:12px 12px 0 0;font-size:18px;letter-spacing:1px"><b>NEXTCAM</b> <span style="font-size:11px;color:#C3C9D1;letter-spacing:4px">SOLUTIONS</span></div>
  <div style="border:1px solid #D3D7DD;border-top:0;padding:22px;border-radius:0 0 12px 12px">
  <h2 style="margin:0 0 12px;font-size:20px">${titulo}</h2>
  ${linhas.map((l) => `<p style="margin:0 0 10px;font-size:15px;line-height:1.5">${l}</p>`).join("")}
  <p style="margin:18px 0 0"><a href="${link}" style="background:#2271E8;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">${botao}</a></p>
  </div></div>`;
}

const esc = (s: string | null | undefined) => (s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "não autenticado" }, { status: 401 });
  const body = (await req.json()) as Corpo;
  const base = req.nextUrl.origin;
  const { data: config } = await supabase.from("configuracoes").select("email_equipe, empresa_nome").eq("id", 1).maybeSingle();

  let para: string[] = [];
  let assunto = "";
  let html = "";

  async function emailsDoCliente(clienteId: string) {
    const [{ data: c }, { data: us }] = await Promise.all([
      supabase.from("clientes").select("email").eq("id", clienteId).maybeSingle(),
      supabase.from("perfis").select("email").eq("cliente_id", clienteId).eq("ativo", true),
    ]);
    return [...new Set([c?.email, ...(us ?? []).map((u) => u.email)].filter(Boolean) as string[])];
  }

  if (body.os_id) {
    const { data: os } = await supabase.from("os").select("id, numero, paciente, status, total, mensagem_cliente, cliente_id, clientes(nome)").eq("id", body.os_id).maybeSingle();
    if (!os) return NextResponse.json({ erro: "OS não encontrada" }, { status: 404 });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cliente = (os.clientes as any)?.nome ?? "";
    const ref = os.numero ? `OS ${os.numero}` : `o caso do paciente ${esc(os.paciente)}`;
    if (body.evento === "nova_solicitacao") {
      para = config?.email_equipe ? [config.email_equipe] : [];
      assunto = `Nova solicitação do portal · ${cliente}`;
      html = layout("Nova solicitação do portal", [`<b>${esc(cliente)}</b> enviou um caso para o paciente <b>${esc(os.paciente)}</b> (${brl(os.total)}).`, "Confira os arquivos e aceite ou peça ajuste."], `${base}/admin/os/${os.id}`, "Conferir solicitação");
    } else {
      para = await emailsDoCliente(os.cliente_id);
      const mapa: Record<string, [string, string[]]> = {
        ajuste: ["A NextCam pediu um ajuste no seu caso", [`Sobre ${ref}: “${esc(os.mensagem_cliente)}”`, "Envie o que foi pedido e clique em reenviar no portal."]],
        recusada: ["Seu caso não pôde ser aceito", [`Sobre ${ref}: ${esc(os.mensagem_cliente) || "entre em contato com a NextCam."}`]],
        aceita: ["Seu caso entrou em produção", [`${ref.charAt(0).toUpperCase() + ref.slice(1)} (paciente ${esc(os.paciente)}) foi conferido e já está em produção.`]],
        pronta: ["Seu trabalho está pronto", [`${ref} (paciente ${esc(os.paciente)}) está pronto e sai para entrega.`]],
        entregue: ["Seu trabalho foi entregue", [`${ref} (paciente ${esc(os.paciente)}) foi entregue.`]],
      };
      const m = mapa[body.evento];
      if (!m) return NextResponse.json({ erro: "evento inválido" }, { status: 400 });
      assunto = `${m[0]} · ${os.numero ? "OS " + os.numero : os.paciente}`;
      html = layout(m[0], [...m[1], `<span style="color:#5A6270;font-size:13px">Para abrir, entre no portal NextCam com o seu acesso.</span>`], `${base}/portal/pedido/${os.id}`, "Ver no portal");
    }
  } else if (body.fatura_id) {
    const { data: f } = await supabase.from("faturas").select("id, numero, total, vencimento, cliente_id, status").eq("id", body.fatura_id).maybeSingle();
    if (!f) return NextResponse.json({ erro: "fatura não encontrada" }, { status: 404 });
    para = await emailsDoCliente(f.cliente_id);
    const venc = f.vencimento.split("-").reverse().join("/");
    const lembrete = body.evento === "lembrete";
    assunto = `${lembrete ? "Lembrete: " : ""}Fatura ${f.numero} · ${brl(f.total)} · vence ${venc}`;
    html = layout(lembrete ? "Lembrete de pagamento" : "Sua fatura NextCam", [`Fatura <b>${f.numero}</b> no valor de <b>${brl(f.total)}</b>, com vencimento em <b>${venc}</b>.`, "Pague com o QR Code Pix na fatura.", `<span style="color:#5A6270;font-size:13px">Para abrir, entre no portal NextCam com o seu acesso.</span>`], `${base}/portal/faturas?f=${f.id}`, "Ver fatura e pagar");
  } else if (body.evento === "teste") {
    const { data: eu } = await supabase.from("perfis").select("papel").eq("id", user.id).maybeSingle();
    if (eu?.papel !== "admin") return NextResponse.json({ erro: "só administradores" }, { status: 403 });
    para = config?.email_equipe ? [config.email_equipe] : [];
    assunto = "Teste de e-mail do sistema NextCam";
    html = layout("Os avisos por e-mail estão funcionando", ["Este é um teste enviado pela tela de Configurações.", "A partir de agora a equipe e os clientes recebem os avisos do sistema."], `${base}/admin`, "Abrir o sistema");
  } else {
    return NextResponse.json({ erro: "faltam dados" }, { status: 400 });
  }

  const registro = { evento: body.evento, os_id: body.os_id ?? null, fatura_id: body.fatura_id ?? null, para: para.join(", ") || null, assunto };
  if (!para.length) {
    await supabase.from("notificacoes").insert({ ...registro, status: "sem_destinatario" });
    return NextResponse.json({ ok: false, motivo: body.evento === "nova_solicitacao" || body.evento === "teste" ? "o e-mail da equipe não está preenchido em Configurações." : "o cliente não tem e-mail cadastrado." });
  }
  const chave = process.env.RESEND_API_KEY;
  if (!chave) {
    await supabase.from("notificacoes").insert({ ...registro, status: "sem_provedor" });
    return NextResponse.json({ ok: false, motivo: "o envio de e-mail ainda não foi configurado (Resend)." });
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_REMETENTE || "NextCam <onboarding@resend.dev>", to: para, subject: assunto, html }),
  });
  if (!r.ok) {
    const erro = (await r.text()).slice(0, 300);
    await supabase.from("notificacoes").insert({ ...registro, status: "erro", erro });
    return NextResponse.json({ ok: false, para: para.join(", "), motivo: motivoErro(erro) });
  }
  await supabase.from("notificacoes").insert({ ...registro, status: "enviado" });
  return NextResponse.json({ ok: true, para: para.join(", ") });
}
