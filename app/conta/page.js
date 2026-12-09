import Menu from '@/components/Menu';
import MinhaConta from '@/components/MinhaConta';
import { exigirLogin } from '@/lib/sessao';
import { empresaAtual } from '@/lib/empresaServidor';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minha conta', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  const s = await exigirLogin();
  const e = await empresaAtual();
  return (
    <>
      <Menu />
      <main id="conteudo" className="lista" tabIndex={-1}>
        <MinhaConta eu={{ nome: s.nome || '', email: s.email || '', papel: s.papel, admin: !!s.admin }} empresa={e.nome} />
      </main>
    </>
  );
}
