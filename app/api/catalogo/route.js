import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { semLogin, semDono } from '@/lib/sessao';
import { lerCatalogo, gravarCatalogo, todosRelatorios } from '@/lib/store';
import { limparCatalogo, sugestoesDasOrdens } from '@/lib/catalogo';

export const dynamic = 'force-dynamic';

// O catálogo (todos da equipe usam ao montar orçamentos). ?sugestoes=1: o que já foi cobrado nas ordens.
async function _GET(req) {
  const negado = await semLogin();
  if (negado) return negado;
  const cat = await lerCatalogo();
  if (req.nextUrl.searchParams.get('sugestoes')) {
    const naoDono = await semDono();
    if (naoDono) return naoDono;
    return NextResponse.json({ sugestoes: sugestoesDasOrdens(await todosRelatorios(), cat.itens || []) });
  }
  return NextResponse.json({ itens: cat.itens || [] });
}

// Só o dono muda os preços
async function _PUT(req) {
  const negado = await semDono();
  if (negado) return negado;
  const corpo = await req.json().catch(() => ({}));
  const itens = limparCatalogo(corpo?.itens);
  // estoque: aplica só o que você mudou na tela, sobre o valor atual
  // (uma ordem concluída enquanto a tela estava aberta já deu baixa, e essa baixa não se perde)
  const atual = new Map(((await lerCatalogo()).itens || []).map((x) => [x.id, x]));
  const base = new Map((Array.isArray(corpo?.itens) ? corpo.itens : []).map((x) => [x?.id, x?.estoqueBase]));
  for (const x of itens) {
    const cur = atual.get(x.id);
    const b = base.get(x.id);
    if (x.tipo !== 'peca' || !cur || x.estoque === '' || cur.estoque === '' || cur.estoque == null || b === '' || b == null || !Number.isFinite(Number(b))) continue;
    x.estoque = Number(cur.estoque) + (Number(x.estoque) - Number(b));
  }
  await gravarCatalogo({ itens, atualizadoEm: new Date().toISOString() });
  return NextResponse.json({ itens });
}

export const GET = tratarErros(_GET);
export const PUT = tratarErros(_PUT);
