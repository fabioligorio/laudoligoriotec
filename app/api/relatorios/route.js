import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { listarRelatorios, lerRelatorio, gravarRelatorio, lerModelo, lerVisita, gravarVisita, proximoNumeroOS } from '@/lib/store';
import { novoRelatorio, relatorioExemplo, hojeISO } from '@/lib/defaults';
import { semLogin, sessaoAtual } from '@/lib/sessao';
import { empresaAtual } from '@/lib/empresaServidor';
import { SERVICO_GERAL } from '@/lib/visitas';

export const dynamic = 'force-dynamic';

async function _GET() {
  const negado = await semLogin();
  if (negado) return negado;
  return NextResponse.json(await listarRelatorios());
}

// Cria um relatório: em branco (a partir do modelo), duplicado de outro, ou o exemplo.
async function _POST(req) {
  const negado = await semLogin();
  if (negado) return negado;
  const body = await req.json().catch(() => ({}));
  // quem cria a ordem é quem atende (o dono pode passar para outra pessoa depois)
  const { usuario } = await sessaoAtual();
  try {
    let r;
    if (body.exemplo) {
      r = relatorioExemplo();
    } else if (body.duplicarDe) {
      const origem = await lerRelatorio(body.duplicarDe);
      if (!origem) return NextResponse.json({ erro: 'Ordem de origem não encontrada.' }, { status: 404 });
      const agora = new Date().toISOString();
      r = {
        ...structuredClone(origem),
        id: crypto.randomUUID(),
        status: 'rascunho',
        num: '',
        data: hojeISO(),
        criadoEm: agora,
        atualizadoEm: agora,
        concluidoEm: null,
        compartilhar: null,
        videos: [],
        msgCliente: '',
        notaFiscal: null,
        aprovacao: null,
        assinatura: null,
        pagamento: null,
        aditivos: [],
        propostaId: null,
        propostaNum: '',
        opcEscolha: [],
        sinalPago: null,
        historico: [],
        baixaEstoque: [],
        manutAvisadaEm: null,
        lembradoEm: null,
        enviadoEm: null,
      };
    } else {
      const [m, e] = await Promise.all([lerModelo(), empresaAtual()]);
      // sem técnico no modelo, entra o responsável da empresa
      r = novoRelatorio({ ...(m || {}), tecnico: m?.tecnico || e.responsavel }, body.venda ? 'orcamento' : body.tipo, body.venda ? 'servico' : body.categoria);
      // venda de balcão: só peças e produtos, sem laudo nem serviços do modelo
      if (body.venda) {
        Object.assign(r, { venda: true, servico: 'Venda de balcão', itens: [['', '']], pecaItem: true, tNew: 'Produtos', gar: m?.gar || '', garObs: m?.garObs || '', pag: m?.pag || '', prazo: 'Entrega imediata.' });
      }
      // a partir de uma solicitação de visita: já traz o cliente, o equipamento (ou serviço), o local e o problema
      if (body.deVisita) {
        const v = await lerVisita(body.deVisita);
        if (v) {
          r.cliente = v.nome || '';
          const generico = v.equipamento === 'Outro' || v.equipamento === SERVICO_GERAL;
          if (r.categoria === 'servico') r.servico = generico ? '' : v.equipamento || '';
          else r.equip = [generico ? '' : v.equipamento, v.marca].filter(Boolean).join(' ');
          r.local = [v.endereco, v.bairro, v.cidade].filter(Boolean).join(', ');
          r.recl = v.problema || '';
          r.visitaId = v.id;
          r.atendeId = usuario;
          r.seq = await proximoNumeroOS();
          if (v.clienteId) r.clienteId = v.clienteId;
          await gravarRelatorio(r);
          await gravarVisita({ ...v, relatorioId: r.id, status: v.status === 'nova' ? 'agendada' : v.status, atualizadoEm: new Date().toISOString() });
          return NextResponse.json(r, { status: 201 });
        }
      }
    }
    r.atendeId = usuario;
    r.seq = await proximoNumeroOS(); // número sequencial da empresa
    await gravarRelatorio(r);
    return NextResponse.json(r, { status: 201 });
  } catch (e) {
    if (e?.status === 402) throw e; // conta bloqueada: resposta clara (tratarErros)
    return NextResponse.json({ erro: e.message || 'Não foi possível criar a ordem.' }, { status: 500 });
  }
}

export const GET = tratarErros(_GET);
export const POST = tratarErros(_POST);
