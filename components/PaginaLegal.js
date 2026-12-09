import { Logo } from './Marca';
import { DATA_LEGAL, FORNECEDOR } from '@/lib/legal';

// Moldura das páginas públicas de Termos de uso e Política de privacidade
export default function PaginaLegal({ titulo, resumo, children }) {
  return (
    <div className="legal">
      <header className="legal-topo">
        <a href="/login" aria-label="Sistema de ordens de serviço LigorioTec, página inicial"><Logo escuro altura={30} /></a>
        <nav aria-label="Documentos">
          <a href="/termos">Termos de uso</a>
          <a href="/privacidade">Privacidade</a>
        </nav>
      </header>
      <main id="conteudo" className="legal-corpo">
        <h1>{titulo}</h1>
        <p className="legal-data">Atualizado em {DATA_LEGAL}</p>
        {resumo && <div className="legal-resumo">{resumo}</div>}
        {children}
        <p className="legal-fim">
          Dúvidas: fale com a {FORNECEDOR.nome} pelo WhatsApp{' '}
          <a href={FORNECEDOR.zapLink} target="_blank" rel="noopener noreferrer">{FORNECEDOR.zap}</a>.
        </p>
      </main>
      <footer className="legal-rodape">
        {FORNECEDOR.razao} · CNPJ {FORNECEDOR.cnpj} · {FORNECEDOR.cidade}
      </footer>
    </div>
  );
}
