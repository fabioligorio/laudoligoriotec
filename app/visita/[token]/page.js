import VisitaCliente from '@/components/VisitaCliente';
import { visitaPorToken } from '@/lib/store';
import { MarcaEmpresa, EmpresaProvider } from '@/components/Empresa';
import { empresaDoLink } from '@/lib/empresaServidor';
import { linkZap, zapVisivel } from '@/lib/empresa';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }) {
  params = await params;
  const e = await empresaDoLink(await visitaPorToken(params.token), 'visita', params.token);
  return { title: { absolute: `Visita técnica · ${e.nome}` }, robots: { index: false, follow: false } };
}

// Página pública da visita, aberta pelo link que você manda ao cliente
export default async function Pagina({ params }) {
  params = await params;
  const v = await visitaPorToken(params.token);
  const e = await empresaDoLink(v, 'visita', params.token);
  if (!v) {
    return (
      <main className="login">
        <div className="caixa" style={{ textAlign: 'center', alignItems: 'center' }}>
          <MarcaEmpresa escuro altura={44} e={e} />
          <div className="cli-indisp">
            <h1>Link indisponível</h1>
            <p>Este link não existe mais. Peça um link novo para a {e.nome}.</p>
            {zapVisivel(e) && <a className="btn primary" href={linkZap(e, 'Olá! Meu link não abre mais. Pode me mandar um novo?')} target="_blank" rel="noopener">Falar com a {e.nome} no WhatsApp</a>}
          </div>
        </div>
      </main>
    );
  }
  // só o que o cliente precisa ver (sem as anotações internas)
  const publico = {
    nome: v.nome, endereco: v.endereco, bairro: v.bairro, cidade: v.cidade,
    equipamento: v.equipamento, marca: v.marca, problema: v.problema,
    dia: v.dia, periodo: v.periodo, agendaDia: v.agendaDia || '', agendaHora: v.agendaHora || '',
    taxa: v.taxa || '', status: v.status, confirmadoEm: v.confirmadoEm || null,
  };
  return <EmpresaProvider valor={e}><VisitaCliente v={publico} token={params.token} /></EmpresaProvider>;
}
