import { brl, dataBR, dataCurta, FATURA, situacaoFatura } from "@/lib/format";
import { Copiar } from "./Copiar";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function FaturaCorpo({ dados }: { dados: { f: any; os: any[]; pix: { codigo: string; svg: string } | null; config: any } }) {
  const { f, os, pix, config } = dados;
  const s = situacaoFatura(f);
  return (
    <div className="flex flex-wrap gap-6 items-start">
      <section className="card flex-[2_1_560px] min-w-0 overflow-hidden">
        <div className="flex flex-wrap justify-between items-center gap-3 px-5 py-4">
          <h2 className="text-[17px] font-semibold">OS desta fatura</h2>
          <span className="text-sm text-muted">Período {dataCurta(f.periodo_inicio)} a {dataCurta(f.periodo_fim)}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[600px]">
            <thead><tr><th>Finalizada</th><th>Nº OS</th><th>Paciente</th><th>Itens</th><th className="text-right">Valor</th></tr></thead>
            <tbody>
              {os.map((o) => (
                <tr key={o.id}>
                  <td className="whitespace-nowrap">{dataBR(o.finalizada_em)}</td>
                  <td className="whitespace-nowrap font-semibold">{o.numero}</td>
                  <td>{o.paciente}</td>
                  <td className="text-[13.5px]">{o.os_itens.map((i: any) => `${i.material} ${i.elementos?.length ? i.elementos.join(", ") : `(${i.qtd})`}`).join(" + ")}{Number(o.frete) > 0 ? " + frete" : ""}</td>
                  <td className="text-right whitespace-nowrap">{brl(o.total)}</td>
                </tr>
              ))}
              <tr><td className="font-bold">Total</td><td /><td /><td /><td className="text-right font-bold whitespace-nowrap">{brl(f.total)}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <aside className="card flex-[1_1_320px] min-w-0 p-5 flex flex-col gap-4">
        <div className="flex justify-between items-center gap-2"><h2 className="text-[17px] font-semibold">Pagamento</h2><span className={`chip ${FATURA[s].cls}`}>{FATURA[s].label}</span></div>
        <div className="flex justify-between items-baseline px-4 py-3.5 rounded-xl bg-graphite text-white">
          <div className="flex flex-col text-[13px] text-[#C3C9D1]"><span>Valor da fatura</span><span>Vencimento {dataCurta(f.vencimento)}</span></div>
          <span className="font-display text-[26px] font-semibold">{brl(f.total)}</span>
        </div>
        {f.status === "paga" && <p className="text-sm text-green-800 font-semibold">Paga em {dataCurta(f.pago_em)} · {f.forma_pagamento}</p>}
        {f.status === "aberta" && pix && (
          <div className="flex flex-col gap-3">
            <div className="flex gap-4 items-center">
              <div className="w-36 h-36 shrink-0 border border-line rounded-lg p-1 bg-white [&_svg]:w-full [&_svg]:h-full" dangerouslySetInnerHTML={{ __html: pix.svg }} />
              <div className="flex flex-col gap-1.5 text-[13px] text-muted">
                <span className="text-[14px] font-semibold text-ink">Pague com Pix</span>
                <span>Aponte a câmera do app do banco. O valor já vem preenchido.</span>
                <span>Favorecido: {config?.pix_nome}</span>
              </div>
            </div>
            <Copiar texto={pix.codigo} />
          </div>
        )}
        {f.status === "aberta" && !pix && <p className="text-sm text-muted">Cadastre a chave Pix em Configurações para o QR Code aparecer aqui.</p>}
        <p className="text-xs text-muted">Boleto bancário: disponível quando a integração com o Banco Inter for ativada.</p>
      </aside>
    </div>
  );
}
