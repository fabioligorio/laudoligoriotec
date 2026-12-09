import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { gravarEmpresa } from '@/lib/store';
import { limparEmpresa } from '@/lib/empresa';
import { empresaAtual } from '@/lib/empresaServidor';
import { semLogin, semDono } from '@/lib/sessao';

export const dynamic = 'force-dynamic';

async function _GET() {
  const negado = await semLogin();
  if (negado) return negado;
  return NextResponse.json(await empresaAtual());
}

async function _PUT(req) {
  const negado = await semDono();
  if (negado) return negado;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ erro: 'Dados inválidos.' }, { status: 400 });
  }
  // o que não veio no pedido continua como estava
  const e = { ...(await empresaAtual()), ...limparEmpresa(body) };
  if (!e.nome.trim()) return NextResponse.json({ erro: 'Informe o nome da empresa.' }, { status: 400 });
  try {
    await gravarEmpresa(e);
  } catch (err) {
    if (err?.status === 402) throw err; // conta bloqueada: resposta clara (tratarErros)
    return NextResponse.json({ erro: err.message || 'Não foi possível salvar os dados da empresa.' }, { status: 500 });
  }
  return NextResponse.json(e);
}

export const GET = tratarErros(_GET);
export const PUT = tratarErros(_PUT);
