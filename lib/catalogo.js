// Catálogo de serviços e peças da empresa: o que ela cobra, para montar orçamentos escolhendo da lista.
export const TIPOS_CATALOGO = {
  servico: { rotulo: 'Serviços', um: 'serviço' },
  peca: { rotulo: 'Peças e produtos', um: 'peça ou produto' },
};
export const MAX_CATALOGO = 500;

const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const valorLimpo = (v) => {
  if (v === '' || v == null || String(v).trim() === '') return '';
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : '';
};
// quantidade inteira; o estoque pode ficar negativo (peça usada antes de dar entrada)
const qtdLimpa = (v, negativo) => {
  if (v === '' || v == null || String(v).trim() === '') return '';
  const n = Math.round(Number(String(v).replace(',', '.')));
  return Number.isFinite(n) && (negativo || n >= 0) ? Math.max(Math.min(n, 99999), -99999) : '';
};
const novoIdItem = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// Limpa a lista que vem da tela: só itens com nome, sem repetidos (mesmo tipo e nome)
export function limparCatalogo(lista) {
  const vistos = new Set();
  const itens = [];
  for (const x of Array.isArray(lista) ? lista : []) {
    const nome = texto(x?.nome, 200);
    if (!nome) continue;
    const tipo = x?.tipo === 'peca' ? 'peca' : 'servico';
    const chave = `${tipo}:${normal(nome)}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const item = { id: /^[a-z0-9]{6,20}$/.test(x?.id || '') ? x.id : novoIdItem(), tipo, nome, valor: valorLimpo(x?.valor) };
    // estoque: só peças; vazio = não controla
    if (tipo === 'peca') { item.estoque = qtdLimpa(x?.estoque, true); item.minimo = qtdLimpa(x?.minimo, false); }
    itens.push(item);
    if (itens.length >= MAX_CATALOGO) break;
  }
  return itens;
}

// sem acento e minúsculo, para buscar e comparar
export const normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Sugestões tiradas das ordens já feitas: cada serviço e peça com o preço mais recente
export function sugestoesDasOrdens(ordens, jaTem = []) {
  const tem = new Set(jaTem.map((x) => `${x.tipo}:${normal(x.nome)}`));
  const achados = new Map();
  const recentes = [...ordens].sort((a, b) => String(b.atualizadoEm || '').localeCompare(String(a.atualizadoEm || '')));
  const add = (tipo, nome, valor) => {
    nome = texto(nome, 200);
    if (!nome) return;
    const k = `${tipo}:${normal(nome)}`;
    if (tem.has(k)) return;
    const atual = achados.get(k);
    if (atual) { atual.vezes += 1; return; }
    achados.set(k, { tipo, nome, valor: valorLimpo(valor), vezes: 1 });
  };
  for (const r of recentes) {
    for (const i of r.itens || []) add('servico', Array.isArray(i) ? i[0] : '', Array.isArray(i) ? i[1] : '');
    for (const p of r.pecas || []) add('peca', p?.nome, p?.valor);
  }
  // os mais usados primeiro
  return [...achados.values()].sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome)).slice(0, 200);
}

// ---- Estoque de peças ----
export const controlaEstoque = (x) => x?.tipo === 'peca' && x.estoque !== '' && x.estoque != null && Number.isFinite(Number(x.estoque));
export const estoqueBaixo = (x) => controlaEstoque(x) && Number(x.estoque) <= (x.minimo === '' || x.minimo == null ? 0 : Number(x.minimo));

// Peças da ordem que existem no catálogo com estoque controlado: [{ id, qtd }]
export function baixaDaOrdem(r, catalogo) {
  const porNome = new Map((catalogo?.itens || []).filter(controlaEstoque).map((x) => [normal(x.nome), x.id]));
  const soma = new Map();
  const lista = Array.isArray(r?.pecas) ? r.pecas : [];
  for (const p of lista) {
    const id = porNome.get(normal(p?.nome));
    if (!id) continue;
    soma.set(id, (soma.get(id) || 0) + Math.max(1, Math.round(Number(p?.qtd) || 1)));
  }
  return [...soma].map(([id, qtd]) => ({ id, qtd }));
}

// Aplica a baixa (sinal -1) ou a devolução (sinal +1) no catálogo
export function aplicarEstoque(catalogo, mov, sinal) {
  const q = new Map(mov.map((m) => [m.id, m.qtd]));
  return { ...catalogo, itens: (catalogo?.itens || []).map((x) => (q.has(x.id) && controlaEstoque(x) ? { ...x, estoque: Number(x.estoque) + sinal * q.get(x.id) } : x)) };
}
