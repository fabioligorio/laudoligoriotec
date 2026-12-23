// Propostas comerciais de projeto (ex.: controle de acesso, câmeras, automação)
import { fotoSegura } from './seguranca';
import { zapVisivel, cidadeUF } from './empresa';

// Quem fornece e como falar com ela: vêm da tela "Minha empresa"
export const fornecedor = (e) => String(e?.razao || e?.nome || '').trim();
export const contato = (e) => [zapVisivel(e) && `WhatsApp ${zapVisivel(e)}`, String(e?.site || '').trim()].filter(Boolean).join(' · ');

export const STATUS_PROPOSTA = {
  rascunho: { rotulo: 'Rascunho', classe: 'rascunho' },
  enviada: { rotulo: 'Enviada', classe: 'aguardando' },
  aprovada: { rotulo: 'Aprovada', classe: 'concluido' },
  recusada: { rotulo: 'Recusada', classe: 'cancelada' },
};
export const ORDEM_PROPOSTA = ['rascunho', 'enviada', 'aprovada', 'recusada'];

const hoje = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const numeroProposta = (p) => String(p.num || '').trim() || `P-${String(p.data || '').replace(/-/g, '')}`;

export const subtotal = (i) => Math.max(0, Number(i.qtd) || 0) * (Number(i.valor) || 0);
export const totalProposta = (p) => (p.itens || []).filter((i) => String(i.desc || '').trim()).reduce((a, i) => a + subtotal(i), 0);

