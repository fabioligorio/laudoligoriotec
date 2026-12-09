import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { lerRelatorio, gravarRelatorio, lerProposta, gravarProposta } from '@/lib/store';
import { semLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';

const idValido = (id) => /^[\w-]{8,64}$/.test(id || '');
const FONTES = {
  laudo: { ler: lerRelatorio, gravar: gravarRelatorio, nome: 'Relatório' },
  proposta: { ler: lerProposta, gravar: gravarProposta, nome: 'Proposta' },
};

// Data (AAAA-MM-DD) daqui a N dias, no horário de Brasília
function daquiA(dias) {
  const d = new Date(Date.now() + dias * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
}

// Adia um rascunho parado: ele sai do alerta "Parado" da página inicial até a data.
// Não muda o rascunho em si nem o "atualizado em". dias: 0 cancela o adiamento.
// body: { tipo: 'laudo' | 'proposta', id, dias }
async function _POST(req) {
  const negado = await semLogin();
  if (negado) return negado;
  const { tipo, id, dias } = (await req.json().catch(() => ({}))) || {};
  const f = FONTES[tipo];
  if (!f) return NextResponse.json({ erro: 'Tipo inválido.' }, { status: 400 });
  if (!idValido(id)) return NextResponse.json({ erro: 'Id inválido.' }, { status: 400 });
  const n = Math.round(Number(dias));
  if (!Number.isFinite(n) || n < 0 || n > 90) return NextResponse.json({ erro: 'Prazo inválido.' }, { status: 400 });
  const item = await f.ler(id);
  if (!item) return NextResponse.json({ erro: `${f.nome} não encontrado.` }, { status: 404 });
  if (item.status !== 'rascunho') return NextResponse.json({ erro: 'Só rascunhos podem ser adiados.' }, { status: 409 });
  const adiadoAte = n ? daquiA(n) : null;
  try {
    await f.gravar({ ...item, adiadoAte });
  } catch (e) {
    if (e?.status === 402) throw e; // conta bloqueada: resposta clara (tratarErros)
    return NextResponse.json({ erro: e.message || 'Falha ao salvar.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, adiadoAte });
}

export const POST = tratarErros(_POST);
