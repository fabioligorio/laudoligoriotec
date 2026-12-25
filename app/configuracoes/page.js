import Menu from '@/components/Menu';
import Configuracoes from '@/components/Configuracoes';
import { exigirDono } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Configurações', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  await exigirDono();
  return (
    <>
      <Menu />
      <main id="conteudo" className="lista" tabIndex={-1}>
        <Configuracoes />
      </main>
    </>
  );
}
