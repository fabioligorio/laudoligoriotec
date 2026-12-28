import { NextResponse } from 'next/server';
import { semDono, sessaoAtual, esquecerPessoa } from '@/lib/sessao';
import { usuariosDaConta, lerUsuario, lerUsuarioPorId, gravarUsuario, emailLimpo, lerConta } from '@/lib/store';
import { podeMaisPessoa, PLANOS } from '@/lib/plano';
import { LEGADO } from '@/lib/auth';

const MSG_PLANO = `O plano Essencial é para 1 pessoa. Para pôr técnicos na equipe, mude para o plano Equipe (R$ ${PLANOS.equipe.mensal.toFixed(2).replace('.', ',')}/mês, até ${PLANOS.equipe.pessoas} pessoas) em Minha conta.`;
const cabeMais = async (conta) => conta === LEGADO || podeMaisPessoa(await lerConta(conta).catch(() => null), (await usuariosDaConta(conta)).filter((u) => u.ativo !== false).length);
import { protegerSenha, novoId, emailValido, MIN_SENHA } from '@/lib/senha';

export const dynamic = 'force-dynamic';

const txt = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const papelLimpo = (p) => (p === 'dono' ? 'dono' : 'tecnico');
const erro = (msg, status = 400, campo) => NextResponse.json({ erro: msg, ...(campo ? { campo } : {}) }, { status });
const ordem = (a, b) => (a.papel === b.papel ? String(a.nome).localeCompare(String(b.nome)) : a.papel === 'dono' ? -1 : 1);

async function lista(conta) {
  return (await usuariosDaConta(conta)).sort(ordem);
}

// Pessoas com acesso à conta
export async function GET() {
  const negado = await semDono();
  if (negado) return negado;
  const s = await sessaoAtual();
  return NextResponse.json({ pessoas: await lista(s.conta) });
}

// Adicionar uma pessoa: nome, e-mail, senha provisória e papel
export async function POST(req) {
  const negado = await semDono();
  if (negado) return negado;
  const s = await sessaoAtual();
  const b = await req.json().catch(() => ({}));
  const nome = txt(b.nome, 80);
  const email = emailLimpo(b.email);
  const senha = String(b.senha ?? '');
  if (nome.length < 2) return erro('Informe o nome da pessoa.', 400, 'nome');
  if (!emailValido(email)) return erro('Confira o e-mail: ele será o login da pessoa.', 400, 'email');
  if (senha.length < MIN_SENHA || senha.length > 200) return erro(`A senha provisória precisa ter pelo menos ${MIN_SENHA} caracteres.`, 400, 'senha');
  if ((await usuariosDaConta(s.conta)).length >= 30) return erro('Limite de 30 pessoas por conta.');
  if (await lerUsuario(email)) return erro('Esse e-mail já tem acesso ao sistema (nesta ou em outra empresa).', 409, 'email');
  if (!(await cabeMais(s.conta))) return erro(MSG_PLANO, 402);

  await gravarUsuario({
    id: novoId(12), email, nome, conta: s.conta, papel: papelLimpo(b.papel), ativo: true,
    criadoEm: new Date().toISOString(), criadoPor: s.usuario, ...(await protegerSenha(senha)),
  });
  return NextResponse.json({ pessoas: await lista(s.conta) }, { status: 201 });
}

// Mudar uma pessoa: ativar, desativar, trocar o papel ou definir uma senha nova
export async function PATCH(req) {
  const negado = await semDono();
  if (negado) return negado;
  const s = await sessaoAtual();
  const b = await req.json().catch(() => ({}));
  const u = await lerUsuarioPorId(String(b.id || ''));
  if (!u || u.conta !== s.conta) return erro('Pessoa não encontrada.', 404);

  const todos = await usuariosDaConta(s.conta);
  const outrosDonosAtivos = todos.filter((x) => x.id !== u.id && x.papel === 'dono' && x.ativo !== false).length;
  // a conta nunca fica sem dono ativo (a senha original da LigorioTec também conta como dona)
  const temReserva = outrosDonosAtivos > 0 || s.admin;
  const novo = { ...u };

  if (b.acao === 'desativar' || b.acao === 'ativar') {
    if (u.id === s.usuario) return erro('Você não pode desativar o seu próprio acesso.');
    if (b.acao === 'desativar' && u.papel === 'dono' && !temReserva) return erro('A conta precisa de pelo menos um dono ativo.');
    if (b.acao === 'ativar' && u.ativo === false && !(await cabeMais(s.conta))) return erro(MSG_PLANO, 402);
    novo.ativo = b.acao === 'ativar';
  } else if (b.acao === 'papel') {
    const p = papelLimpo(b.papel);
    if (u.id === s.usuario && p !== 'dono') return erro('Você não pode tirar o seu próprio papel de dono.');
    if (u.papel === 'dono' && p !== 'dono' && !temReserva) return erro('A conta precisa de pelo menos um dono ativo.');
    novo.papel = p;
  } else if (b.acao === 'senha') {
    const senha = String(b.senha ?? '');
    if (senha.length < MIN_SENHA || senha.length > 200) return erro(`A senha nova precisa ter pelo menos ${MIN_SENHA} caracteres.`, 400, 'senha');
    Object.assign(novo, await protegerSenha(senha));
  } else {
    return erro('Ação inválida.');
  }

  novo.atualizadoEm = new Date().toISOString();
  await gravarUsuario(novo);
  esquecerPessoa(u.id);
  return NextResponse.json({ pessoas: await lista(s.conta) });
}
