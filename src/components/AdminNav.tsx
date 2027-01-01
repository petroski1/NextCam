"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICON: Record<string, string> = {
  painel: "M4 13h6V4H4zM14 20h6v-9h-6zM14 4v4h6V4zM4 20h6v-4H4z",
  solic: "M4 13l2.5-7h11L20 13v6H4zM4 13h5l1 2h4l1-2h5",
  os: "M8 4h8l3 3v13H5V4zM9 11h6M9 15h6",
  nova: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v8M8 12h8",
  clientes: "M9 12.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3.5 19c.8-3 3-4.6 5.5-4.6s4.7 1.6 5.5 4.6M16 6.5a3 3 0 0 1 0 5.6M18 14.6c1.3.7 2.1 2.2 2.5 4.4",
  tabelas: "M4 5h16v14H4zM4 10h16M10 10v9",
  usuarios: "M12 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.9-3.6 3.6-5.5 7-5.5s6.1 1.9 7 5.5",
};

export function AdminNav({ pendentes, admin }: { pendentes: number; admin: boolean }) {
  const path = usePathname();
  const itens = [
    { k: "painel", l: "Painel", h: "/admin" },
    { k: "solic", l: "Solicitações", h: "/admin/solicitacoes", badge: pendentes },
    { k: "os", l: "Ordens de serviço", h: "/admin/os" },
    { k: "nova", l: "Nova OS", h: "/admin/os/nova" },
    { k: "clientes", l: "Clientes", h: "/admin/clientes" },
    { k: "tabelas", l: "Tabelas de preço", h: "/admin/tabelas" },
    ...(admin ? [{ k: "usuarios", l: "Usuários e acessos", h: "/admin/usuarios" }] : []),
  ];
  const ativo = (h: string) =>
    h === "/admin" ? path === "/admin" : h === "/admin/os" ? path.startsWith("/admin/os") && path !== "/admin/os/nova" : path.startsWith(h);
  return (
    <nav className="flex flex-col gap-1">
      {itens.map((i) => {
        const on = ativo(i.h);
        return (
          <Link
            key={i.k}
            href={i.h}
            aria-current={on ? "page" : undefined}
            className={`flex items-center gap-3 h-11 px-3 rounded-xl text-[14.5px] ${on ? "bg-brand text-white font-semibold" : "text-[#C3C9D1] font-medium hover:bg-white/5"}`}
          >
            <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={on ? "#fff" : "#9AA2AD"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[i.k]} /></svg>
            <span className="flex-1">{i.l}</span>
            {!!i.badge && (
              <span className={`min-w-[22px] h-[22px] px-1.5 rounded-full text-xs font-bold flex items-center justify-center ${on ? "bg-white text-brand-dark" : "bg-brand text-white"}`}>{i.badge}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
