import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { lerRelatorio, gravarRelatorio, lerCobranca } from '@/lib/store';
import { EVENTOS_PAGO, FORMA_ASAAS } from '@/lib/asaas';

export const dynamic = 'force-dynamic';

const ok = () => NextResponse.json({ ok: true }); // sempre 200 para eventos que não interessam: o Asaas para a fila quando recebe erro
const iguais = (a, b) => { const x = Buffer.from(String(a || '')); const y = Buffer.from(String(b || '')); return x.length === y.length && timingSafeEqual(x, y); };

// Aviso de pagamento do Asaas: marca o sinal ou o pagamento da ordem como recebido
export async function POST(req) {
  const conta = String(req.nextUrl.searchParams.get('c') || '').slice(0, 40);
  if (!/^[\w-]{3,40}$/.test(conta)) return NextResponse.json({ erro: 'Conta inválida.' }, { status: 400 });
  const cfg = await lerCobranca(conta).catch(() => null);
  if (!cfg?.ativo || !iguais(req.headers.get('asaas-access-token'), cfg.tokenAviso)) return NextResponse.json({ erro: 'Não autorizado.' }, { status: 401 });

  const ev = await req.json().catch(() => ({}));
  if (!EVENTOS_PAGO.includes(ev?.event)) return ok();
  const p = ev.payment || {};
  const [id, qual] = String(p.externalReference || '').split(':');
  if (!/^[\w-]{8,64}$/.test(id || '')) return ok();
  const r = await lerRelatorio(id, conta).catch(() => null);
  if (!r) return ok();
  const cob = (r.cobrancas || []).find((c) => c.id === p.id);
  if (!cob || cob.pagaEm) return ok(); // só cobranças criadas pelo sistema, uma vez cada

  const agora = new Date().toISOString();
  const em = /^\d{4}-\d{2}-\d{2}$/.test(p.paymentDate || p.confirmedDate || '') ? (p.paymentDate || p.confirmedDate) : agora.slice(0, 10);
  const forma = FORMA_ASAAS[p.billingType] || 'Outro';
  const valor = Number(p.value) || cob.valor;
  const novo = { ...r, atualizadoEm: agora, cobrancas: r.cobrancas.map((c) => (c.id === p.id ? { ...c, pagaEm: agora } : c)) };
  if (qual === 'sinal') {
    if (!r.sinalPago?.em) novo.sinalPago = { em, forma, valor, registradoEm: agora, por: 'Asaas (automático)' };
  } else if (!r.pagamento?.em) {
    novo.pagamento = { em, forma, registradoEm: agora, por: 'Asaas (automático)' };
  }
  novo.historico = [...(r.historico || []), { em: agora, por: 'Asaas', o: `${qual === 'sinal' ? 'Sinal' : 'Pagamento'} recebido online (${forma}, R$ ${valor.toFixed(2).replace('.', ',')})` }].slice(-100);
  await gravarRelatorio(novo, conta);
  return ok();
}
