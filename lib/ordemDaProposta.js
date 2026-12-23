// Proposta aprovada vira ordem de serviço, pronta para executar e cobrar.
// Usado quando o cliente aceita a proposta no link e pelo botão "Gerar ordem de serviço".
import { lerRelatorio, gravarRelatorio, lerModelo, proximoNumeroOS, gravarProposta } from './store';
import { empresaDaConta, empresaAtual } from './empresaServidor';
import { novoRelatorio } from './defaults';
import { numeroProposta, subtotal, totalProposta } from './propostas';

const fmtQtd = (q) => String(Number(q) || 1).replace('.', ',');

export function montarOrdem(p, modelo, empresa) {
  const r = novoRelatorio({ ...(modelo || {}), tecnico: modelo?.tecnico || empresa?.responsavel || '' }, 'laudo', 'servico');
  const itens = (p.itens || []).filter((i) => String(i.desc || '').trim());
  const comValor = itens.filter((i) => subtotal(i) > 0);
  const num = numeroProposta(p);
  const ct = p.aprovacao?.contratante;

  r.cliente = String(ct?.razao || p.cliente || '').slice(0, 300);
  r.servico = String(p.titulo || p.objeto || 'Serviço da proposta').slice(0, 300);
  r.local = String(ct?.endereco || '').slice(0, 300);
  r.recl = [`Serviço contratado pela proposta comercial ${num}.`, p.objeto, p.resumo].filter((t) => String(t || '').trim()).join('\n').slice(0, 5000);
  // o que vai ser feito: os itens da proposta, para o técnico conferir na execução
  r.proc = itens.map((i) => `${fmtQtd(i.qtd)} × ${i.desc}${subtotal(i) > 0 ? '' : ' (sem valor nesta ordem)'}`).join('\n').slice(0, 5000);
  r.itens = comValor.length
    ? comValor.map((i) => [Number(i.qtd) > 1 ? `${i.desc} (${fmtQtd(i.qtd)} ×)` : i.desc, Math.round(subtotal(i) * 100) / 100])
    : [['', '']];
  r.pag = (p.condicoes || []).find((c) => /pagamento/i.test(c?.[0] || ''))?.[1] || r.pag;
  r.prazo = (p.condicoes || []).find((c) => /prazo/i.test(c?.[0] || ''))?.[1] || r.prazo;
  if (p.clienteId) r.clienteId = p.clienteId;
  r.propostaId = p.id;
  r.propostaNum = num;
  // já aprovada: o cliente aceitou a proposta, falta executar
  r.status = 'aprovado';
  r.aprovacao = {
    nome: p.aprovacao?.nome || r.cliente, em: p.aprovacao?.em || new Date().toISOString(),
    pelo: 'proposta', proposta: num, valor: totalProposta(p),
  };
  return r;
}

// Cria a ordem (uma só por proposta) e liga as duas. Devolve a ordem.
export async function gerarOrdemDaProposta(p, conta) {
  if (p.ordemId) {
    const ja = await lerRelatorio(p.ordemId, conta).catch(() => null);
    if (ja) return { ordem: ja, proposta: p, nova: false };
  }
  const [m, e] = await Promise.all([lerModelo(conta), conta ? empresaDaConta(conta) : empresaAtual()]);
  const r = montarOrdem(p, m, e);
  if (p.atendeId) r.atendeId = p.atendeId;
  r.seq = await proximoNumeroOS(conta);
  await gravarRelatorio(r, conta);
  const { conta: _c, ...doc } = p;
  const proposta = { ...doc, ordemId: r.id, atualizadoEm: new Date().toISOString() };
  await gravarProposta(proposta, conta);
  return { ordem: r, proposta, nova: true };
}
