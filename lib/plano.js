// Situação de uma conta: em teste, ativa (paga), vencida ou suspensa.
// A conta da LigorioTec (sem registro de conta) está sempre ativa.
//   teste     → testeAte no futuro
//   ativa     → pagoAte no futuro, ou liberada sem prazo (situacao 'ativa' sem pagoAte)
//   vencida   → teste ou pagamento terminou: o sistema fica só para consulta
//   suspensa  → bloqueada por você no painel
const DIA = 86400000;

export function estadoConta(c, agora = Date.now()) {
  if (!c) return { situacao: 'ativa', dias: null, ate: null, pode: true };
  const fim = (iso) => (iso ? Date.parse(iso) : NaN);
  const restam = (t) => Math.max(0, Math.ceil((t - agora) / DIA));
  if (c.situacao === 'suspensa') return { situacao: 'suspensa', dias: 0, ate: null, pode: false };
  const pago = fim(c.pagoAte);
  if (pago > agora) return { situacao: 'ativa', dias: restam(pago), ate: c.pagoAte, pode: true };
  if (c.situacao === 'ativa' && !c.pagoAte) return { situacao: 'ativa', dias: null, ate: null, pode: true };
  const teste = fim(c.testeAte);
  if (c.situacao !== 'ativa' && teste > agora) return { situacao: 'teste', dias: restam(teste), ate: c.testeAte, pode: true };
  return { situacao: 'vencida', dias: 0, ate: c.pagoAte || c.testeAte || null, pode: false };
}

export const NOMES_SITUACAO = { teste: 'Em teste', ativa: 'Ativa', vencida: 'Vencida', suspensa: 'Suspensa' };

export const MSG_BLOQUEIO = {
  vencida: 'O período desta conta terminou: o sistema está só para consulta. Ative a assinatura para voltar a criar e editar.',
  suspensa: 'Esta conta está suspensa: o sistema está só para consulta. Fale com o suporte para reativar.',
};

// WhatsApp comercial da LigorioTec: ativação da assinatura (cobrança por PIX, combinada na conversa)
export const ZAP_COMERCIAL = '5541936186432';
export const linkAtivar = (empresa) =>
  `https://wa.me/${ZAP_COMERCIAL}?text=${encodeURIComponent(`Olá! Quero ativar a assinatura do sistema de ordens de serviço para a empresa ${empresa || ''}.`.replace(/\s+\./, '.'))}`;

// ---- Planos ----
// Essencial: 1 pessoa. Equipe: até 3 pessoas, mais R$ 19,90 por pessoa a mais. Anual: paga 10 meses e usa 12.
export const PLANOS = {
  essencial: { nome: 'Essencial', mensal: 39.9, pessoas: 1, para: 'Técnico sozinho' },
  equipe: { nome: 'Equipe', mensal: 79.9, pessoas: 3, extra: 19.9, para: 'Assistência com técnicos' },
};
export const MESES_ANUAL = 10;
export const planoDa = (c) => (c?.plano === 'equipe' ? 'equipe' : 'essencial');
// preço mensal de uma conta, pelo plano e pelo número de pessoas ativas
export function precoMensal(plano, pessoas = 1) {
  const p = PLANOS[plano] || PLANOS.essencial;
  return Math.round((p.mensal + Math.max(0, pessoas - p.pessoas) * (p.extra || 0)) * 100) / 100;
}
export const precoAnual = (plano, pessoas = 1) => Math.round(precoMensal(plano, pessoas) * MESES_ANUAL * 100) / 100;
// pode pôr mais uma pessoa? No teste, sim (para experimentar tudo); no Essencial pago, só o dono.
export function podeMaisPessoa(c, ativos, agora = Date.now()) {
  if (!c) return true; // conta da LigorioTec
  if (estadoConta(c, agora).situacao === 'teste') return true;
  return planoDa(c) === 'equipe' || ativos < PLANOS.essencial.pessoas;
}
export const linkPlano = (empresa, plano, anual) =>
  `https://wa.me/${ZAP_COMERCIAL}?text=${encodeURIComponent(`Olá! Quero assinar o plano ${PLANOS[plano]?.nome || 'Essencial'}${anual ? ' anual' : ' mensal'} do sistema de ordens de serviço para a empresa ${empresa || ''}.`.replace(/\s+\./, '.'))}`;

// ---- Indicação: quem indica um técnico que assina ganha 1 mês ----
export const DIAS_INDICACAO = 30;
export const codigoIndicacao = (contaId) => String(contaId || '').replace(/[^\w-]/g, '').slice(0, 24);
