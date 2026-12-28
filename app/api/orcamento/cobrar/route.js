import { NextResponse } from 'next/server';
import { relatorioPorToken, gravarRelatorio, lerCobranca, contarTentativa } from '@/lib/store';
import { criarCobranca, documentoValido, ErroAsaas } from '@/lib/asaas';
import { valorSinal, restante, sinalPendente, pctSinal } from '@/lib/sinal';
import { numero, tituloDe } from '@/lib/format';
import { hojeBR } from '@/lib/pagamento';

export const dynamic = 'force-dynamic';

const ipDe = (req) => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';

// O cliente pede para pagar pelo link (público): cria a cobrança no Asaas da empresa e devolve a página de pagamento
// body: { token, qual: 'sinal' | 'total', documento }
export async function POST(req) {
  const origem = req.headers.get('origin');
  if (origem && origem !== req.nextUrl.origin) return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
  const n = await contarTentativa(`cobrar:${ipDe(req)}`, 3600).catch(() => 0);
  if (n > 15) return NextResponse.json({ erro: 'Muitas tentativas. Fale com a gente pelo WhatsApp.' }, { status: 429 });

  const { token, qual, documento } = await req.json().catch(() => ({}));
  const r = await relatorioPorToken(String(token || ''));
  if (!r) return NextResponse.json({ erro: 'Link inválido.' }, { status: 404 });
  const cfg = await lerCobranca(r.conta).catch(() => null);
  if (!cfg?.ativo) return NextResponse.json({ erro: 'O pagamento online não está ligado. Use o PIX abaixo.' }, { status: 409 });
  if (r.pagamento?.em) return NextResponse.json({ erro: 'Este serviço já está pago. Obrigado!' }, { status: 409 });

  const tipo = qual === 'sinal' ? 'sinal' : 'total';
  let valor;
  if (tipo === 'sinal') {
    if (r.status !== 'aprovado' || !sinalPendente(r)) return NextResponse.json({ erro: 'Não há sinal a pagar agora.' }, { status: 409 });
    valor = valorSinal(r);
  } else {
    if (!['aprovado', 'concluido'].includes(r.status)) return NextResponse.json({ erro: 'Aprove o orçamento antes de pagar.' }, { status: 409 });
    if (pctSinal(r) && !r.sinalPago?.em && r.status === 'aprovado') return NextResponse.json({ erro: 'Primeiro o sinal; o restante fica para o fim do serviço.' }, { status: 409 });
    valor = restante(r);
  }
  if (!(valor >= 5)) return NextResponse.json({ erro: 'O valor é baixo demais para pagamento online. Use o PIX abaixo.' }, { status: 409 });
  const doc = String(documento || '').replace(/\D/g, '');
  if (!documentoValido(doc)) return NextResponse.json({ erro: 'Confira o CPF ou CNPJ: ele é pedido pelo banco para gerar a cobrança.' }, { status: 400 });

  // a mesma cobrança aberta (mesmo valor, criada há menos de 3 dias) é reaproveitada
  const tres = Date.now() - 3 * 86400000;
  const aberta = (r.cobrancas || []).find((c) => c.qual === tipo && c.valor === valor && !c.pagaEm && Date.parse(c.em) > tres);
  if (aberta?.url) return NextResponse.json({ url: aberta.url });

  const venc = new Date(Date.parse(`${hojeBR()}T12:00:00Z`) + 3 * 86400000).toISOString().slice(0, 10);
  try {
    const c = await criarCobranca(cfg, {
      nome: String(r.cliente || 'Cliente').slice(0, 100), documento: doc, valor,
      descricao: `${tipo === 'sinal' ? 'Sinal da ' : ''}ordem de serviço nº ${numero(r)}: ${tituloDe(r) || 'serviço'}`,
      referencia: `${r.id}:${tipo}`, vencimento: venc,
    });
    const { conta, ...semConta } = r;
    await gravarRelatorio({ ...semConta, cobrancas: [...(r.cobrancas || []), { id: c.id, qual: tipo, valor, url: c.url, em: new Date().toISOString() }].slice(-20) }, conta);
    return NextResponse.json({ url: c.url });
  } catch (e) {
    console.error('asaas cobrar', e.message);
    return NextResponse.json({ erro: e instanceof ErroAsaas ? `Não deu para gerar a cobrança: ${e.message}` : 'Não deu para gerar a cobrança agora. Use o PIX abaixo.' }, { status: 502 });
  }
}
