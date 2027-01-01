import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";

export const revalidate = 300;

const MATERIAIS = [
  ["Dissilicato", "Coroas e facetas com alta estética para a região anterior."],
  ["Zircônia", "Coroas e pontes com resistência para a região posterior."],
  ["PMMA", "Provisórios fresados com ajuste preciso."],
  ["Cerômero", "Restaurações indiretas sob medida."],
  ["Outros", "Guias cirúrgicas, placas e modelos a partir do seu arquivo."],
];
const PASSOS = [
  ["Envie o caso", "No portal, marque os dentes, escolha o material e anexe os arquivos STL ou PLY. O valor aparece na hora, pela sua tabela."],
  ["A NextCam confere", "A equipe revisa os arquivos e aceita o caso ou pede um ajuste, tudo registrado."],
  ["Produção", "Você acompanha o status do pedido pelo portal: em produção, pronto e entregue."],
  ["Entrega e cobrança", "Entrega por motoboy ou SEDEX. No fim do período, um único extrato com QR Code Pix."],
];
const DIFERENCIAIS = [
  ["Portal do cliente", "Cada clínica tem o próprio acesso para enviar casos e consultar pedidos a qualquer hora."],
  ["Tudo rastreado", "Número de OS único, histórico de cada alteração e etiqueta com código de barras em cada pote."],
  ["Arquivos seguros", "Os arquivos ficam guardados com acesso restrito à sua clínica e à equipe NextCam."],
  ["Cobrança organizada", "Extrato por período com todos os casos e pagamento por Pix com o valor já preenchido."],
];

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("dados_publicos");
  const d = (Array.isArray(data) ? data[0] : data) as { empresa_nome?: string; telefone?: string; whatsapp?: string; email?: string; endereco?: string } | null;
  const wa = d?.whatsapp?.replace(/\D/g, "");
  const waLink = wa ? `https://wa.me/${wa.startsWith("55") ? wa : "55" + wa}?text=${encodeURIComponent("Olá! Quero saber mais sobre a fresagem da NextCam.")}` : null;

  return (
    <div className="bg-white text-ink">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-line">
        <div className="max-w-6xl mx-auto px-6 h-[72px] flex items-center gap-8">
          <Logo />
          <nav className="hidden md:flex gap-7 text-[15px] font-medium text-muted">
            <a href="#materiais" className="hover:text-ink">Materiais</a>
            <a href="#como-funciona" className="hover:text-ink">Como funciona</a>
            <a href="#contato" className="hover:text-ink">Contato</a>
          </nav>
          <Link href="/entrar" className="btn-primary ml-auto">Área do cliente</Link>
        </div>
      </header>

      <section className="bg-graphite text-white">
        <div className="max-w-6xl mx-auto px-6 py-20 lg:py-28 flex flex-col gap-7">
          <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#8FB6F2]">Dental Digital Manufacturing</p>
          <h1 className="font-display text-4xl md:text-6xl font-semibold leading-[1.05] max-w-3xl">Fresagem digital para clínicas e laboratórios.</h1>
          <p className="text-lg text-[#DDE2E7] max-w-2xl leading-relaxed">Envie seus arquivos STL ou PLY, acompanhe cada caso pelo portal e receba no prazo combinado.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/entrar" className="btn-primary h-12 px-6 text-base">Enviar um caso</Link>
            {waLink && <a href={waLink} target="_blank" rel="noopener" className="inline-flex items-center h-12 px-6 rounded-xl border border-[#4A5260] text-white font-semibold hover:bg-white/5">Falar no WhatsApp</a>}
          </div>
        </div>
      </section>

      <section id="materiais" className="max-w-6xl mx-auto px-6 py-20 flex flex-col gap-10">
        <div className="flex flex-col gap-3 max-w-2xl"><h2 className="font-display text-3xl md:text-4xl font-semibold">Materiais</h2><p className="text-muted text-lg">Trabalhamos a partir do seu escaneamento, com a cor e os elementos que você indicar.</p></div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          {MATERIAIS.map(([t, x]) => (
            <div key={t} className="card p-6 flex flex-col gap-2"><span className="w-9 h-1 rounded bg-brand" /><h3 className="text-lg font-semibold mt-2">{t}</h3><p className="text-[15px] text-muted leading-relaxed">{x}</p></div>
          ))}
        </div>
      </section>

      <section id="como-funciona" className="bg-soft">
        <div className="max-w-6xl mx-auto px-6 py-20 flex flex-col gap-10">
          <h2 className="font-display text-3xl md:text-4xl font-semibold">Como funciona</h2>
          <ol className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-5">
            {PASSOS.map(([t, x], k) => (
              <li key={t} className="card p-6 flex flex-col gap-3"><span className="w-10 h-10 rounded-full bg-brand text-white font-bold flex items-center justify-center">{k + 1}</span><h3 className="text-lg font-semibold">{t}</h3><p className="text-[15px] text-muted leading-relaxed">{x}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-20 flex flex-col gap-10">
        <h2 className="font-display text-3xl md:text-4xl font-semibold">Por que a NextCam</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-10 gap-y-8">
          {DIFERENCIAIS.map(([t, x]) => <div key={t} className="flex flex-col gap-2 border-t-2 border-ink pt-4"><h3 className="text-lg font-semibold">{t}</h3><p className="text-[15px] text-muted leading-relaxed">{x}</p></div>)}
        </div>
      </section>

      <section id="contato" className="bg-graphite text-white">
        <div className="max-w-6xl mx-auto px-6 py-16 flex flex-wrap gap-10 items-center justify-between">
          <div className="flex flex-col gap-3 max-w-lg">
            <h2 className="font-display text-3xl font-semibold">Vamos trabalhar juntos?</h2>
            <p className="text-[#C3C9D1] text-lg">Fale com a equipe para receber seu acesso ao portal e a tabela de preços.</p>
            <div className="flex flex-col gap-1 text-[15px] text-[#DDE2E7] mt-2">
              {d?.telefone && <span>Telefone: {d.telefone}</span>}
              {d?.email && <a href={`mailto:${d.email}`} className="hover:underline">E-mail: {d.email}</a>}
              {d?.endereco && <span>{d.endereco}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {waLink && <a href={waLink} target="_blank" rel="noopener" className="btn-primary h-12 px-6 text-base">Falar no WhatsApp</a>}
            <Link href="/entrar" className="inline-flex items-center h-12 px-6 rounded-xl border border-[#4A5260] font-semibold hover:bg-white/5">Área do cliente</Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
          <Logo />
          <span>© {new Date().getFullYear()} {d?.empresa_nome ?? "NextCam Solutions"}</span>
        </div>
      </footer>
    </div>
  );
}
