import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { semLogin, sessaoAtual } from '@/lib/sessao';
import { contarTentativa } from '@/lib/store';
import { iaAtiva, organizarRelato } from '@/lib/ia';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// limite por conta, para o custo da IA não fugir do controle
const POR_DIA = 60;

// A tela pergunta se a IA está ligada (para mostrar ou não o botão)
async function _GET() {
  const negado = await semLogin();
  if (negado) return negado;
  return NextResponse.json({ ativa: iaAtiva() });
}

// body: { relato, categoria, equip } → campos do laudo organizados
async function _POST(req) {
  const negado = await semLogin();
  if (negado) return negado;
  if (!iaAtiva()) return NextResponse.json({ erro: 'A organização com IA ainda não está ligada neste sistema.' }, { status: 501 });
  const corpo = await req.json().catch(() => ({}));
  const relato = String(corpo?.relato || '').trim().slice(0, 6000);
  if (relato.length < 20) return NextResponse.json({ erro: 'Escreva ou dite um pouco mais sobre o atendimento (pelo menos uma ou duas frases).' }, { status: 400 });
  const s = await sessaoAtual();
  const n = await contarTentativa(`ia:${s.conta || 'x'}`, 86400).catch(() => 0);
  if (n > POR_DIA) return NextResponse.json({ erro: `Limite de ${POR_DIA} organizações por dia atingido. Amanhã libera de novo.` }, { status: 429 });
  try {
    const campos = await organizarRelato({
      relato,
      categoria: corpo?.categoria === 'servico' ? 'servico' : 'equipamento',
      equip: String(corpo?.equip || '').slice(0, 200),
    });
    return NextResponse.json({ campos });
  } catch (e) {
    console.error('IA organizar:', e.detalhe || e.message);
    return NextResponse.json({ erro: e.message || 'A IA não respondeu. Tente de novo.' }, { status: 502 });
  }
}

export const GET = tratarErros(_GET);
export const POST = tratarErros(_POST);
