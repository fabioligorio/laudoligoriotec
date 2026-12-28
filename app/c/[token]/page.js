import ClientePagina from '@/components/ClientePagina';
import { relatorioPorToken, lerCobranca } from '@/lib/store';
import { MarcaEmpresa, EmpresaProvider } from '@/components/Empresa';
import { empresaDoLink } from '@/lib/empresaServidor';
import { linkZap, zapVisivel } from '@/lib/empresa';
import { numero } from '@/lib/format';
import { paraCliente } from '@/lib/seguranca';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  params = await params;
  const r = await relatorioPorToken(params.token);
  const e = await empresaDoLink(r, 'relatorio', params.token);
  return {
    title: { absolute: r ? `Laudo e orçamento ${numero(r)} · ${e.nome}` : `Link indisponível · ${e.nome}` },
    robots: { index: false, follow: false },
  };
}

// Página pública que o cliente abre pelo link (não pede senha)
export default async function PaginaCliente({ params }) {
  params = await params;
  const r = await relatorioPorToken(params.token);
  const e = await empresaDoLink(r, 'relatorio', params.token);
  if (!r) {
    return (
      <main className="login">
        <div className="caixa" style={{ textAlign: 'center', alignItems: 'center' }}>
          <MarcaEmpresa escuro altura={44} e={e} />
          <div className="cli-indisp">
            <h1>Link indisponível</h1>
            <p>Este link expirou ou foi desativado. Peça um link novo para a {e.nome}.</p>
            {zapVisivel(e) && <a className="btn primary" href={linkZap(e, 'Olá! Meu link não abre mais. Pode me mandar um novo?')} target="_blank" rel="noopener">Falar com a {e.nome} no WhatsApp</a>}
          </div>
        </div>
      </main>
    );
  }
  const online = !!(await lerCobranca(r.conta).catch(() => null))?.ativo;
  return <EmpresaProvider valor={e}><ClientePagina r={paraCliente(r)} token={params.token} situacao={r.status} pago={!!r.pagamento?.em} online={online} /></EmpresaProvider>;
}
