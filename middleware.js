import { NextResponse } from 'next/server';
import { COOKIE, lerSessao, segredo } from './lib/auth';

const MUTANTES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function middleware(req) {
  const chave = segredo();
  const api = req.nextUrl.pathname.startsWith('/api/');

  // Proteção contra pedidos vindos de outros sites (CSRF): alterações só da própria origem
  if (api && MUTANTES.has(req.method)) {
    const origem = req.headers.get('origin');
    if (origem && origem !== req.nextUrl.origin) {
      return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
    }
  }

  if (!chave) {
    return new NextResponse(
      'Configure a variável de ambiente APP_PASSWORD no projeto da Vercel e faça um novo deploy.',
      { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } }
    );
  }

  if (await lerSessao(req.cookies.get(COOKIE)?.value, chave)) return NextResponse.next();
  // No computador, sem a variável e sem login, entra direto na conta da LigorioTec
  if (!process.env.APP_PASSWORD && process.env.NODE_ENV !== 'production') return NextResponse.next();

  if (api) {
    return NextResponse.json({ erro: 'Sessão expirada. Entre de novo.' }, { status: 401 });
  }
  // quem chega no endereço principal sem estar logado vê a página de vendas
  if (req.nextUrl.pathname === '/') {
    const vendas = req.nextUrl.clone();
    vendas.pathname = '/conheca';
    return NextResponse.rewrite(vendas);
  }
  const login = req.nextUrl.clone();
  login.pathname = '/login';
  login.search = '';
  return NextResponse.redirect(login);
}

// Fica de fora (público): login, cadastro, página de vendas (/conheca), página e PDF do cliente (/c/...), arquivos do Next,
// ícones, o envio de vídeos (que confere a sessão por conta própria)
// e o formulário público de solicitação de visita (/visita e /api/visita).
export const config = {
  matcher: ['/((?!login|cadastro|conheca|termos|privacidade|api/login|api/cadastro|api/video|api/visita|api/proposta/|api/orcamento/|visita|c/|p/|cliente/|_next/|icon|apple-icon|favicon.ico|manifest.webmanifest|exemplo/).*)'],
};