// Data limite da proposta (data + validade em dias)
export function validaAte(p) {
  const dias = Number(p.validadeDias) || 0;
  if (!p.data || dias <= 0) return '';
  const [y, m, d] = p.data.split('-').map(Number);
  const dt = new Date(y, m - 1, d + dias);
  const z = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${z(dt.getMonth() + 1)}-${z(dt.getDate())}`;
}
export const vencida = (p) => {
  const ate = validaAte(p);
  return !!ate && ate < hoje() && p.status !== 'aprovada';
};

// "25 de novembro de 2026"
export function dataExtenso(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/* Texto das seções, escrito de forma simples:
     linha comum ............ parágrafo
     - item  ou  • item ..... lista com marcador
     1. passo ............... lista numerada
     ## Subtítulo ........... subtítulo
     Coluna 1 | Coluna 2 .... tabela (a primeira linha é o cabeçalho)
   Num item, o trecho antes de ":" fica em negrito (ex.: "Redundância: se uma catraca..."). */
export function blocos(texto) {
  const out = [];
  for (const bruta of String(texto || '').replace(/\r/g, '').split('\n')) {
    const l = bruta.trim();
    if (!l) { out.push({ tipo: 'quebra' }); continue; }
    let m;
    if (l.includes('|') && l.replace(/[|\s-]/g, '')) {
      const cels = l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const ult = out[out.length - 1];
      if (ult && ult.tipo === 'tab') ult.linhas.push(cels);
      else out.push({ tipo: 'tab', linhas: [cels] });
    } else if ((m = l.match(/^#{2,3}\s+(.*)$/))) out.push({ tipo: 'h', texto: m[1] });
    else if ((m = l.match(/^[-•*–]\s*(.*)$/))) juntar(out, 'ul', m[1]);
    else if ((m = l.match(/^\d+[.)]\s+(.*)$/))) juntar(out, 'ol', m[1]);
    else out.push({ tipo: 'p', texto: l });
  }
  return out.filter((b) => b.tipo !== 'quebra');
}
function juntar(out, tipo, texto) {
  const ult = out[out.length - 1];
  if (ult && ult.tipo === tipo) ult.itens.push(texto);
  else out.push({ tipo, itens: [texto] });
}
// separa "Termo: explicação" para pôr o termo em negrito
export function termo(t) {
  const i = t.indexOf(': ');
  return i > 0 && i <= 60 ? [t.slice(0, i + 1), t.slice(i + 1)] : ['', t];
}

export const CONDICOES_PADRAO = [
  ['Forma de pagamento', 'A combinar'],
  ['Prazo de implantação', ''],
  ['Garantia dos equipamentos', 'Garantia do fabricante, conforme o certificado de cada produto'],
];
export const fechamentoPadrao = (e) => `Para aprovar ou tirar dúvidas, fale com a ${e?.nome || ''} pelo ${contato(e)}.`;

export function novaProposta(e) {
  const agora = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    status: 'rascunho',
    num: '',
    titulo: '',
    cliente: '',
    responsavel: '',
    clienteZap: '',
    data: hoje(),
    validadeDias: 15,
    objeto: '',
    resumo: '',
    secoes: [
      { titulo: 'Situação atual', texto: '', imagens: [] },
      { titulo: 'Solução proposta', texto: '', imagens: [] },
      { titulo: 'Como funciona e o que você ganha', texto: '', imagens: [] },
      { titulo: 'Escopo de fornecimento', texto: '## Incluído\n- \n\n## Não incluído (salvo se acertado à parte)\n- ', imagens: [] },
    ],
    itens: [{ desc: '', qtd: 1, valor: '' }],
    textoInvestimento: '',
    notaInvestimento: '',
    opcionais: [],
    condicoes: CONDICOES_PADRAO.map((c) => [...c]),
    fechamento: e ? fechamentoPadrao(e) : '',
    contrato: '',
    token: '',
    linkAtivo: false,
    aprovacao: null,
    criadoEm: agora,
    atualizadoEm: agora,
  };
}

// Resumo para as listas e o financeiro
export function resumoProposta(p) {
  return {
    id: p.id, status: p.status, num: numeroProposta(p), titulo: p.titulo, cliente: p.cliente,
    data: p.data, validaAte: validaAte(p), total: totalProposta(p),
    aprovadaEm: p.aprovacao?.em || null, atualizadoEm: p.atualizadoEm,
    enviadaEm: p.enviadaEm || null, lembradoEm: p.lembradoEm || null, adiadoAte: p.adiadoAte || null,
    clienteId: p.clienteId || '', ordemId: p.ordemId || '',
    clienteZap: p.clienteZap || '', linkToken: p.linkAtivo ? p.token || '' : '',
  };
}

/* ---------- validação do que chega do navegador ---------- */
const txt = (v, max) => String(v ?? '').slice(0, max);
const num = (v) => (v === '' || v == null ? '' : Number.isFinite(Number(v)) ? Number(v) : '');

export const CAMPOS_PROPOSTA = [
  'num', 'titulo', 'cliente', 'responsavel', 'clienteZap', 'data', 'validadeDias', 'objeto', 'resumo',
  'secoes', 'itens', 'textoInvestimento', 'notaInvestimento', 'opcionais', 'condicoes', 'fechamento', 'contrato',
];

export function limparProposta(d) {
  const p = {};
  if (!d || typeof d !== 'object') return p;
  for (const k of CAMPOS_PROPOSTA) {
    if (!(k in d)) continue;
    const v = d[k];
    switch (k) {
      case 'data': p[k] = /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : ''; break;
      case 'validadeDias': p[k] = Math.max(0, Math.min(365, Math.round(Number(v) || 0))); break;
      case 'secoes':
        p[k] = (Array.isArray(v) ? v : []).slice(0, 20).map((s) => ({
          titulo: txt(s?.titulo, 200),
          texto: txt(s?.texto, 10000),
          imagens: (Array.isArray(s?.imagens) ? s.imagens : []).slice(0, 6)
            .map((im) => ({ url: fotoSegura(im?.url), legenda: txt(im?.legenda, 300) }))
            .filter((im) => im.url),
        }));
        break;
      case 'itens':
        p[k] = (Array.isArray(v) ? v : []).slice(0, 60).map((i) => ({ desc: txt(i?.desc, 600), qtd: num(i?.qtd), valor: num(i?.valor) }));
        break;
      case 'opcionais':
        p[k] = (Array.isArray(v) ? v : []).slice(0, 10).map((o) => ({ titulo: txt(o?.titulo, 200), texto: txt(o?.texto, 3000) }));
        break;
      case 'condicoes':
        p[k] = (Array.isArray(v) ? v : []).slice(0, 20).map((c) => [txt(Array.isArray(c) ? c[0] : '', 120), txt(Array.isArray(c) ? c[1] : '', 600)]);
        break;
      case 'resumo': case 'fechamento': case 'notaInvestimento': p[k] = txt(v, 3000); break;
      case 'contrato': p[k] = txt(v, 40000); break;
      default: p[k] = txt(v, 300);
    }
  }
  return p;
}

// Só o que o cliente precisa ver no link
export function propostaParaCliente(p) {
  const { conta, token, linkAtivo, criadoEm, atualizadoEm, id, enviadaEm, lembradoEm, lembradoAnterior, adiadoAte, ...resto } = p;
  return {
    ...resto,
    aprovacao: p.aprovacao ? { nome: p.aprovacao.nome, em: p.aprovacao.em, contratante: p.aprovacao.contratante || null } : null,
  };
}

/* ---------- contrato junto da proposta ----------
   O texto do contrato usa as mesmas regras do texto das seções e estes campos automáticos:
     {CONTRATANTE}  {DOCUMENTO}  {ENDERECO}  {RESPONSAVEL}  {CPF}   -> preenchidos pelo cliente ao aceitar
     {PROPOSTA}  {VALOR}  {METADE}  {DATA_ACEITE}                    -> preenchidos pelo sistema */
export const CAMPOS_CONTRATO = ['CONTRATANTE', 'DOCUMENTO', 'ENDERECO', 'RESPONSAVEL', 'CPF', 'PROPOSTA', 'VALOR', 'METADE', 'DATA_ACEITE'];
const LINHA = '____________________';
export function preencherContrato(p) {
  const c = p.aprovacao?.contratante || {};
  const total = totalProposta(p);
  const reais = (n) => `R$ ${(Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const v = {
    CONTRATANTE: c.razao || LINHA, DOCUMENTO: c.documento || LINHA, ENDERECO: c.endereco || LINHA,
    RESPONSAVEL: c.responsavel || p.aprovacao?.nome || LINHA, CPF: c.cpf || LINHA,
    PROPOSTA: numeroProposta(p), VALOR: reais(total), METADE: reais(total / 2),
    DATA_ACEITE: p.aprovacao?.em ? new Date(p.aprovacao.em).toLocaleDateString('pt-BR') : LINHA,
  };
  return String(p.contrato || '').replace(/\{([A-Z_]+)\}/g, (m, k) => (k in v ? v[k] : m));
}

// Modelo de contrato para começar (o texto fica editável na aba Contrato)
export function modeloContrato(p, e) {
  const doc = String(e?.documento || '').trim();
  const tipoDoc = doc.replace(/\D/g, '').length === 11 ? 'CPF' : 'CNPJ';
  const sede = cidadeUF(e);
  const contratada = [
    `CONTRATADA: ${fornecedor(e) || LINHA}`,
    doc ? `inscrita no ${tipoDoc} sob o nº ${doc}` : '',
    String(e?.endereco || '').trim() || sede ? `com sede em ${[String(e?.endereco || '').trim(), sede].filter(Boolean).join(', ')}` : '',
    e?.responsavel ? `neste ato representada por ${e.responsavel}` : '',
  ].filter(Boolean).join(', ') + '.';
  const pix = String(e?.pixChave || '').trim() ? `por PIX, na chave ${e.pixTipo} ${e.pixChave}, ou` : '';
  return [
    '## Partes',
    'CONTRATANTE: {CONTRATANTE}, inscrito no CPF/CNPJ sob o nº {DOCUMENTO}, com endereço em {ENDERECO}, neste ato representado por {RESPONSAVEL}, CPF nº {CPF}.',
    contratada,
    'As partes têm entre si justo e acertado o presente Contrato de Prestação de Serviços, que se regerá pelas cláusulas a seguir.',
    '',
    '## Cláusula 1 – Objeto',
    `1.1. O objeto deste contrato é a prestação, pela CONTRATADA, dos serviços descritos na Proposta Comercial nº {PROPOSTA}${p.titulo ? ` (${p.titulo})` : ''}, aceita pela CONTRATANTE, que integra este contrato.`,
    '1.2. O escopo, o que está incluído e o que não está incluído são os descritos na proposta.',
    '',
    '## Cláusula 2 – Obrigações da CONTRATADA',
    '2.1. Executar os serviços com técnica, zelo e dentro do prazo combinado.',
    '2.2. Informar à CONTRATANTE, por escrito ou por WhatsApp, qualquer problema que impeça ou atrase o trabalho.',
    '2.3. Manter sigilo sobre as informações e os dados da CONTRATANTE a que tiver acesso.',
    '',
    '## Cláusula 3 – Obrigações da CONTRATANTE',
    '3.1. Dar à CONTRATADA acesso ao local e às informações necessárias ao trabalho.',
    '3.2. Indicar um responsável para acompanhar o trabalho.',
    '3.3. Efetuar os pagamentos nas datas e condições da Cláusula 5.',
    '',
    '## Cláusula 4 – Prazo e conclusão',
    '4.1. O prazo de execução é o informado nas condições comerciais da proposta.',
    '4.2. A conclusão será registrada em termo de entrega ou confirmada por escrito pela CONTRATANTE. Se a CONTRATANTE não se manifestar em até 5 (cinco) dias úteis após o aviso de conclusão, e o serviço estiver em uso, ele será considerado aceito.',
    '',
    '## Cláusula 5 – Preço e pagamento',
    '5.1. Pelos serviços, a CONTRATANTE pagará à CONTRATADA o valor total de {VALOR}, sendo 50% ({METADE}) no aceite deste contrato e 50% ({METADE}) na conclusão.',
    `5.2. Os pagamentos serão feitos ${pix} por outro meio combinado por escrito. A CONTRATADA emitirá nota fiscal de cada pagamento.`.replace('feitos  por', 'feitos por'),
    '5.3. O início dos serviços depende do pagamento da 1ª parcela.',
    '5.4. O atraso no pagamento sujeita a CONTRATANTE a multa de 2% sobre o valor em atraso, mais juros de 1% ao mês e correção monetária pelo IPCA.',
    '',
    '## Cláusula 6 – Garantia',
    '6.1. A CONTRATADA garante os serviços prestados por 90 (noventa) dias a partir da conclusão.',
    '6.2. A garantia dos equipamentos é a do fabricante. A garantia não cobre mau uso, quedas de energia ou alterações feitas por terceiros.',
    '',
    '## Cláusula 7 – Rescisão',
    '7.1. Qualquer parte pode encerrar este contrato com aviso por escrito de 15 (quinze) dias.',
    '7.2. Se a CONTRATANTE encerrar o contrato sem culpa da CONTRATADA depois do início dos serviços, a 1ª parcela não será devolvida.',
    '',
    '## Cláusula 8 – Disposições gerais',
    '8.1. Este contrato não cria vínculo empregatício entre as partes.',
    '8.2. Alterações só valem se feitas por escrito e aceitas pelas duas partes.',
    `8.3. As partes elegem o foro da Comarca de ${sede || LINHA}.`,
    '8.4. O aceite eletrônico pelo link desta proposta, com a identificação da CONTRATANTE, vale como assinatura deste contrato.',
  ].join('\n');
}
