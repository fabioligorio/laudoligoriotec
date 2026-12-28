import { NextResponse } from 'next/server';
import { COOKIE, DURACAO_SESSAO, LEGADO, criarSessao, iguais, segredo } from '@/lib/auth';
import { contarTentativa, limparTentativas, lerUsuario, lerConta, emailLimpo } from '@/lib/store';
import { senhaConfere } from '@/lib/senha';
import { confere } from '@/lib/totp';

export const dynamic = 'force-dynamic';

const MAX_TENTATIVAS = 8;         // por endereço de internet (e por e-mail)
const JANELA = 15 * 60;           // em 15 minutos

const ipDe = (req) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';

const esperar = () => new Promise((ok) => setTimeout(ok, 600));

export async function POST(req) {
  const chave = segredo();
  if (!chave) {
    return NextResponse.json({ erro: 'Login não configurado no servidor.' }, { status: 500 });
  }

  const { email: bruto, senha, codigo } = await req.json().catch(() => ({}));
  const email = emailLimpo(bruto);
  const ip = ipDe(req);
  const [porIp, porEmail] = await Promise.all([
    contarTentativa(ip, JANELA).catch(() => 0),
    email ? contarTentativa(`email:${email}`, JANELA).catch(() => 0) : 0,
  ]);
  if (porIp > MAX_TENTATIVAS || porEmail > MAX_TENTATIVAS) {
    return NextResponse.json(
      { erro: 'Muitas tentativas. Espere 15 minutos e tente de novo.' },
      { status: 429, headers: { 'retry-after': String(JANELA) } }
    );
  }

  // 1) pessoa cadastrada: e-mail e senha
  let sessao = null;
  const u = email ? await lerUsuario(email).catch(() => null) : null;
  if (u && u.ativo !== false && (await senhaConfere(senha, u))) {
    // verificação em duas etapas ligada: pede o código do aplicativo
    if (u.totp?.ativo) {
      if (!codigo) return NextResponse.json({ precisaCodigo: true, erro: 'Digite o código de 6 números do aplicativo autenticador.' }, { status: 401 });
      if (!confere(u.totp.segredo, codigo)) {
        await esperar();
        return NextResponse.json({ precisaCodigo: true, erro: 'Código incorreto ou vencido. Confira o aplicativo e digite de novo.' }, { status: 401 });
      }
    }
    const conta = await lerConta(u.conta).catch(() => null);
    if (u.conta === LEGADO || conta) sessao = { conta: u.conta, usuario: u.id };
  }
  // 2) senha original do sistema (APP_PASSWORD): entra na conta da LigorioTec
  if (!sessao && process.env.APP_PASSWORD && iguais(senha, process.env.APP_PASSWORD)) {
    sessao = { conta: LEGADO, usuario: 'admin' };
  }
  // 3) no computador, sem a variável: e-mail em branco entra na conta da LigorioTec
  if (!sessao && !process.env.APP_PASSWORD && process.env.NODE_ENV !== 'production' && !email) {
    sessao = { conta: LEGADO, usuario: 'admin' };
  }

  if (!sessao) {
    // atraso pequeno para dificultar tentativas em sequência
    await esperar();
    return NextResponse.json({ erro: 'E-mail ou senha incorretos.' }, { status: 401 });
  }

  await Promise.all([limparTentativas(ip), email && limparTentativas(`email:${email}`)].map((p) => Promise.resolve(p).catch(() => {})));
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await criarSessao(chave, sessao.conta, sessao.usuario), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACAO_SESSAO,
  });
  return res;
}
