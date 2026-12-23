import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { lerRelatorio, gravarRelatorio } from '@/lib/store';
import { semLogin, sessaoAtual } from '@/lib/sessao';
import { limparItensAditivo, motivoSemAditivo, novoIdAditivo, MAX_ADITIVOS } from '@/lib/aditivos';

export const dynamic = 'force-dynamic';

const idValido = (id) => /^[\w-]{8,64}$/.test(id || '');

// body: { acao: 'criar', itens: [[descrição, valor]], motivo? }  |  { acao: 'cancelar', id }
async function _POST(req, { params }) {
  params = await params;
  const negado = await semLogin();
  if (negado) return negado;
  if (!idValido(params.id)) return NextResponse.json({ erro: 'Id inválido.' }, { status: 400 });
  const atual = await lerRelatorio(params.id);
  if (!atual) return NextResponse.json({ erro: 'Ordem de serviço não encontrada.' }, { status: 404 });

  const corpo = await req.json().catch(() => ({}));
  const agora = new Date().toISOString();
  const lista = Array.isArray(atual.aditivos) ? [...atual.aditivos] : [];

  if (corpo.acao === 'criar') {
    const motivo = motivoSemAditivo(atual);
    if (motivo) return NextResponse.json({ erro: motivo }, { status: 409 });
    if (lista.length >= MAX_ADITIVOS) return NextResponse.json({ erro: 'Limite de aditivos desta ordem atingido.' }, { status: 409 });
    const { itens, erro } = limparItensAditivo(corpo.itens);
    if (erro) return NextResponse.json({ erro }, { status: 400 });
    const s = await sessaoAtual();
    lista.push({
      id: novoIdAditivo(), itens,
      motivo: String(corpo.motivo ?? '').trim().slice(0, 1500),
      status: 'pendente', criadoEm: agora, criadoPor: s.nome || '', resposta: null,
    });
  } else if (corpo.acao === 'cancelar') {
    const i = lista.findIndex((a) => a.id === corpo.id);
    if (i < 0) return NextResponse.json({ erro: 'Aditivo não encontrado.' }, { status: 404 });
    if (lista[i].status !== 'pendente') return NextResponse.json({ erro: 'Só dá para cancelar um aditivo que o cliente ainda não respondeu.' }, { status: 409 });
    lista[i] = { ...lista[i], status: 'cancelado', canceladoEm: agora };
  } else {
    return NextResponse.json({ erro: 'Ação inválida.' }, { status: 400 });
  }

  const r = { ...atual, aditivos: lista, atualizadoEm: agora };
  await gravarRelatorio(r);
  return NextResponse.json(r);
}

export const POST = tratarErros(_POST);
