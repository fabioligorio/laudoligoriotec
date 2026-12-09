import Menu from '@/components/Menu';
import Painel from '@/components/Painel';
import { exigirPainel, resumoDasContas } from '@/lib/painel';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Contas', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  await exigirPainel();
  return (
    <>
      <Menu />
      <main id="conteudo" className="lista" tabIndex={-1}>
        <Painel inicial={await resumoDasContas()} />
      </main>
    </>
  );
}
