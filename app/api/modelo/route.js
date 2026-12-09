import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { lerModelo, gravarModelo } from '@/lib/store';
import { MODELO_PADRAO } from '@/lib/defaults';
import { limparModelo } from '@/lib/seguranca';
import { semLogin, semDono } from '@/lib/sessao';

export const dynamic = 'force-dynamic';

async function _GET() {
  const negado = await semLogin();
  if (negado) return negado;
  return NextResponse.json({ ...MODELO_PADRAO, ...((await lerModelo()) || {}) });
}

async function _PUT(req) {
  const negado = await semDono();
  if (negado) return negado;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ erro: 'Dados inválidos.' }, { status: 400 });
  }
  const m = limparModelo(body, MODELO_PADRAO);
  try {
    await gravarModelo({ ...MODELO_PADRAO, ...m });
  } catch (e) {
    if (e?.status === 402) throw e; // conta bloqueada: resposta clara (tratarErros)
    return NextResponse.json({ erro: e.message || 'Falha ao salvar o modelo.' }, { status: 500 });
  }
  return NextResponse.json({ ...MODELO_PADRAO, ...m });
}

export const GET = tratarErros(_GET);
export const PUT = tratarErros(_PUT);
