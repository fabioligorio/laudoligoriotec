import PropostaCliente from '@/components/PropostaCliente';
import { propostaPorToken } from '@/lib/store';
import { propostaParaCliente, numeroProposta } from '@/lib/propostas';
import { MarcaEmpresa, EmpresaProvider } from '@/components/Empresa';
import { empresaDoLink } from '@/lib/empresaServidor';
import { linkZap, zapVisivel } from '@/lib/empresa';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  params = await params;
  const p = await propostaPorToken(params.token);
  const e = await empresaDoLink(p, 'proposta', params.token);
  return {
    title: { absolute: p ? `Proposta ${numeroProposta(p)} · ${e.nome}` : e.nome },
    robots: { index: false, follow: false },
  };
}

// Página pública da proposta, aberta pelo link enviado ao cliente
export default async function Pagina({ params }) {
  params = await params;
  const p = await propostaPorToken(params.token);
  const e = await empresaDoLink(p, 'proposta', params.token);
  if (!p) {
    return (
      <main className="login">
        <div className="caixa" style={{ textAlign: 'center', alignItems: 'center' }}>
          <MarcaEmpresa escuro altura={44} e={e} />
          <div className="cli-indisp">
            <h1>Link indisponível</h1>
            <p>Esta proposta não está mais disponível. Peça um link novo para a {e.nome}.</p>
            {zapVisivel(e) && <a className="btn primary" href={linkZap(e, 'Olá! Meu link não abre mais. Pode me mandar um novo?')} target="_blank" rel="noopener">Falar com a {e.nome} no WhatsApp</a>}
          </div>
        </div>
      </main>
    );
  }
  return <EmpresaProvider valor={e}><PropostaCliente p={propostaParaCliente(p)} token={params.token} /></EmpresaProvider>;
}
