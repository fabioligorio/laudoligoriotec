import PortalCliente from '@/components/PortalCliente';
import { clientePorToken } from '@/lib/store';
import { portalDoCliente } from '@/lib/portal';
import { MarcaEmpresa, EmpresaProvider } from '@/components/Empresa';
import { empresaDoLink } from '@/lib/empresaServidor';
import { linkZap, zapVisivel } from '@/lib/empresa';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }) {
  params = await params;
  const e = await empresaDoLink(await clientePorToken(params.token), 'cliente', params.token);
  return { title: { absolute: `Seus atendimentos · ${e.nome}` }, robots: { index: false, follow: false } };
}

// Link único do cliente: tudo o que ele tem com a empresa, num lugar só
export default async function Pagina({ params }) {
  params = await params;
  const c = await clientePorToken(params.token);
  const e = await empresaDoLink(c, 'cliente', params.token);
  if (!c) {
    return (
      <main className="login">
        <div className="caixa" style={{ textAlign: 'center', alignItems: 'center' }}>
          <MarcaEmpresa escuro altura={44} e={e} />
          <div className="cli-indisp">
            <h1>Link indisponível</h1>
            <p>Este link não está mais ativo. Peça um link novo para a {e.nome}.</p>
            {zapVisivel(e) && <a className="btn primary" href={linkZap(e, 'Olá! Meu link não abre mais. Pode me mandar um novo?')} target="_blank" rel="noopener">Falar com a {e.nome} no WhatsApp</a>}
          </div>
        </div>
      </main>
    );
  }
  return <EmpresaProvider valor={e}><PortalCliente nome={c.nome} empresa={e} {...(await portalDoCliente(c))} /></EmpresaProvider>;
}
