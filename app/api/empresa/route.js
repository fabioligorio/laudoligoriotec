import { NextResponse } from 'next/server';
import { gravarEmpresa } from '@/lib/store';
import { completa, limparEmpresa } from '@/lib/empresa';
import { empresaAtual } from '@/lib/empresaServidor';
import { semLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';

export async function GET() {
  const negado = await semLogin();
  if (negado) return negado;
  return NextResponse.json(await empresaAtual());
}

export async function PUT(req) {
  const negado = await semLogin();
  if (negado) return negado;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ erro: 'Dados inválidos.' }, { status: 400 });
  }
  const e = completa(limparEmpresa(body));
  if (!e.nome.trim()) return NextResponse.json({ erro: 'Informe o nome da empresa.' }, { status: 400 });
  try {
    await gravarEmpresa(e);
  } catch (err) {
    return NextResponse.json({ erro: err.message || 'Não foi possível salvar os dados da empresa.' }, { status: 500 });
  }
  return NextResponse.json(e);
}
