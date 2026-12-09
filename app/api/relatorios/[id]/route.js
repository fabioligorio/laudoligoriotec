import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { lerRelatorio, gravarRelatorio, excluirRelatorio, usuariosDaConta } from '@/lib/store';
import { STATUS } from '@/lib/status';
import { limparRelatorio } from '@/lib/seguranca';
import { semLogin, sessaoAtual } from '@/lib/sessao';

export const dynamic = 'force-dynamic';

const idValido = (id) => /^[\w-]{8,64}$/.test(id || '');

// Campos que o editor pode alterar (o resto é controlado pelo servidor)
const EDITAVEIS = [
  'tipo', 'categoria', 'servico', 'local', 'cliente', 'data', 'num', 'equip', 'comp', 'alim', 'icone', 'eqPhoto',
  'tecnico', 'site', 'zap', 'recl', 'proc', 'res', 'diag', 'concl', 'resultado',
  'tDef', 'defPhotos', 'tNew', 'pecas', 'pecaItem', 'itens',
  'gar', 'garObs', 'pag', 'prazo',
  'videos', 'msgCliente', 'notaFiscal',
];

async function _GET(_req, { params }) {
  params = await params;
  const negado = await semLogin();
  if (negado) return negado;
  if (!idValido(params.id)) return NextResponse.json({ erro: 'Id inválido.' }, { status: 400 });
  const r = await lerRelatorio(params.id);
  if (!r) return NextResponse.json({ erro: 'Relatório não encontrado.' }, { status: 404 });
  return NextResponse.json(r);
}

// body: { relatorio?: {...}, status?: 'rascunho' | 'aguardando' | 'concluido' }
// - Sem status: só salva os campos.
// - Com status: salva os campos e muda a situação.
// - Concluído fica travado; para editar, envie status 'rascunho' ou 'aguardando' (reabrir).
async function _PUT(req, { params }) {
  params = await params;
  const negado = await semLogin();
  if (negado) return negado;
  if (!idValido(params.id)) return NextResponse.json({ erro: 'Id inválido.' }, { status: 400 });
  const atual = await lerRelatorio(params.id);
  if (!atual) return NextResponse.json({ erro: 'Relatório não encontrado.' }, { status: 404 });

  const corpo = await req.json().catch(() => ({}));
  const relatorio = corpo?.relatorio && typeof corpo.relatorio === 'object' ? corpo.relatorio : {};
  const status = corpo?.status;
  if (status !== undefined && !STATUS[status]) {
    return NextResponse.json({ erro: 'Situação inválida.' }, { status: 400 });
  }
  const agora = new Date().toISOString();
  const r = { ...atual, atualizadoEm: agora };

  if (atual.status === 'concluido') {
    if (status === 'concluido') {
      return NextResponse.json({ erro: 'Este relatório já foi concluído.' }, { status: 409 });
    }
    if (!status) {
      // Concluído continua travado, mas fotos/vídeos e a nota fiscal podem mudar
      Object.assign(r, limparRelatorio(relatorio, ['videos', 'msgCliente', 'notaFiscal']));
    }
    // Com status (reabrir): muda só a situação, ignora os outros campos enviados
  } else {
    Object.assign(r, limparRelatorio(relatorio, EDITAVEIS));
  }

  // quem atende a ordem: só o dono muda, e só para alguém ativo da própria conta
  if (typeof corpo?.atendeId === 'string' && corpo.atendeId !== (atual.atendeId || '')) {
    const s = await sessaoAtual();
    if (s.papel !== 'dono') return NextResponse.json({ erro: 'Só o dono escolhe quem atende a ordem.' }, { status: 403 });
    const pessoas = await usuariosDaConta(s.conta);
    const ok = corpo.atendeId === '' || (s.admin && corpo.atendeId === 'admin') || pessoas.some((p) => p.id === corpo.atendeId && p.ativo !== false);
    if (!ok) return NextResponse.json({ erro: 'Pessoa não encontrada na equipe.' }, { status: 400 });
    r.atendeId = corpo.atendeId;
  }

  if (status) {
    if (status !== 'rascunho' && !String(r.cliente || '').trim()) {
      return NextResponse.json(
        { erro: 'Preencha o nome do cliente antes de mudar a situação.' },
        { status: 422 }
      );
    }
    r.status = status;
    r.concluidoEm = status === 'concluido' ? agora : null;
    if (status === 'aguardando' && atual.status !== 'aguardando') r.enviadoEm = agora;
  }

  try {
    await gravarRelatorio(r);
  } catch (e) {
    if (e?.status === 402) throw e; // conta bloqueada: resposta clara (tratarErros)
    return NextResponse.json({ erro: e.message || 'Falha ao salvar.' }, { status: 500 });
  }
  return NextResponse.json(r);
}

async function _DELETE(_req, { params }) {
  params = await params;
  const negado = await semLogin();
  if (negado) return negado;
  if (!idValido(params.id)) return NextResponse.json({ erro: 'Id inválido.' }, { status: 400 });
  const atual = await lerRelatorio(params.id);
  if (!atual) return NextResponse.json({ ok: true });
  if (atual.status === 'concluido') {
    return NextResponse.json({ erro: 'Relatórios concluídos não podem ser excluídos.' }, { status: 409 });
  }
  await excluirRelatorio(params.id);
  return NextResponse.json({ ok: true });
}

export const GET = tratarErros(_GET);
export const PUT = tratarErros(_PUT);
export const DELETE = tratarErros(_DELETE);
