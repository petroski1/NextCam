export function Logo({ tom = "claro", grande = false }: { tom?: "claro" | "escuro"; grande?: boolean }) {
  const escuro = tom === "escuro";
  const size = grande ? 60 : 38;
  return (
    <div className="inline-flex items-center gap-3" aria-label="NextCam Solutions">
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 56 56" fill="none">
        <rect x="3" y="3" width="50" height="50" rx="2" stroke={escuro ? "#9AA2AD" : "#7D858F"} strokeWidth="3" />
        <polygon points="13,12 21,12 21,44 13,44" fill={escuro ? "#B9C0C8" : "#8C949E"} />
        <polygon points="13,12 21,12 43,44 35,44" fill={escuro ? "#DDE2E7" : "#B2B9C2"} />
        <polygon points="35,12 43,12 43,31 35,26" fill="#2271E8" />
      </svg>
      <div className="flex flex-col gap-1">
        <span className={`font-logo leading-none ${grande ? "text-3xl" : "text-lg"} ${escuro ? "text-white" : "text-ink"}`}>NEXTCAM</span>
        <span className={`font-semibold leading-none tracking-[0.48em] ${grande ? "text-xs" : "text-[10px]"} ${escuro ? "text-[#C3C9D1]" : "text-[#4A5260]"}`}>SOLUTIONS</span>
        {grande && <span className={`mt-1 text-[11px] font-medium tracking-[0.14em] ${escuro ? "text-[#C3C9D1]" : "text-[#4A5260]"}`}>DENTAL DIGITAL MANUFACTURING</span>}
      </div>
    </div>
  );
}
