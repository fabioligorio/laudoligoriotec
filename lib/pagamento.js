// Recebimento de uma ordem de serviço: se o cliente já pagou, quando e como.
export const FORMAS = ['PIX', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito', 'Transferência', 'Boleto', 'Outro'];

// Ordens que geram dinheiro a receber: aprovadas (serviço a fazer) e concluídas
export const cobravel = (r) => r?.status === 'concluido' || r?.status === 'aprovado';
export const pago = (r) => !!r?.pagamento?.em;

const diaValido = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !isNaN(new Date(`${d}T12:00:00`));

// O que vem da tela: data do recebimento (não pode ser no futuro), forma e observação curta
export function limparPagamento(p, hoje) {
  if (!p || typeof p !== 'object') return { erro: 'Pagamento inválido.' };
  const em = String(p.em || '').slice(0, 10);
  if (!diaValido(em)) return { erro: 'Informe a data em que recebeu.' };
  if (em > hoje) return { erro: 'A data do recebimento não pode ser no futuro.' };
  const forma = FORMAS.includes(p.forma) ? p.forma : 'Outro';
  const obs = String(p.obs ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
  return { pagamento: { em, forma, ...(obs ? { obs } : {}) } };
}

// dia de hoje no fuso de Brasília (o servidor roda em UTC)
export function hojeBR(agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
}
