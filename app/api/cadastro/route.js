import { NextResponse } from 'next/server';
import { COOKIE, DURACAO_SESSAO, criarSessao, segredo } from '@/lib/auth';
import { contarTentativa, lerUsuario, gravarUsuario, gravarConta, gravarEmpresa, gravarModelo, gravarCatalogo, emailLimpo, lerConta } from '@/lib/store';
import { protegerSenha, novoId, emailValido, MIN_SENHA } from '@/lib/senha';
import { EMPRESA_VAZIA } from '@/lib/empresa';
import { ramoValido, modeloDoRamo, catalogoDoRamo } from '@/lib/ramos';
import { VERSAO_LEGAL, DIAS_TESTE } from '@/lib/legal';

export const dynamic = 'force-dynamic';

const ipDe = (req) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
const txt = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

// Cadastro de uma empresa nova: cria a conta (em teste grátis), a pessoa dona e já entra
export async function POST(req) {
  const chave = segredo();
  if (!chave) return NextResponse.json({ erro: 'Cadastro indisponível no momento.' }, { status: 500 });

  const corpo = await req.json().catch(() => ({}));
  // campo escondido: só robôs preenchem
  if (corpo.site) return NextResponse.json({ ok: true });

  const n = await contarTentativa(`cadastro:${ipDe(req)}`, 60 * 60).catch(() => 0);
  const dia = await contarTentativa('cadastro-dia', 24 * 60 * 60).catch(() => 0);
  if (n > 5 || dia > 300) {
    return NextResponse.json({ erro: 'Muitos cadastros seguidos. Tente de novo mais tarde.' }, { status: 429 });
  }

  const empresa = txt(corpo.empresa, 80);
  const nome = txt(corpo.nome, 80);
  const email = emailLimpo(corpo.email);
  const zap = txt(corpo.zap, 30);
  const senha = String(corpo.senha ?? '');
  if (empresa.length < 2) return NextResponse.json({ erro: 'Informe o nome da sua empresa.', campo: 'empresa' }, { status: 400 });
  if (nome.length < 2) return NextResponse.json({ erro: 'Informe o seu nome.', campo: 'nome' }, { status: 400 });
  if (!emailValido(email)) return NextResponse.json({ erro: 'Confira o e-mail: ele será o seu login.', campo: 'email' }, { status: 400 });
  if (String(zap).replace(/\D/g, '').length < 10) return NextResponse.json({ erro: 'Informe o WhatsApp com DDD.', campo: 'zap' }, { status: 400 });
  if (senha.length < MIN_SENHA) return NextResponse.json({ erro: `A senha precisa ter pelo menos ${MIN_SENHA} caracteres.`, campo: 'senha' }, { status: 400 });
  if (senha.length > 200) return NextResponse.json({ erro: 'Senha longa demais.', campo: 'senha' }, { status: 400 });

  if (corpo.aceite !== true) {
    return NextResponse.json({ erro: 'Para criar a conta, aceite os Termos de uso e a Política de privacidade.', campo: 'aceite' }, { status: 400 });
  }

  if (await lerUsuario(email)) {
    return NextResponse.json({ erro: 'Já existe uma conta com esse e-mail. Entre com a sua senha.', campo: 'email' }, { status: 409 });
  }

  const agora = new Date();
  // registro do aceite: qual versão, quando e de onde
  const aceite = { versao: VERSAO_LEGAL, em: agora.toISOString(), ip: ipDe(req), navegador: String(req.headers.get('user-agent') || '').slice(0, 200) };
  const conta = novoId(12);
  const usuario = novoId(12);
  // ramo escolhido no cadastro: textos do laudo e catálogo inicial do ramo
  const ramo = ramoValido(corpo.ramo);
  // indicação: código de outra conta (vem do link /cadastro?ind=...)
  const ind = String(corpo.ind || '').replace(/[^\w-]/g, '').slice(0, 24);
  const indicadoPor = ind && (await lerConta(ind).catch(() => null)) ? ind : '';
  try {
    await gravarConta({
      id: conta, nome: empresa, dono: email, criadoEm: agora.toISOString(),
      situacao: 'teste', testeAte: new Date(agora.getTime() + DIAS_TESTE * 86400000).toISOString(), aceite, ramo,
      plano: 'essencial', ...(indicadoPor ? { indicadoPor } : {}),
    });
    await gravarUsuario({ id: usuario, email, nome, conta, papel: 'dono', ativo: true, criadoEm: agora.toISOString(), ...(await protegerSenha(senha)) });
    // a empresa já começa com nome, responsável e WhatsApp: os documentos saem certos desde o primeiro dia
    await gravarEmpresa({ ...EMPRESA_VAZIA, nome: empresa, razao: empresa, responsavel: nome, zap }, conta);
    await gravarModelo({ ...modeloDoRamo(ramo), tecnico: nome, site: '', zap }, conta);
    await gravarCatalogo({ itens: catalogoDoRamo(ramo), atualizadoEm: agora.toISOString() }, conta);
  } catch (e) {
    console.error('cadastro', e);
    return NextResponse.json({ erro: 'Não foi possível criar a conta agora. Tente de novo.' }, { status: 500 });
  }

  const res = NextResponse.json({ ok: true }, { status: 201 });
  res.cookies.set(COOKIE, await criarSessao(chave, conta, usuario), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACAO_SESSAO,
  });
  return res;
}
