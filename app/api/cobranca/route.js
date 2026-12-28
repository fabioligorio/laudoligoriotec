import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { semDono, sessaoAtual } from '@/lib/sessao';
import { lerCobranca, gravarCobranca } from '@/lib/store';
import { conectar, desconectar, novoTokenAviso, ErroAsaas } from '@/lib/asaas';

export const dynamic = 'force-dynamic';

// Situação da cobrança automática (sem a chave)
async function _GET() {
  const negado = await semDono();
  if (negado) return negado;
  const c = await lerCobranca();
  return NextResponse.json({ ativo: !!c?.ativo, ambiente: c?.ambiente || 'producao', desde: c?.desde || null });
}

// Ligar: body { chave, ambiente: 'producao' | 'sandbox' }
async function _PUT(req) {
  const negado = await semDono();
  if (negado) return negado;
  const s = await sessaoAtual();
  const b = await req.json().catch(() => ({}));
  const chave = String(b.chave || '').trim();
  const ambiente = b.ambiente === 'sandbox' ? 'sandbox' : 'producao';
  if (chave.length < 20 || chave.length > 300 || /\s/.test(chave)) return NextResponse.json({ erro: 'Cole a chave da API do Asaas inteira (começa com $aact_).' }, { status: 400 });
  const atual = await lerCobranca();
  if (atual?.ativo) await desconectar(atual);
  const cfg = { chave, ambiente, tokenAviso: novoTokenAviso() };
  const url = `${req.nextUrl.origin}/api/orcamento/pago-asaas?c=${encodeURIComponent(s.conta)}`;
  try {
    cfg.webhookId = await conectar(cfg, url, s.email || undefined);
  } catch (e) {
    if (e instanceof ErroAsaas) return NextResponse.json({ erro: e.message }, { status: 400 });
    throw e;
  }
  await gravarCobranca({ ...cfg, ativo: true, desde: new Date().toISOString() });
  return NextResponse.json({ ativo: true, ambiente, desde: new Date().toISOString() });
}

// Desligar
async function _DELETE() {
  const negado = await semDono();
  if (negado) return negado;
  const atual = await lerCobranca();
  if (atual?.ativo) await desconectar(atual);
  await gravarCobranca({ ativo: false });
  return NextResponse.json({ ativo: false });
}

export const GET = tratarErros(_GET);
export const PUT = tratarErros(_PUT);
export const DELETE = tratarErros(_DELETE);
