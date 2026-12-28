// Cobrança automática pelo Asaas: o cliente paga por PIX, cartão ou boleto e o sistema marca como pago sozinho.
// Cada empresa usa a própria conta Asaas (a chave da API fica guardada no servidor, nunca no navegador).
import { randomBytes } from 'node:crypto';

export const BASES = { producao: 'https://api.asaas.com/v3', sandbox: 'https://api-sandbox.asaas.com/v3' };
export const FORMA_ASAAS = { PIX: 'PIX', CREDIT_CARD: 'Cartão de crédito', DEBIT_CARD: 'Cartão de débito', BOLETO: 'Boleto', UNDEFINED: 'Outro' };
export const EVENTOS_PAGO = ['PAYMENT_RECEIVED', 'PAYMENT_CONFIRMED'];
export const novoTokenAviso = () => randomBytes(30).toString('base64url');

export class ErroAsaas extends Error {}

async function chamar(cfg, caminho, { metodo = 'GET', corpo } = {}) {
  const base = BASES[cfg?.ambiente] || BASES.producao;
  const res = await fetch(`${base}${caminho}`, {
    method: metodo,
    headers: { access_token: cfg.chave, 'content-type': 'application/json', 'user-agent': 'LigorioTec-OS' },
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = j?.errors?.[0]?.description || (res.status === 401 ? 'Chave da API do Asaas inválida (confira se é do mesmo ambiente: produção ou sandbox).' : `O Asaas respondeu com erro ${res.status}.`);
    throw new ErroAsaas(msg);
  }
  return j;
}

// confere a chave (lista 1 cliente) e cria o aviso de pagamento (webhook) apontando para o sistema
export async function conectar(cfg, url, email) {
  await chamar(cfg, '/customers?limit=1');
  const w = await chamar(cfg, '/webhooks', {
    metodo: 'POST',
    corpo: {
      name: 'Sistema de ordens de serviço', url, email, enabled: true, interrupted: false, apiVersion: 3,
      authToken: cfg.tokenAviso, sendType: 'SEQUENTIALLY', events: EVENTOS_PAGO,
    },
  });
  return w?.id || '';
}

export const desconectar = (cfg) => (cfg?.webhookId ? chamar(cfg, `/webhooks/${cfg.webhookId}`, { metodo: 'DELETE' }).catch(() => null) : null);

// cria o pagador e a cobrança; devolve { id, url } (a página onde o cliente escolhe PIX, cartão ou boleto)
export async function criarCobranca(cfg, { nome, documento, valor, descricao, referencia, vencimento }) {
  const cli = await chamar(cfg, '/customers', { metodo: 'POST', corpo: { name: nome, cpfCnpj: documento, notificationDisabled: true } });
  const p = await chamar(cfg, '/payments', {
    metodo: 'POST',
    corpo: { customer: cli.id, billingType: 'UNDEFINED', value: valor, dueDate: vencimento, description: descricao.slice(0, 500), externalReference: referencia },
  });
  return { id: p.id, url: p.invoiceUrl };
}

// CPF (11) ou CNPJ (14) com dígitos verificadores certos
export function documentoValido(d) {
  const n = String(d || '').replace(/\D/g, '');
  if (n.length === 11) {
    if (/^(\d)\1+$/.test(n)) return false;
    const dv = (k) => { let s = 0; for (let i = 0; i < k; i++) s += Number(n[i]) * (k + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
    return dv(9) === Number(n[9]) && dv(10) === Number(n[10]);
  }
  if (n.length === 14) {
    if (/^(\d)\1+$/.test(n)) return false;
    const dv = (k) => { const pesos = k === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; const s = pesos.reduce((a, p, i) => a + Number(n[i]) * p, 0); const r = s % 11; return r < 2 ? 0 : 11 - r; };
    return dv(12) === Number(n[12]) && dv(13) === Number(n[13]);
  }
  return false;
}
