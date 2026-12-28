import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { lerRelatorio, gravarRelatorio, lerProposta, gravarProposta } from '@/lib/store';
import { semLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';

const idValido = (id) => /^[\w-]{8,64}$/.test(id || '');

// Laudo aguardando ou proposta enviada: os dois únicos itens que podem ser lembrados
const FONTES = {
  laudo: { ler: lerRelatorio, gravar: gravarRelatorio, status: 'aguardando', nome: 'Ordem', fora: 'Este orçamento não está aguardando o cliente.' },
  proposta: { ler: lerProposta, gravar: gravarProposta, status: 'enviada', nome: 'Proposta', fora: 'Esta proposta não está com o cliente.' },
  // manutenção programada: o cliente foi chamado para a próxima manutenção (ordem concluída)
  manutencao: { ler: lerRelatorio, gravar: gravarRelatorio, status: 'concluido', nome: 'Ordem', fora: 'Esta ordem não está concluída.', campo: 'manutAvisadaEm' },
};

async function carregar(req) {
  const negado = await semLogin();
  if (negado) return { erro: negado };
  const { tipo, id } = (await req.json().catch(() => ({}))) || {};
  const f = FONTES[tipo];
  if (!f) return { erro: NextResponse.json({ erro: 'Tipo inválido.' }, { status: 400 }) };
  if (!idValido(id)) return { erro: NextResponse.json({ erro: 'Id inválido.' }, { status: 400 }) };
  const item = await f.ler(id);
  if (!item) return { erro: NextResponse.json({ erro: `${f.nome} não encontrado.` }, { status: 404 }) };
  if (item.status !== f.status) return { erro: NextResponse.json({ erro: f.fora }, { status: 409 }) };
  return { f, item };
}

// Registra que o cliente foi lembrado pelo WhatsApp (botão da página inicial).
// Grava só a data do lembrete (e a anterior, para poder desfazer): não muda a situação nem o "atualizado em".
// body: { tipo: 'laudo' | 'proposta', id }
async function _POST(req) {
  const { erro, f, item } = await carregar(req);
  if (erro) return erro;
  const agora = new Date().toISOString();
  try {
    const c = f.campo || 'lembradoEm';
    const ant = f.campo ? 'manutAvisadaAnterior' : 'lembradoAnterior';
    await f.gravar({ ...item, [c]: agora, [ant]: item[c] || null });
  } catch (e) {
    if (e?.status === 402) throw e; // conta bloqueada: resposta clara (tratarErros)
    return NextResponse.json({ erro: e.message || 'Falha ao salvar.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, lembradoEm: agora });
}

// Desfaz o último lembrete (você abriu o WhatsApp mas não enviou): volta a data anterior
async function _DELETE(req) {
  const { erro, f, item } = await carregar(req);
  if (erro) return erro;
  const c = f.campo || 'lembradoEm';
  const ant = f.campo ? 'manutAvisadaAnterior' : 'lembradoAnterior';
  const anterior = item[ant] || null;
  try {
    await f.gravar({ ...item, [c]: anterior, [ant]: null });
  } catch (e) {
    if (e?.status === 402) throw e; // conta bloqueada: resposta clara (tratarErros)
    return NextResponse.json({ erro: e.message || 'Falha ao salvar.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, lembradoEm: anterior });
}

export const POST = tratarErros(_POST);
export const DELETE = tratarErros(_DELETE);
