// Segunda barreira de login: além do middleware, cada página interna e cada rota
// da API confere a sessão por conta própria. Se um dia o middleware falhar ou for
// contornado (já aconteceu com o Next.js em 2025), os dados continuam protegidos.
// Aqui também se confere se a pessoa ainda está ativa: desativada na Equipe, perde o acesso na hora.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { COOKIE, LEGADO, lerSessao, segredo } from './auth';

// Quem é a senha original do sistema (APP_PASSWORD): dona da conta da LigorioTec
const ADMIN = { id: 'admin', nome: 'Administrador', email: '', papel: 'dono', admin: true };

// Pessoas lidas há pouco (evita ir ao banco a cada consulta da mesma página)
const lembradas = new Map();
async function pessoa(id) {
  const m = lembradas.get(id);
  if (m && m.ate > Date.now()) return m.u;
  const { lerUsuarioPorId } = await import('./store');
  const u = await lerUsuarioPorId(id);
  lembradas.set(id, { u, ate: Date.now() + 20_000 });
  return u;
}
export const esquecerPessoa = (id) => lembradas.delete(id);

// Quem está logado: { conta, usuario, papel, nome, email } ou null.
// No computador, sem a variável APP_PASSWORD e sem login, entra direto na conta da LigorioTec.
export async function sessaoAtual() {
  const c = await cookies();
  const s = await lerSessao(c.get(COOKIE)?.value, segredo());
  if (!s) {
    if (!process.env.APP_PASSWORD && process.env.NODE_ENV !== 'production') return { conta: LEGADO, usuario: 'admin', ...semId(ADMIN) };
    return null;
  }
  if (s.usuario === 'admin') return s.conta === LEGADO ? { ...s, ...semId(ADMIN) } : null;
  const u = await pessoa(s.usuario);
  if (!u || u.ativo === false || u.conta !== s.conta) return null;
  return { ...s, papel: u.papel === 'dono' ? 'dono' : 'tecnico', nome: u.nome, email: u.email };
}
const semId = ({ id, ...r }) => r;

export async function logado() {
  return !!(await sessaoAtual());
}

// páginas internas
export async function exigirLogin() {
  const s = await sessaoAtual();
  if (!s) redirect('/login');
  return s;
}

// páginas só do dono da conta (empresa, equipe, modelo, financeiro): o técnico volta ao início
export async function exigirDono() {
  const s = await exigirLogin();
  if (s.papel !== 'dono') redirect('/');
  return s;
}

const expirada = () => NextResponse.json({ erro: 'Sessão expirada. Entre de novo.' }, { status: 401 });

// rotas da API: devolve a resposta de erro, ou null se estiver logado
export async function semLogin() {
  return (await logado()) ? null : expirada();
}

// rotas da API só do dono: devolve a resposta de erro, ou null se puder seguir
export async function semDono() {
  const s = await sessaoAtual();
  if (!s) return expirada();
  return s.papel === 'dono' ? null : NextResponse.json({ erro: 'Só o dono da conta pode fazer isso.' }, { status: 403 });
}
