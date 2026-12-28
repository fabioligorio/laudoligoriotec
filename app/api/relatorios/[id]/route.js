import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { lerRelatorio, gravarRelatorio, excluirRelatorio, usuariosDaConta, lerCatalogo, gravarCatalogo } from '@/lib/store';
import { baixaDaOrdem, aplicarEstoque } from '@/lib/catalogo';
import { STATUS } from '@/lib/status';
import { limparRelatorio, assinaturaLimpa } from '@/lib/seguranca';
import { limparPagamento, hojeBR } from '@/lib/pagamento';
import { valorSinal, pctSinal } from '@/lib/sinal';
import { semLogin, sessaoAtual } from '@/lib/sessao';

export const dynamic = 'force-dynamic';

const idValido = (id) => /^[\w-]{8,64}$/.test(id || '');

// Campos que o editor pode alterar (o resto é controlado pelo servidor)
const EDITAVEIS = [
  'tipo', 'categoria', 'servico', 'local', 'cliente', 'data', 'num', 'equip', 'comp', 'alim', 'icone', 'eqPhoto',
  'tecnico', 'site', 'zap', 'recl', 'proc', 'res', 'diag', 'concl', 'resultado',
  'tDef', 'defPhotos', 'tNew', 'pecas', 'pecaItem', 'itens', 'opcionais',
  'gar', 'garObs', 'garDias', 'manutMeses', 'serie', 'sinalPct', 'pag', 'prazo',
  'videos', 'msgCliente', 'notaFiscal',
];

