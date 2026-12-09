import Menu from '@/components/Menu';
import Catalogo from '@/components/Catalogo';
import { lerCatalogo } from '@/lib/store';
import { exigirDono } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Catálogo', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  await exigirDono();
  const cat = await lerCatalogo();
  return (
    <>
      <Menu />
      <main id="conteudo" className="lista" tabIndex={-1}>
        <Catalogo inicial={cat.itens || []} />
      </main>
    </>
  );
}
