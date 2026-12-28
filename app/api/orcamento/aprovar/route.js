import { NextResponse } from 'next/server';
import { relatorioPorToken, gravarRelatorio, contarTentativa } from '@/lib/store';
import { totalDoOrcamento, opcionaisDe } from '@/lib/format';
import { assinaturaLimpa } from '@/lib/seguranca';

export const dynamic = 'force-dynamic';

const ipDe = (req) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';

// O cliente aprova o orçamento da ordem de serviço pelo link (público, sem senha)
export async function POST(req) {
  const origem = req.headers.get('origin');
  if (origem && origem !== req.nextUrl.origin) {
    return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
  }
  const ip = ipDe(req);
  const n = await contarTentativa(`orcamento-aprovar:${ip}`, 3600).catch(() => 0);
  if (n > 20) return NextResponse.json({ erro: 'Muitas tentativas. Fale com a gente pelo WhatsApp.' }, { status: 429 });

  const { token, nome, assinatura: img, opcionais } = await req.json().catch(() => ({}));
  const r = await relatorioPorToken(String(token || ''));
  if (!r) return NextResponse.json({ erro: 'Link inválido.' }, { status: 404 });
  const quem = String(nome || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (quem.length < 3) return NextResponse.json({ erro: 'Digite o seu nome completo para aprovar.' }, { status: 400 });

  // já aprovado (ou o serviço já foi feito): mostra a aprovação que existe
  if (r.aprovacao && (r.status === 'aprovado' || r.status === 'concluido')) {
    return NextResponse.json({ aprovacao: { nome: r.aprovacao.nome, em: r.aprovacao.em } });
  }
  if (r.status !== 'aguardando') {
    return NextResponse.json({ erro: 'Este orçamento ainda não está liberado para aprovação. Fale com a gente pelo WhatsApp.' }, { status: 409 });
  }

  // assinatura com o dedo: opcional
  const assin = img ? assinaturaLimpa(img, quem) : null;
  if (img && !assin) return NextResponse.json({ erro: 'Não foi possível ler a assinatura. Limpe o quadro e assine de novo.' }, { status: 400 });

  // itens opcionais que o cliente marcou (só índices que existem)
  const validos = opcionaisDe(r).map((o) => o.i);
  const opcEscolha = [...new Set((Array.isArray(opcionais) ? opcionais : []).map(Number))].filter((i) => validos.includes(i));
  const comEscolha = { ...r, opcEscolha };

  const agora = new Date().toISOString();
  // fica registrado quem aprovou, quando, de onde e qual valor estava no orçamento
  const aprovacao = {
    nome: quem, em: agora, ip, navegador: String(req.headers.get('user-agent') || '').slice(0, 200),
    valor: totalDoOrcamento(comEscolha), pelo: 'link', opcionais: opcEscolha.length,
  };
  const { conta, ...doc } = r;
  const assinatura = assin ? { ...assin, em: agora, onde: 'link' } : doc.assinatura || null;
  await gravarRelatorio({ ...doc, opcEscolha, status: 'aprovado', aprovacao, assinatura, atualizadoEm: agora, historico: [...(doc.historico || []), { em: agora, por: quem, o: 'Aprovado pelo cliente no link' }].slice(-100) }, conta);
  return NextResponse.json({
    aprovacao: { nome: quem, em: agora },
    opcEscolha,
    assinatura: assinatura ? { img: assinatura.img, nome: assinatura.nome, em: assinatura.em } : null,
  });
}
