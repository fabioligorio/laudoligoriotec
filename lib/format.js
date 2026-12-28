import { totalAditivos } from './aditivos';

export const brl = (n) =>
  (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fdate = (d) => {
  if (!d) return '';
  const [y, m, dd] = String(d).split('-');
  return `${dd}/${m}/${y}`;
};

const servico = (r) => r?.categoria === 'servico';

export function autoNum(r) {
  const d = r.data || '';
  const [y = '', m = '', dd = ''] = d.split('-');
  // serviço sem equipamento: o número leva "OS"; equipamento: o modelo (ex.: LAC11)
  const model = servico(r) ? 'OS' : String(r.equip || '').trim().split(/\s+/).pop() || '';
  const code = model.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `${y}-${m}${dd}${code ? '-' + code : ''}`;
}

// Número sequencial da empresa (0001, 0002…). Ordens antigas, sem sequência, usam o número pela data.
export const numeroAuto = (r) => (Number(r?.seq) > 0 ? String(r.seq).padStart(4, '0') : autoNum(r));
export const numero = (r) => String(r.num || '').trim() || numeroAuto(r);

// O que aparece nas listas e mensagens: o equipamento, ou o nome do serviço
export const tituloDe = (r) =>
  servico(r) ? String(r.servico || '').trim() || 'Serviço' : String(r.equip || '').trim();

// "do seu motor de portão" / "do serviço de instalação de câmeras"
export function doQue(r) {
  const t = tituloDe(r);
  if (servico(r)) {
    if (!t || t === 'Serviço') return 'do serviço';
    // minúscula no meio da frase, mas siglas (CFTV, TV) ficam como estão
    const meio = /^[A-ZÀ-Ú][a-zà-ú]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
    return `do serviço de ${meio}`;
  }
  return `do seu ${t || 'equipamento'}`;
}

// Lista de peças/produtos do orçamento.
// Relatórios antigos tinham uma peça só (peca / pecaV / newPhoto): são convertidos aqui.
export function pecasDe(r) {
  if (Array.isArray(r.pecas)) return r.pecas;
  if (r.peca) return [{ nome: r.peca, qtd: 1, valor: r.pecaV, foto: r.newPhoto || '' }];
  return [];
}

export const qtdDe = (p) => Math.max(1, Number(p.qtd) || 1);
export const subtotalDe = (p) => qtdDe(p) * (Number(p.valor) || 0);

// Itens opcionais: o cliente escolhe no link se quer cada um. Só os escolhidos entram no total.
// r.opcionais = [[descrição, valor]]; r.opcEscolha = [índices escolhidos] (gravado na aprovação)
export function opcionaisDe(r) {
  const esc = Array.isArray(r?.opcEscolha) ? r.opcEscolha : [];
  return (Array.isArray(r?.opcionais) ? r.opcionais : [])
    .map((o, i) => ({ i, desc: String(o?.[0] ?? '').trim(), valor: Number(o?.[1]) || 0, escolhido: esc.includes(i) }))
    .filter((o) => o.desc || o.valor);
}
export const opcionaisEscolhidos = (r) => opcionaisDe(r).filter((o) => o.escolhido);
export const somaOpcionais = (lista) => lista.reduce((a, o) => a + o.valor, 0);

export function itensDoOrcamento(r) {
  const it = (r.itens || [])
    .filter((i) => i[0] || i[1])
    .map((i) => [i[0], Number(i[1]) || 0]);
  for (const o of opcionaisEscolhidos(r)) it.push([o.desc, o.valor]);
  if (r.pecaItem) {
    for (const p of pecasDe(r)) {
      if (!String(p.nome || '').trim()) continue;
      const q = qtdDe(p);
      it.push([`Peça: ${p.nome}${q > 1 ? ` (${q} un. × R$ ${brl(p.valor)})` : ''}`, subtotalDe(p)]);
    }
  }
  return it;
}

// valor do orçamento como foi aprovado
export const totalOriginal = (r) => itensDoOrcamento(r).reduce((a, b) => a + b[1], 0);
// total da ordem: orçamento + aditivos que o cliente confirmou
export const totalDoOrcamento = (r) => totalOriginal(r) + totalAditivos(r);

export const linhas = (txt) =>
  String(txt || '').split('\n').map((s) => s.trim()).filter(Boolean);

// Junta linhas quebradas no meio de uma frase (texto colado do WhatsApp, PDF etc.).
// Uma linha nova só começa um item quando:
//  - há uma linha em branco antes, ou
//  - a linha anterior termina com . ! ? : ;  ou
//  - a linha começa com letra maiúscula, número ou marcador (-, •, *).
// Se a linha começa com letra minúscula, ela continua a frase anterior.
const MARCADOR = /^[-•*·–]\s*/;
export function itens(txt) {
  const out = [];
  let quebra = true;
  for (const bruta of String(txt || '').replace(/\r/g, '').split('\n')) {
    const l = bruta.trim();
    if (!l) { quebra = true; continue; }
    const temMarcador = MARCADOR.test(l);
    const limpa = l.replace(MARCADOR, '').trim();
    if (!limpa) continue;
    const anterior = out[out.length - 1];
    const novo =
      quebra || !anterior || temMarcador ||
      /[.!?:;]$/.test(anterior) ||
      /^[\p{Lu}\d"“(]/u.test(limpa);
    if (novo) out.push(limpa);
    else out[out.length - 1] = anterior.replace(/-$/, '') + (anterior.endsWith('-') ? '' : ' ') + limpa;
    quebra = false;
  }
  return out;
}

// Para os campos de texto corrido: mesma regra, devolvendo os parágrafos.
export const paragrafos = (txt) => itens(txt).join('\n');

// Separa o total do orçamento em serviços (mão de obra) e produtos (peças somadas no orçamento)
export function totaisSeparados(r) {
  // aditivos confirmados entram como serviço
  const servicos = (r.itens || []).reduce((a, i) => a + (Number(i?.[1]) || 0), 0) + somaOpcionais(opcionaisEscolhidos(r)) + totalAditivos(r);
  const produtos = r.pecaItem
    ? pecasDe(r).filter((p) => String(p.nome || '').trim()).reduce((a, p) => a + subtotalDe(p), 0)
    : 0;
  return { servicos, produtos };
}

export function resumo(r) {
  return {
    id: r.id,
    status: r.status,
    tipo: r.tipo === 'orcamento' ? 'orcamento' : 'laudo',
    categoria: servico(r) ? 'servico' : 'equipamento',
    cliente: r.cliente,
    // nas listas, "equip" é o título: o equipamento ou o nome do serviço
    equip: tituloDe(r),
    num: numero(r),
    data: r.data,
    resultado: r.resultado,
    total: totalDoOrcamento(r),
    ...totaisSeparados(r),
    concluidoEm: r.concluidoEm || null,
    atualizadoEm: r.atualizadoEm,
    // para a página inicial: quando foi para o cliente, o último lembrete e o link (só se ativo)
    enviadoEm: r.enviadoEm || null,
    lembradoEm: r.lembradoEm || null,
    adiadoAte: r.adiadoAte || null,
    clienteId: r.clienteId || '', visitaId: r.visitaId || '', propostaNum: r.propostaId ? r.propostaNum || 'proposta' : '',
    garantiaAte: garantiaAte(r), manutencaoEm: manutencaoEm(r), manutAvisadaEm: r.manutAvisadaEm || null,
    opcionais: opcionaisDe(r).length,
    atendeId: r.atendeId || '', tecnico: r.tecnico || '', serie: r.serie || '', criadoEm: r.criadoEm || null,
    opcEscolhidos: opcionaisEscolhidos(r).length,
    sinalPct: Number(r.sinalPct) || 0, sinalPago: r.sinalPago?.em ? { em: r.sinalPago.em, valor: Number(r.sinalPago.valor) || 0 } : null,
    linkToken: r.compartilhar?.ativo ? r.compartilhar.token || '' : '',
    aprovacao: r.aprovacao ? { nome: r.aprovacao.nome, em: r.aprovacao.em } : null,
    pagamento: r.pagamento?.em ? { em: r.pagamento.em, forma: r.pagamento.forma } : null,
    // aditivo: o que espera o cliente e o último recusado (para a página inicial)
    aditivo: (() => {
      const l = (r.aditivos || []).filter((a) => a.status !== 'cancelado');
      const ult = l[l.length - 1];
      return ult && (ult.status === 'pendente' || ult.status === 'recusado')
        ? { status: ult.status, em: ult.resposta?.em || ult.criadoEm, valor: (ult.itens || []).reduce((s, i) => s + (Number(i?.[1]) || 0), 0), obs: ult.resposta?.obs || '' }
        : null;
    })(),
  };
}

// Garantia e manutenção: contadas a partir da conclusão do serviço
const somaDias = (iso, dias) => {
  const t = Date.parse(iso || '');
  if (!t || !(dias > 0)) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(t + dias * 86400000));
};
const somaMeses = (iso, meses) => {
  const t = Date.parse(iso || '');
  if (!t || !(meses > 0)) return '';
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(t)).split('-').map(Number);
  const alvo = new Date(Date.UTC(y, m - 1 + meses, 1));
  const ult = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ult));
  return alvo.toISOString().slice(0, 10);
};
// Prazo escrito no texto da garantia ("90 dias", "6 meses", "1 ano"): só vale se todos os prazos citados forem iguais
export function diasDoTexto(txt) {
  const achados = [...String(txt || '').matchAll(/(\d{1,4})\s*(dias?|m[eê]s(?:es)?|anos?)/gi)].map(([, n, u]) => {
    const v = Number(n);
    return /^d/i.test(u) ? v : /^m/i.test(u) ? v * 30 : v * 365;
  }).filter((d) => d > 0 && d <= 3650);
  return achados.length && achados.every((d) => d === achados[0]) ? achados[0] : 0;
}
export const prazoGarantia = (r) => Number(r?.garDias) || diasDoTexto(r?.gar);
// data (AAAA-MM-DD) em que a garantia termina, ou '' se não há prazo ou o serviço não foi concluído
export const garantiaAte = (r) => (r?.status === 'concluido' ? somaDias(r.concluidoEm, prazoGarantia(r)) : '');
// data da próxima manutenção recomendada
export const manutencaoEm = (r) => (r?.status === 'concluido' ? somaMeses(r.concluidoEm, Number(r.manutMeses) || 0) : '');

// Como chamar o cliente numa saudação: pessoa pelo primeiro nome; empresa ou condomínio pelo nome inteiro
const EH_EMPRESA = /\b(ltda|eireli|me|epp|s\.?\s?a\.?|condom[ií]nio|edif[ií]cio|residencial|empresa|clube|club|com[eé]rcio|ind[uú]stria|servi[cç]os|associa[cç][aã]o|igreja|escola|hotel|restaurante|loja|mercado|farm[aá]cia)\b/i;
export function nomeParaSaudar(nome) {
  const n = String(nome || '').trim();
  if (!n) return '';
  if (EH_EMPRESA.test(n) || n.split(/\s+/).length < 2) return n;
  return n.split(/\s+/)[0];
}
