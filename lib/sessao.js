// Segunda barreira de login: além do middleware, cada página interna e cada rota
// da API confere a sessão por conta própria. Se um dia o middleware falhar ou for
// contornado (já aconteceu com o Next.js em 2025), os dados continuam protegidos.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { COOKIE, LEGADO, lerSessao, segredo } from './auth';

// Quem está logado: { conta, usuario } ou null.
// No computador, sem a variável APP_PASSWORD e sem login, entra direto na conta da LigorioTec.
export async function sessaoAtual() {
  const c = await cookies();
  const s = await lerSessao(c.get(COOKIE)?.value, segredo());
  if (s) return s;
  if (!process.env.APP_PASSWORD && process.env.NODE_ENV !== 'production') return { conta: LEGADO, usuario: 'admin' };
  return null;
}

export async function logado() {
  return !!(await sessaoAtual());
}

// páginas internas
export async function exigirLogin() {
  if (!(await logado())) redirect('/login');
}

// rotas da API: devolve a resposta de erro, ou null se estiver logado
export async function semLogin() {
  return (await logado()) ? null : NextResponse.json({ erro: 'Sessão expirada. Entre de novo.' }, { status: 401 });
}
