import { Logo } from "./Logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-wrap">
      <div className="flex-[1_1_480px] bg-graphite text-white px-10 py-12 lg:px-16 flex flex-col justify-between gap-12">
        <Logo tom="escuro" grande />
        <div className="max-w-md flex flex-col gap-5">
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#8FB6F2]">Sistema de produção</p>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold leading-tight">Seus casos, do envio à entrega, em um só lugar.</h1>
          <p className="text-[17px] leading-relaxed text-[#DDE2E7]">Envie arquivos STL e PLY, acompanhe cada ordem de serviço e consulte seus pedidos a qualquer hora.</p>
        </div>
        <p className="text-sm text-[#C3C9D1]">Dados protegidos · acesso individual por usuário</p>
      </div>
      <div className="flex-[1_1_480px] flex items-center justify-center px-6 py-12">{children}</div>
    </div>
  );
}
