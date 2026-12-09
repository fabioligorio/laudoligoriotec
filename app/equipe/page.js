import Menu from '@/components/Menu';
import Equipe from '@/components/Equipe';
import { usuariosDaConta } from '@/lib/store';
import { exigirDono } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Equipe', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  const s = await exigirDono();
  const pessoas = (await usuariosDaConta(s.conta)).sort((a, b) =>
    a.papel === b.papel ? String(a.nome).localeCompare(String(b.nome)) : a.papel === 'dono' ? -1 : 1);
  return (
    <>
      <Menu />
      <main id="conteudo" className="lista" tabIndex={-1}>
        <Equipe inicial={pessoas} eu={{ usuario: s.usuario, admin: !!s.admin }} />
      </main>
    </>
  );
}
