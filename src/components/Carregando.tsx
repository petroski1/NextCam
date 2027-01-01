// Aparece na hora do clique enquanto a página busca os dados.
export function Carregando() {
  return (
    <div className="flex flex-col gap-6 animate-pulse" aria-busy="true" aria-label="Carregando">
      <div className="h-8 w-64 rounded-lg bg-[#E4E7EB]" />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-[#ECEEF1]" />)}
      </div>
      <div className="card p-6 flex flex-col gap-3">
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-5 rounded bg-[#ECEEF1]" style={{ width: `${90 - i * 8}%` }} />)}
      </div>
    </div>
  );
}
