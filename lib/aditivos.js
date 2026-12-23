// Aditivo ao orçamento: valor a mais combinado DEPOIS que o cliente aprovou,
// e antes do pagamento. O cliente vê o valor e o motivo no link e confirma.
//   r.aditivos = [{ id, itens: [[descrição, valor]], motivo, status, criadoEm, criadoPor, resposta }]
//   status: 'pendente' (esperando o cliente) | 'aceito' | 'recusado' | 'cancelado'

export const subtotalAditivo = (a) => (a?.itens || []).reduce((s, i) => s + (Number(i?.[1]) || 0), 0);
export const aditivosAceitos = (r) => (r?.aditivos || []).filter((a) => a.status === 'aceito');
export const aditivoPendente = (r) => (r?.aditivos || []).find((a) => a.status === 'pendente') || null;
// o que entra no total da ordem: só o que o cliente confirmou
export const totalAditivos = (r) => aditivosAceitos(r).reduce((s, a) => s + subtotalAditivo(a), 0);

// Pode lançar aditivo: orçamento aprovado (ou serviço concluído) e pagamento ainda não registrado
export function motivoSemAditivo(r) {
  if (r?.pagamento?.em) return 'O pagamento desta ordem já foi registrado: não dá para lançar aditivo.';
  if (r?.status !== 'aprovado' && r?.status !== 'concluido') return 'O aditivo é para depois que o cliente aprova o orçamento.';
  if (aditivoPendente(r)) return 'Já existe um aditivo esperando a confirmação do cliente.';
  return '';
}

const MAX_ITENS = 20;
export const MAX_ADITIVOS = 20;

// Itens que vêm da tela: descrição e valor maior que zero
export function limparItensAditivo(lista) {
  const itens = [];
  for (const i of Array.isArray(lista) ? lista : []) {
    const desc = String((Array.isArray(i) ? i[0] : i?.desc) ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
    const bruto = Array.isArray(i) ? i[1] : i?.valor;
    const valor = Math.round(Number(String(bruto ?? '').replace(',', '.')) * 100) / 100;
    if (!desc && !(valor > 0)) continue;
    if (!desc) return { erro: 'Escreva a descrição de cada item do aditivo.' };
    if (!(valor > 0)) return { erro: `Informe o valor de "${desc}".` };
    itens.push([desc, valor]);
    if (itens.length >= MAX_ITENS) break;
  }
  if (!itens.length) return { erro: 'Inclua pelo menos um item com valor.' };
  return { itens };
}

export const novoIdAditivo = () =>
  Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5);

// Para a página do cliente: sem dados internos (quem lançou, endereço de internet)
export const aditivosParaCliente = (lista) =>
  (Array.isArray(lista) ? lista : [])
    .filter((a) => a.status !== 'cancelado')
    .map((a) => ({
      id: a.id, itens: a.itens, motivo: a.motivo || '', status: a.status, criadoEm: a.criadoEm,
      resposta: a.resposta ? { nome: a.resposta.nome, em: a.resposta.em, obs: a.resposta.obs || '' } : null,
    }));
