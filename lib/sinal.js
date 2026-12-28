// Sinal (entrada): parte do valor paga antes do serviço, por exemplo para comprar a peça.
// r.sinalPct = porcentagem combinada (0 = sem sinal); r.sinalPago = { em, forma, valor } quando o cliente pagou.
import { totalDoOrcamento, brl } from './format';

export const OPCOES_SINAL = [0, 20, 30, 40, 50, 60, 70, 100];
export const pctSinal = (r) => (OPCOES_SINAL.includes(Number(r?.sinalPct)) ? Number(r.sinalPct) : 0);

// valor do sinal: o que foi pago, ou a porcentagem do total de agora (arredondado a centavos)
export function valorSinal(r) {
  if (r?.sinalPago?.em) return Number(r.sinalPago.valor) || 0;
  const p = pctSinal(r);
  return p ? Math.round(totalDoOrcamento(r) * p) / 100 : 0;
}
export const sinalPendente = (r) => pctSinal(r) > 0 && !r?.sinalPago?.em && !r?.pagamento?.em && valorSinal(r) > 0;
// o que falta receber depois do sinal
export const restante = (r) => Math.max(0, Math.round((totalDoOrcamento(r) - (r?.sinalPago?.em ? Number(r.sinalPago.valor) || 0 : 0)) * 100) / 100);
export const textoSinal = (r) => (pctSinal(r) ? `Sinal de ${pctSinal(r)}% (R$ ${brl(valorSinal(r))}) para começar o serviço.` : '');
