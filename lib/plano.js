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