async function _GET(_req, { params }) {
  params = await params;
  const negado = await semLogin();
  if (negado) return negado;
  if (!idValido(params.id)) return NextResponse.json({ erro: 'Id inválido.' }, { status: 400 });
  const r = await lerRelatorio(params.id);
  if (!r) return NextResponse.json({ erro: 'Ordem não encontrada.' }, { status: 404 });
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
  if (!atual) return NextResponse.json({ erro: 'Ordem não encontrada.' }, { status: 404 });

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
      return NextResponse.json({ erro: 'Esta ordem já foi concluída.' }, { status: 409 });
    }
    if (!status) {
      // Concluído continua travado, mas fotos/vídeos e a nota fiscal podem mudar
      Object.assign(r, limparRelatorio(relatorio, ['videos', 'msgCliente', 'notaFiscal', 'garDias', 'manutMeses', 'serie']));
    }
    // Com status (reabrir): muda só a situação, ignora os outros campos enviados
  } else if (atual.status === 'aprovado' && (!status || status === 'aprovado' || status === 'concluido')) {
    // aprovado pelo cliente: os valores ficam como ele aprovou. Valor a mais entra por aditivo
    // (o cliente confirma no link). Para refazer o orçamento, volte para rascunho ou aguardando.
    Object.assign(r, limparRelatorio(relatorio, EDITAVEIS.filter((k) => !['itens', 'pecas', 'pecaItem', 'opcionais'].includes(k))));
  } else {
    Object.assign(r, limparRelatorio(relatorio, EDITAVEIS));
  }

  // assinatura do cliente colhida na tela do técnico (vale também com a ordem concluída)
  if (corpo && 'assinatura' in corpo) {
    if (corpo.assinatura === null) {
      r.assinatura = null;
    } else {
      const a = assinaturaLimpa(corpo.assinatura?.img, corpo.assinatura?.nome);
      if (!a) return NextResponse.json({ erro: 'Assinatura inválida. Tente assinar de novo.' }, { status: 400 });
      if (a.nome.length < 3) return NextResponse.json({ erro: 'Digite o nome de quem assinou.' }, { status: 400 });
      const s = await sessaoAtual();
      r.assinatura = { ...a, em: agora, onde: 'sistema', colhidaPor: s.nome || '' };
    }
  }

  // recebimento: marcar como pago (data e forma) ou voltar a pendente (null)
  if (corpo && 'pagamento' in corpo) {
    if (corpo.pagamento === null) {
      r.pagamento = null;
    } else {
      const st = status || atual.status;
      if (st !== 'concluido' && st !== 'aprovado') {
        return NextResponse.json({ erro: 'Marque como recebido depois que o cliente aprovar ou o serviço for concluído.' }, { status: 409 });
      }
      const p = limparPagamento(corpo.pagamento, hojeBR());
      if (p.erro) return NextResponse.json({ erro: p.erro }, { status: 400 });
      const s = await sessaoAtual();
      r.pagamento = { ...p.pagamento, registradoEm: agora, por: s.nome || '' };
    }
  }

  // sinal (entrada): registrar que o cliente pagou o sinal, ou desfazer (null)
  if (corpo && 'sinalPago' in corpo) {
    if (corpo.sinalPago === null) {
      r.sinalPago = null;
    } else {
      const st = status || atual.status;
      if (!['aguardando', 'aprovado', 'concluido'].includes(st)) return NextResponse.json({ erro: 'Registre o sinal depois de mandar o orçamento ao cliente.' }, { status: 409 });
      if (!pctSinal(r)) return NextResponse.json({ erro: 'Esta ordem não tem sinal combinado.' }, { status: 409 });
      const p = limparPagamento(corpo.sinalPago, hojeBR());
      if (p.erro) return NextResponse.json({ erro: p.erro.replace('recebimento', 'sinal') }, { status: 400 });
      const s = await sessaoAtual();
      r.sinalPago = { ...p.pagamento, valor: valorSinal({ ...r, sinalPago: null }), registradoEm: agora, por: s.nome || '' };
    }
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
    // aprovado marcado aqui (o cliente avisou por telefone ou WhatsApp): registra quem marcou
    if (status === 'aprovado' && !atual.aprovacao) {
      const s = await sessaoAtual();
      r.aprovacao = { nome: String(r.cliente || '').trim(), em: agora, pelo: 'sistema', marcadoPor: s.nome || '' };
    }
    // voltou para antes da aprovação: o cliente pode aprovar de novo pelo link
    if (status === 'rascunho' || status === 'aguardando') {
      r.aprovacao = null;
      r.opcEscolha = []; // o cliente escolhe os opcionais de novo quando aprovar
      // voltou para o orçamento: aditivo que o cliente ainda não respondeu deixa de valer
      if (Array.isArray(r.aditivos)) r.aditivos = r.aditivos.map((a) => (a.status === 'pendente' ? { ...a, status: 'cancelado', canceladoEm: agora } : a));
    }
  }

  // histórico: quem mudou a situação ou o dinheiro desta ordem, e quando (fica só para a empresa)
  {
    const quem = (await sessaoAtual())?.nome || '';
    const ev = [];
    if (status && status !== atual.status) ev.push(`Situação: ${STATUS[atual.status]?.rotulo || atual.status} → ${STATUS[status]?.rotulo || status}`);
    if (corpo && 'pagamento' in corpo) ev.push(corpo.pagamento === null ? 'Pagamento desfeito' : `Pagamento registrado (${r.pagamento?.forma || ''})`);
    if (corpo && 'sinalPago' in corpo) ev.push(corpo.sinalPago === null ? 'Sinal desfeito' : `Sinal registrado (${r.sinalPago?.forma || ''})`);
    if (corpo && 'assinatura' in corpo) ev.push(corpo.assinatura === null ? 'Assinatura removida' : 'Assinatura colhida no sistema');
    if (typeof corpo?.atendeId === 'string' && corpo.atendeId !== (atual.atendeId || '')) ev.push('Responsável trocado');
    if (ev.length) r.historico = [...(atual.historico || []), ...ev.map((o) => ({ em: agora, por: quem, o }))].slice(-100);
  }

  // estoque: concluir dá baixa nas peças do catálogo; reabrir devolve o que foi baixado
  let mov = null;
  if (status === 'concluido' && atual.status !== 'concluido') {
    const cat = await lerCatalogo().catch(() => null);
    const baixa = cat ? baixaDaOrdem(r, cat) : [];
    if (baixa.length) { mov = { cat, baixa, sinal: -1 }; r.baixaEstoque = baixa; }
  } else if (atual.status === 'concluido' && status && status !== 'concluido' && (atual.baixaEstoque || []).length) {
    const cat = await lerCatalogo().catch(() => null);
    if (cat) { mov = { cat, baixa: atual.baixaEstoque, sinal: 1 }; r.baixaEstoque = []; }
  }

  try {
    await gravarRelatorio(r);
    if (mov) await gravarCatalogo(aplicarEstoque(mov.cat, mov.baixa, mov.sinal)).catch(() => {});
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
    return NextResponse.json({ erro: 'Ordens concluídas não podem ser excluídas.' }, { status: 409 });
  }
  await excluirRelatorio(params.id);
  return NextResponse.json({ ok: true });
}

export const GET = tratarErros(_GET);
export const PUT = tratarErros(_PUT);
export const DELETE = tratarErros(_DELETE);
