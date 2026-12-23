import { NextResponse } from 'next/server';
import { relatorioPorToken, gravarRelatorio, contarTentativa } from '@/lib/store';
import { aditivosParaCliente } from '@/lib/aditivos';

export const dynamic = 'force-dynamic';

const ipDe = (req) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';

// O cliente confirma (ou recusa) um aditivo ao orçamento pelo link (público, sem senha)
// body: { token, id, acao: 'aceitar' | 'recusar', nome, obs? }
export async function POST(req) {
  const origem = req.headers.get('origin');
  if (origem && origem !== req.nextUrl.origin) {
    return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
  }
  const ip = ipDe(req);
  const n = await contarTentativa(`orcamento-aditivo:${ip}`, 3600).catch(() => 0);
  if (n > 20) return NextResponse.json({ erro: 'Muitas tentativas. Fale com a gente pelo WhatsApp.' }, { status: 429 });

  const { token, id, acao, nome, obs } = await req.json().catch(() => ({}));
  const r = await relatorioPorToken(String(token || ''));
  if (!r) return NextResponse.json({ erro: 'Link inválido.' }, { status: 404 });
  const lista = Array.isArray(r.aditivos) ? [...r.aditivos] : [];
  const i = lista.findIndex((a) => a.id === id);
  if (i < 0 || lista[i].status === 'cancelado') return NextResponse.json({ erro: 'Este aditivo não está mais disponível.' }, { status: 404 });

  // já respondido: devolve a resposta que existe
  if (lista[i].status !== 'pendente') {
    return NextResponse.json({ aditivos: aditivosParaCliente(lista) });
  }
  if (acao !== 'aceitar' && acao !== 'recusar') return NextResponse.json({ erro: 'Resposta inválida.' }, { status: 400 });
  const quem = String(nome || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (quem.length < 3) return NextResponse.json({ erro: 'Digite o seu nome completo.' }, { status: 400 });
  if (r.pagamento?.em) return NextResponse.json({ erro: 'O pagamento desta ordem já foi registrado. Fale com a gente pelo WhatsApp.' }, { status: 409 });

  const agora = new Date().toISOString();
  lista[i] = {
    ...lista[i],
    status: acao === 'aceitar' ? 'aceito' : 'recusado',
    resposta: {
      nome: quem, em: agora, ip, navegador: String(req.headers.get('user-agent') || '').slice(0, 200),
      ...(String(obs || '').trim() ? { obs: String(obs).trim().slice(0, 1000) } : {}),
    },
  };
  const { conta, ...doc } = r;
  await gravarRelatorio({ ...doc, aditivos: lista, atualizadoEm: agora }, conta);
  return NextResponse.json({ aditivos: aditivosParaCliente(lista) });
}
