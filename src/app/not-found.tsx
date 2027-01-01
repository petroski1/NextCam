import Link from "next/link";
export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="h1">Página não encontrada</h1>
      <p className="text-muted">O endereço não existe ou você não tem acesso a ele.</p>
      <Link href="/entrar" className="btn-primary">Voltar ao início</Link>
    </div>
  );
}
