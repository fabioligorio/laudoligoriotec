// Painel das contas: só para quem é dono da conta da LigorioTec (quem vende o sistema).
import { NextResponse } from 'next/server';
import { redirect } from 'next/navigation';
import { LEGADO } from './auth';
import { sessaoAtual } from './sessao';
import { listarContas, usoDaConta, usuariosDaConta } from './store';
import { estadoConta, planoDa, precoMensal } from './plano';

const ehDoPainel = (s) => s && s.conta === LEGADO && s.papel === 'dono';

export async function exigirPainel() {
  const s = await sessaoAtual();
  if (!s) redirect('/login');
  if (!ehDoPainel(s)) redirect('/');
  return s;
}

export async function semPainel() {
  const s = await sessaoAtual();
  if (!s) return NextResponse.json({ erro: 'Sessão expirada. Entre de novo.' }, { status: 401 });
  return ehDoPainel(s) ? null : NextResponse.json({ erro: 'Sem acesso.' }, { status: 403 });
}

// Cada conta com a situação, o dono, o tamanho da equipe e quanto já usou
export async function resumoDasContas() {
  const contas = await listarContas();
  return Promise.all(
    contas.map(async (c) => {
      const [uso, pessoas] = await Promise.all([
        usoDaConta(c.id).catch(() => ({})),
        usuariosDaConta(c.id).catch(() => []),
      ]);
      const dono = pessoas.find((p) => p.papel === 'dono') || null;
      return {
        id: c.id, nome: c.nome, criadoEm: c.criadoEm, testeAte: c.testeAte || null, pagoAte: c.pagoAte || null,
        estado: estadoConta(c), email: dono?.email || c.dono || '', responsavel: dono?.nome || '',
        pessoas: pessoas.filter((p) => p.ativo !== false).length, uso, obs: c.obs || '',
        plano: planoDa(c), preco: precoMensal(planoDa(c), pessoas.filter((p) => p.ativo !== false).length),
        indicadoPor: c.indicadoPor || '', indicacoes: (c.indicacoes || []).length,
      };
    })
  );
}
