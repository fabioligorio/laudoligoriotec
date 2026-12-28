import { NextResponse } from 'next/server';
import { COOKIE, DURACAO_SESSAO, LEGADO, criarSessao, segredo } from '@/lib/auth';
import { sessaoAtual, esquecerPessoa } from '@/lib/sessao';
import { lerUsuario, lerUsuarioPorId, gravarUsuario, contarTentativa, emailLimpo } from '@/lib/store';
import { protegerSenha, senhaConfere, novoId, emailValido, MIN_SENHA } from '@/lib/senha';
import { novoSegredo, confere, uriTotp } from '@/lib/totp';

export const dynamic = 'force-dynamic';

const txt = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const erro = (msg, status = 400, campo) => NextResponse.json({ erro: msg, ...(campo ? { campo } : {}) }, { status });
const senhaRuim = (s) => s.length < MIN_SENHA || s.length > 200;

// Minha conta: trocar o nome ou a senha de quem está logado.
// Quem entrou com a senha original do sistema (APP_PASSWORD) cria aqui o seu acesso com e-mail.
export async function POST(req) {
  const s = await sessaoAtual();
  if (!s) return erro('Sessão expirada. Entre de novo.', 401);
  const b = await req.json().catch(() => ({}));

  if (b.acao === 'criar-acesso') {
    if (!s.admin || s.conta !== LEGADO) return erro('Ação inválida.');
    const nome = txt(b.nome, 80);
    const email = emailLimpo(b.email);
    const senha = String(b.senha ?? '');
    if (nome.length < 2) return erro('Informe o seu nome.', 400, 'nome');
    if (!emailValido(email)) return erro('Confira o e-mail.', 400, 'email');
    if (senhaRuim(senha)) return erro(`A senha precisa ter pelo menos ${MIN_SENHA} caracteres.`, 400, 'senha');
    if (await lerUsuario(email)) return erro('Esse e-mail já tem acesso ao sistema.', 409, 'email');
    const id = novoId(12);
    await gravarUsuario({ id, email, nome, conta: LEGADO, papel: 'dono', ativo: true, criadoEm: new Date().toISOString(), ...(await protegerSenha(senha)) });
    // passa a usar o acesso novo na hora
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, await criarSessao(segredo(), LEGADO, id), {
      httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DURACAO_SESSAO,
    });
    return res;
  }

  if (s.admin) return erro('Crie primeiro o seu acesso com e-mail.');
  const u = await lerUsuarioPorId(s.usuario);
  if (!u) return erro('Sessão expirada. Entre de novo.', 401);

  // verificação em duas etapas: iniciar (gera o segredo), confirmar (com o 1º código) e desligar (com um código)
  if (b.acao === '2fa-iniciar') {
    const segredo = novoSegredo();
    await gravarUsuario({ ...u, totpPendente: segredo, atualizadoEm: new Date().toISOString() });
    esquecerPessoa(u.id);
    return NextResponse.json({ ok: true, segredo, uri: uriTotp(segredo, u.email) });
  }
  if (b.acao === '2fa-confirmar' || b.acao === '2fa-desligar') {
    const n = await contarTentativa(`2fa:${u.id}`, 15 * 60).catch(() => 0);
    if (n > 10) return erro('Muitas tentativas. Espere 15 minutos.', 429);
    if (b.acao === '2fa-confirmar') {
      if (!u.totpPendente || !confere(u.totpPendente, b.codigo)) return erro('Código incorreto. Confira o aplicativo e digite o código que aparece agora.', 400, 'codigo');
      const { totpPendente, ...resto } = u;
      await gravarUsuario({ ...resto, totp: { ativo: true, segredo: totpPendente, desde: new Date().toISOString() }, atualizadoEm: new Date().toISOString() });
    } else {
      if (!u.totp?.ativo || !confere(u.totp.segredo, b.codigo)) return erro('Código incorreto.', 400, 'codigo');
      const { totp, ...resto } = u;
      await gravarUsuario({ ...resto, atualizadoEm: new Date().toISOString() });
    }
    esquecerPessoa(u.id);
    return NextResponse.json({ ok: true, ativo: b.acao === '2fa-confirmar' });
  }

  if (b.acao === 'nome') {
    const nome = txt(b.nome, 80);
    if (nome.length < 2) return erro('Informe o seu nome.', 400, 'nome');
    await gravarUsuario({ ...u, nome, atualizadoEm: new Date().toISOString() });
    esquecerPessoa(u.id);
    return NextResponse.json({ ok: true, nome });
  }

  if (b.acao === 'senha') {
    const n = await contarTentativa(`troca-senha:${u.id}`, 15 * 60).catch(() => 0);
    if (n > 8) return erro('Muitas tentativas. Espere 15 minutos.', 429);
    if (!(await senhaConfere(String(b.atual ?? ''), u))) return erro('A senha atual não confere.', 400, 'atual');
    const nova = String(b.nova ?? '');
    if (senhaRuim(nova)) return erro(`A senha nova precisa ter pelo menos ${MIN_SENHA} caracteres.`, 400, 'nova');
    await gravarUsuario({ ...u, ...(await protegerSenha(nova)), atualizadoEm: new Date().toISOString() });
    esquecerPessoa(u.id);
    return NextResponse.json({ ok: true });
  }

  return erro('Ação inválida.');
}
