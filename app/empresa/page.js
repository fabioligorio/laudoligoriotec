import Menu from '@/components/Menu';
import EmpresaEditor from '@/components/EmpresaEditor';
import { empresaAtual } from '@/lib/empresaServidor';
import { exigirLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minha empresa', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  await exigirLogin();
  return (
    <>
      <Menu />
      <main id="conteudo" className="lista" tabIndex={-1}>
        <EmpresaEditor inicial={await empresaAtual()} />
      </main>
    </>
  );
}
