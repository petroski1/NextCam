import { STATUS } from "@/lib/format";

export function Status({ s }: { s: string }) {
  const st = STATUS[s] ?? { label: s, cls: "bg-slate-100 text-slate-700" };
  return <span className={`chip ${st.cls}`}>{st.label}</span>;
}
