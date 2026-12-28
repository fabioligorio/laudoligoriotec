// Cadastro de clientes e o link único do cliente (portal com tudo dele)

// "Júlia  Souza" -> "julia souza"
export const normalizar = (s) =>
  String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const digitos = (s) => String(s || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');

// O item parece ser deste cliente? (mesmo nome, ou mesmo WhatsApp)
export function parecido(c, nome, zap) {
  const a = normalizar(c.nome);
  const b = normalizar(nome);
  const z1 = digitos(c.whatsapp);
  const z2 = digitos(zap);
  if (z1.length >= 10 && z2.length >= 10 && z1.slice(-8) === z2.slice(-8)) return true;
  if (!a || !b) return false;
  if (a === b) return true;
  // um nome contém o outro inteiro ("H2 Club" e "H2 Club Curitiba")
  const curto = a.length < b.length ? a : b;
  const longo = a.length < b.length ? b : a;
  return curto.length >= 4 && ` ${longo} `.includes(` ${curto} `);
}

const txt = (v, max) => String(v ?? '').replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, max);

export function validarCliente(b) {
  const d = { nome: txt(b?.nome, 120), whatsapp: txt(b?.whatsapp, 30), obs: String(b?.obs ?? '').slice(0, 1000) };
  if (d.nome.length < 2) return { erro: 'Informe o nome do cliente.' };
  const n = digitos(d.whatsapp);
  if (n && (n.length < 10 || n.length > 11)) return { erro: 'WhatsApp incompleto (use o DDD).' };
  return { dados: d };
}

export const TIPOS_ITEM = ['relatorio', 'visita', 'proposta'];

export const novoTokenCliente = () =>
  [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join('');

// ---- Importar clientes de uma planilha (CSV do Excel, Google Planilhas ou contatos do celular) ----
// Lê o texto (separado por ; , ou tabulação), acha as colunas pelo nome e devolve [{ nome, whatsapp, obs }]
export function lerCsv(texto) {
  const t = String(texto || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const prim = t.split('\n')[0] || '';
  const sep = [';', '\t', ','].sort((a, b) => prim.split(b).length - prim.split(a).length)[0];
  const linhas = [];
  let campo = '', linha = [], aspas = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (aspas) {
      if (ch === '"' && t[i + 1] === '"') { campo += '"'; i++; } else if (ch === '"') aspas = false; else campo += ch;
    } else if (ch === '"') aspas = true;
    else if (ch === sep) { linha.push(campo); campo = ''; }
    else if (ch === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else campo += ch;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas.filter((l) => l.some((c) => String(c).trim()));
}

const COLUNAS = {
  nome: /^(nome|cliente|name|raz[aã]o social|nome completo|first name)/,
  whatsapp: /(whats|celular|telefone|fone|phone|contato|mobile)/,
  email: /e ?-?mail/,
  endereco: /(endere[cç]o|rua|logradouro|address)/,
  bairro: /^bairro/,
  cidade: /^(cidade|munic[ií]pio|city)/,
  documento: /(cpf|cnpj|documento)/,
};

export function clientesDaPlanilha(texto) {
  const linhas = lerCsv(texto);
  if (!linhas.length) return { clientes: [], colunas: [] };
  const cab = linhas[0].map((c) => normalizar(c));
  const idx = {};
  for (const [k, re] of Object.entries(COLUNAS)) {
    const i = cab.findIndex((c, j) => re.test(c) && !Object.values(idx).includes(j));
    if (i >= 0) idx[k] = i;
  }
  // sem cabeçalho reconhecido: 1ª coluna = nome, 2ª = telefone
  const semCab = idx.nome == null;
  if (semCab) { idx.nome = 0; if (linhas[0].length > 1) idx.whatsapp = 1; }
  const corpo = semCab ? linhas : linhas.slice(1);
  const pega = (l, k) => (idx[k] == null ? '' : String(l[idx[k]] ?? '').trim());
  const clientes = corpo.map((l) => {
    const extras = [['E-mail', pega(l, 'email')], ['CPF/CNPJ', pega(l, 'documento')], ['Endereço', [pega(l, 'endereco'), pega(l, 'bairro'), pega(l, 'cidade')].filter(Boolean).join(', ')]]
      .filter(([, v]) => v).map(([r, v]) => `${r}: ${v}`);
    return { nome: pega(l, 'nome').slice(0, 120), whatsapp: pega(l, 'whatsapp').slice(0, 30), obs: extras.join('\n').slice(0, 1000) };
  }).filter((c) => c.nome.length >= 2);
  return { clientes, colunas: Object.keys(idx) };
}
