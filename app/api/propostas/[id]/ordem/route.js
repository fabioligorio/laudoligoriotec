import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { lerProposta } from '@/lib/store';
import { semLogin } from '@/lib/sessao';
import { gerarOrdemDaProposta } from '@/lib/ordemDaProposta';

export const dynamic = 'force-dynamic';

// Proposta aprovada vira ordem de serviço (ou abre a que já foi gerada)
async function _POST(_req, { params }) {
  params = await params;
  const negado = await semLogin();
  if (negado) return negado;
  const p = await lerProposta(params.id);
  if (!p) return NextResponse.json({ erro: 'Proposta não encontrada.' }, { status: 404 });
  if (p.status !== 'aprovada') return NextResponse.json({ erro: 'A ordem de serviço é gerada quando o cliente aprova a proposta.' }, { status: 409 });
  const { ordem, nova } = await gerarOrdemDaProposta(p);
  return NextResponse.json({ id: ordem.id, nova });
}

export const POST = tratarErros(_POST);
