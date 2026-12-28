// Armazenamento, separado por conta (cada empresa que usa o sistema tem a sua).
// Na Vercel: Upstash Redis (um registro JSON por item + um índice ordenado por conta).
// No seu computador, sem variáveis configuradas: arquivo .data/db.json.
//
// A conta vem da sessão de quem está logado. Nas páginas públicas (link do cliente,
// formulário de visita), quem chama informa a conta, que vem do próprio link.
// Os dados da LigorioTec, primeira empresa a usar o sistema, ficam onde sempre estiveram
// (chaves sem prefixo); as demais contas usam o prefixo "t:<conta>:".
import { Redis } from '@upstash/redis';
import { promises as fs } from 'fs';
import path from 'path';
import { resumo } from './format';
import { LEGADO } from './auth';
import { sessaoAtual } from './sessao';
import { estadoConta, MSG_BLOQUEIO } from './plano';

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

export const contaValida = (c) => typeof c === 'string' && /^[a-z0-9]{3,40}$/.test(c);

// Qual conta usar: a informada (páginas públicas) ou a de quem está logado
async function qual(conta) {
  if (conta != null) {
    if (!contaValida(conta)) throw new Error('Conta inválida.');
    return conta;
  }
  const s = await sessaoAtual();
  if (!s) throw new Error('Sessão expirada. Entre de novo.');
  return s.conta;
}
const pre = (conta) => (conta === LEGADO ? '' : `t:${conta}:`);

// Conta vencida ou suspensa: dá para consultar, mas não para criar nem alterar.
// Vale para quem está logado; o que o cliente faz pelo link (aprovar, pedir visita) continua passando.
const contasLidas = new Map();
export const esquecerConta = (id) => contasLidas.delete(id);
async function contaRecente(id) {
  const m = contasLidas.get(id);
  if (m && m.ate > Date.now()) return m.c;
  const c = await lerConta(id);
  contasLidas.set(id, { c, ate: Date.now() + 30_000 });
  return c;
}
export class ContaBloqueada extends Error {
  constructor(situacao) { super(MSG_BLOQUEIO[situacao] || MSG_BLOQUEIO.vencida); this.status = 402; this.situacao = situacao; }
}
async function podeGravar(conta) {
  const c = await qual(conta);
  if (conta == null && c !== LEGADO) {
    const e = estadoConta(await contaRecente(c));
    if (!e.pode) throw new ContaBloqueada(e.situacao);
  }
  return c;
}

/* ---------- fallback local ---------- */
const DB_FILE = path.join(process.cwd(), '.data', 'db.json');
async function lerArquivo() {
  try {
    return JSON.parse(await fs.readFile(DB_FILE, 'utf8'));
  } catch {
    return { relatorios: {}, modelo: null };
  }
}
async function gravarArquivo(db) {
  if (process.env.VERCEL) {
    throw new Error('Armazenamento não configurado no servidor.');
  }
  await fs.mkdir(path.dirname(DB_FILE), { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2));
}
// Parte do arquivo que é da conta: a LigorioTec usa a raiz; as outras, db.contas[conta]
async function abrir(conta) {
  const raiz = await lerArquivo();
  let db = raiz;
  if (conta !== LEGADO) {
    raiz.contas = raiz.contas || {};
    db = raiz.contas[conta] = raiz.contas[conta] || {};
  }
  return { raiz, db, salvar: () => gravarArquivo(raiz) };
}

// tira o campo "conta" (só vale na memória, nunca é gravado dentro do item)
const semConta = ({ conta, ...resto }) => resto;

/* ---------- coleções (relatórios, visitas, propostas, clientes) ---------- */
// Cada coleção: um índice ordenado (zset) e um registro por item
// Quem a sessão limita a ver só o que é seu (o técnico, nas ordens de serviço). Nas páginas públicas
// a conta vem informada e não há limite: o link do cliente mostra o item que ele recebeu.
async function limiteDaSessao(conta) {
  if (conta != null) return null;
  const s = await sessaoAtual();
  return s?.papel === 'tecnico' ? s.usuario : null;
}

function colecao({ indice, chave, arquivo, ordem, campoOrdem, validarId, soDoTecnico }) {
  // o técnico só enxerga os itens que ele atende (campo atendeId)
  async function filtro(conta) {
    if (!soDoTecnico) return null;
    const quem = await limiteDaSessao(conta);
    return quem ? (doc) => doc.atendeId === quem : null;
  }
  async function listar(conta) {
    const f = await filtro(conta);
    const todos = await listarTudo(conta);
    return f ? todos.filter(f) : todos;
  }
  async function listarTudo(conta) {
    const c = await qual(conta);
    if (redis) {
      const ids = await redis.zrange(pre(c) + indice, 0, -1, { rev: true });
      const out = [];
      // em blocos, para não pedir tudo de uma vez
      for (let i = 0; i < ids.length; i += 50) {
        const docs = await redis.mget(...ids.slice(i, i + 50).map((id) => pre(c) + chave(id)));
        out.push(...docs.filter(Boolean));
      }
      return out;
    }
    const { db } = await abrir(c);
    return Object.values(db[arquivo] || {}).sort(ordem);
  }
  async function ler(id, conta) {
    const doc = await lerTudo(id, conta);
    const f = doc && (await filtro(conta));
    return f && !f(doc) ? null : doc;
  }
  async function lerTudo(id, conta) {
    if (validarId && !validarId(id)) return null;
    const c = await qual(conta);
    if (redis) return (await redis.get(pre(c) + chave(id))) || null;
    const { db } = await abrir(c);
    return (db[arquivo] || {})[id] || null;
  }
  async function gravar(item, conta) {
    const c = await podeGravar(conta);
    const doc = semConta(item);
    if (redis) {
      await redis.set(pre(c) + chave(doc.id), doc);
      await redis.zadd(pre(c) + indice, { score: Date.parse(doc[campoOrdem]) || Date.now(), member: doc.id });
      return doc;
    }
    const a = await abrir(c);
    a.db[arquivo] = { ...(a.db[arquivo] || {}), [doc.id]: doc };
    await a.salvar();
    return doc;
  }
  async function excluir(id, conta) {
    const c = await podeGravar(conta);
    if (redis) {
      await redis.del(pre(c) + chave(id));
      await redis.zrem(pre(c) + indice, id);
      return;
    }
    const a = await abrir(c);
    if (a.db[arquivo]) delete a.db[arquivo][id];
    await a.salvar();
  }
  return { listar, ler, gravar, excluir };
}

const idOk = (id) => /^[\w-]{8,64}$/.test(id || '');
const maisNovo = (campo) => (a, b) => String(b[campo]).localeCompare(String(a[campo]));

const REL = colecao({ indice: 'relatorios', chave: (id) => `relatorio:${id}`, arquivo: 'relatorios', ordem: maisNovo('atualizadoEm'), campoOrdem: 'atualizadoEm', soDoTecnico: true });
const VIS = colecao({ indice: 'visitas', chave: (id) => `visita:${id}`, arquivo: 'visitas', ordem: maisNovo('criadoEm'), campoOrdem: 'criadoEm', validarId: idOk });
const PROP = colecao({ indice: 'propostas', chave: (id) => `proposta:${id}`, arquivo: 'propostas', ordem: maisNovo('atualizadoEm'), campoOrdem: 'atualizadoEm', validarId: idOk });
const CLI = colecao({
  indice: 'clientes', chave: (id) => `cliente:${id}`, arquivo: 'clientes', campoOrdem: 'atualizadoEm', validarId: idOk,
  ordem: (a, b) => String(a.nome).localeCompare(String(b.nome)),
});

/* ---------- relatórios ---------- */
export async function listarRelatorios(conta) {
  return (await REL.listar(conta)).map(resumo);
}
// Todos os relatórios completos (para o backup e o portal do cliente)
export const todosRelatorios = (conta) => REL.listar(conta);
export const lerRelatorio = (id, conta) => REL.ler(id, conta);
export const gravarRelatorio = (r, conta) => REL.gravar(r, conta);
export const excluirRelatorio = (id, conta) => REL.excluir(id, conta);

// Próximo número de ordem da conta (1, 2, 3…). Na primeira vez, continua a partir de quantas ordens já existem.
export async function proximoNumeroOS(conta) {
  const c = await podeGravar(conta);
  if (redis) {
    const k = pre(c) + 'contador:os';
    if (!(await redis.exists(k))) await redis.set(k, await redis.zcard(pre(c) + 'relatorios'), { nx: true });
    return Number(await redis.incr(k));
  }
  const a = await abrir(c);
  if (typeof a.db.contadorOS !== 'number') a.db.contadorOS = Object.keys(a.db.relatorios || {}).length;
  a.db.contadorOS += 1;
  await a.salvar();
  return a.db.contadorOS;
}

/* ---------- registros únicos da conta (modelo, dados da empresa) ---------- */
function unico(nome) {
  return {
    async ler(conta) {
      const c = await qual(conta);
      if (redis) return (await redis.get(pre(c) + nome)) || null;
      return (await abrir(c)).db[nome] || null;
    },
    async gravar(v, conta) {
      const c = await podeGravar(conta);
      if (redis) { await redis.set(pre(c) + nome, v); return v; }
      const a = await abrir(c);
      a.db[nome] = v;
      await a.salvar();
      return v;
    },
  };
}
const MODELO = unico('modelo');
// cobrança automática (Asaas): chave da API e token do aviso de pagamento. Nunca vai para o navegador.
const COBRANCA = unico('cobranca');
export const lerCobranca = (conta) => COBRANCA.ler(conta);
export const gravarCobranca = (c, conta) => COBRANCA.gravar(c, conta);
const EMPRESA = unico('empresa');
export const lerModelo = (conta) => MODELO.ler(conta);
export const gravarModelo = (m, conta) => MODELO.gravar(m, conta);
export const lerEmpresa = (conta) => EMPRESA.ler(conta);
export const gravarEmpresa = (e, conta) => EMPRESA.gravar(e, conta);
// catálogo de serviços e peças com preço (um por conta)
const CATALOGO = unico('catalogo');
export const lerCatalogo = async (conta) => (await CATALOGO.ler(conta)) || { itens: [] };
export const gravarCatalogo = (c, conta) => CATALOGO.gravar(c, conta);

/* ---------- links públicos ---------- */
// O código do link (token) é único no sistema todo e aponta para "conta|id".
// Links antigos da LigorioTec guardam só o id.
function links(prefixo, campoArquivo) {
  const k = (t) => `${prefixo}:${t}`;
  const valor = (c, id) => (c === LEGADO ? id : `${c}|${id}`);
  const ler = (v) => {
    if (!v || typeof v !== 'string') return null;
    const i = v.indexOf('|');
    return i < 0 ? { conta: LEGADO, id: v } : { conta: v.slice(0, i), id: v.slice(i + 1) };
  };
  return {
    async gravar(tk, id, conta) {
      const c = await podeGravar(conta);
      if (redis) { await redis.set(k(tk), valor(c, id)); return; }
      const raiz = await lerArquivo();
      raiz[campoArquivo] = { ...(raiz[campoArquivo] || {}), [tk]: valor(c, id) };
      await gravarArquivo(raiz);
    },
    async apagar(tk) {
      if (!tk) return;
      if (redis) { await redis.del(k(tk)); return; }
      const raiz = await lerArquivo();
      if (raiz[campoArquivo]) delete raiz[campoArquivo][tk];
      await gravarArquivo(raiz);
    },
    async achar(tk) {
      const v = redis ? await redis.get(k(tk)) : ((await lerArquivo())[campoArquivo] || {})[tk];
      const a = ler(v);
      return a && contaValida(a.conta) ? a : null;
    },
  };
}
const L_REL = links('link', 'links');
const L_VIS = links('visita-link', 'visitaLinks');
const L_PROP = links('proposta-link', 'propostaLinks');
const L_CLI = links('cliente-link', 'clienteLinks');

// O item achado pelo link vem com "conta" preenchida: quem grava de novo informa essa conta
export const gravarLink = (tk, id, conta) => L_REL.gravar(tk, id, conta);
export const apagarLink = (tk) => L_REL.apagar(tk);
export async function relatorioPorToken(tk) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(tk || '')) return null;
  const a = await L_REL.achar(tk);
  if (!a) return null;
  const r = await lerRelatorio(a.id, a.conta);
  // só vale se o link ainda for o atual e estiver ativo
  if (!r || !r.compartilhar || r.compartilhar.token !== tk || !r.compartilhar.ativo) return null;
  return { ...r, conta: a.conta };
}

// De qual conta é um link, mesmo desativado (para a página de link indisponível mostrar a empresa certa)

export async function contaDoLink(tipo, tk) {
  const l = { relatorio: L_REL, visita: L_VIS, proposta: L_PROP, cliente: L_CLI }[tipo];
  if (!l || !/^[A-Za-z0-9_-]{16,64}$/.test(tk || '')) return null;
  return (await l.achar(tk).catch(() => null))?.conta || null;
}

/* ---------- tentativas (contra força bruta e envios em massa) ---------- */
const memTentativas = new Map(); // uso local, sem Redis
const kTent = (ip) => `login-tentativas:${ip}`;

// soma uma tentativa e devolve quantas houve na janela
export async function contarTentativa(ip, janelaSeg) {
  if (redis) {
    const n = await redis.incr(kTent(ip));
    if (n === 1) await redis.expire(kTent(ip), janelaSeg);
    return n;
  }
  const agora = Date.now();
  const t = memTentativas.get(ip);
  if (!t || t.ate < agora) { memTentativas.set(ip, { n: 1, ate: agora + janelaSeg * 1000 }); return 1; }
  t.n++;
  return t.n;
}

export async function limparTentativas(ip) {
  if (redis) { await redis.del(kTent(ip)); return; }
  memTentativas.delete(ip);
}

/* ---------- solicitações de visita técnica ---------- */
export const listarVisitas = (conta) => VIS.listar(conta);
export const lerVisita = (id, conta) => VIS.ler(id, conta);
export const gravarVisita = (v, conta) => VIS.gravar(v, conta);
export const excluirVisita = (id, conta) => VIS.excluir(id, conta);
export const gravarLinkVisita = (tk, id, conta) => L_VIS.gravar(tk, id, conta);
export const apagarLinkVisita = (tk) => L_VIS.apagar(tk);
export async function visitaPorToken(tk) {
  if (!/^[a-f0-9]{24,64}$/.test(tk || '')) return null;
  const a = await L_VIS.achar(tk);
  if (!a) return null;
  const v = await lerVisita(a.id, a.conta);
  return v && v.token === tk ? { ...v, conta: a.conta } : null;
}

/* ---------- propostas comerciais ---------- */
export const listarPropostas = (conta) => PROP.listar(conta);
export const lerProposta = (id, conta) => PROP.ler(id, conta);
export const gravarProposta = (p, conta) => PROP.gravar(p, conta);
export const excluirProposta = (id, conta) => PROP.excluir(id, conta);
export const gravarLinkProposta = (tk, id, conta) => L_PROP.gravar(tk, id, conta);
export const apagarLinkProposta = (tk) => L_PROP.apagar(tk);
export async function propostaPorToken(tk) {
  if (!/^[a-f0-9]{32,64}$/.test(tk || '')) return null;
  const a = await L_PROP.achar(tk);
  if (!a) return null;
  const p = await lerProposta(a.id, a.conta);
  return p && p.token === tk && p.linkAtivo ? { ...p, conta: a.conta } : null;
}

/* ---------- clientes (link único com tudo do cliente) ---------- */
export const listarClientes = (conta) => CLI.listar(conta);
export const lerCliente = (id, conta) => CLI.ler(id, conta);
export const gravarCliente = (c, conta) => CLI.gravar(c, conta);
export const excluirCliente = (id, conta) => CLI.excluir(id, conta);
export const gravarLinkCliente = (tk, id, conta) => L_CLI.gravar(tk, id, conta);
export const apagarLinkCliente = (tk) => L_CLI.apagar(tk);
export async function clientePorToken(tk) {
  if (!/^[a-f0-9]{32,64}$/.test(tk || '')) return null;
  const a = await L_CLI.achar(tk);
  if (!a) return null;
  const c = await lerCliente(a.id, a.conta);
  return c && c.token === tk && c.linkAtivo ? { ...c, conta: a.conta } : null;
}

/* ---------- contas e usuários (valem para o sistema todo) ---------- */
const kConta = (id) => `conta:${id}`;
const kUsuario = (email) => `usuario:${email}`;
const kEquipe = (conta) => `equipe:${conta}`;
const kUsuarioId = (id) => `usuario-id:${id}`;
export const emailLimpo = (s) => String(s || '').trim().toLowerCase().slice(0, 160);

export async function lerConta(id) {
  if (!contaValida(id)) return null;
  if (redis) return (await redis.get(kConta(id))) || null;
  return ((await lerArquivo()).contasInfo || {})[id] || null;
}

export async function gravarConta(c) {
  if (redis) {
    await redis.set(kConta(c.id), c);
    await redis.zadd('contas', { score: Date.parse(c.criadoEm) || Date.now(), member: c.id });
    return c;
  }
  const raiz = await lerArquivo();
  raiz.contasInfo = { ...(raiz.contasInfo || {}), [c.id]: c };
  await gravarArquivo(raiz);
  return c;
}

export async function lerUsuario(email) {
  const e = emailLimpo(email);
  if (!e) return null;
  if (redis) return (await redis.get(kUsuario(e))) || null;
  return ((await lerArquivo()).usuarios || {})[e] || null;
}

export async function gravarUsuario(u) {
  const e = emailLimpo(u.email);
  const doc = { ...u, email: e };
  if (redis) {
    await redis.set(kUsuario(e), doc);
    await redis.set(kUsuarioId(doc.id), e);
    await redis.sadd(kEquipe(doc.conta), e);
    return doc;
  }
  const raiz = await lerArquivo();
  raiz.usuarios = { ...(raiz.usuarios || {}), [e]: doc };
  await gravarArquivo(raiz);
  return doc;
}

// Pessoas com acesso a uma conta (sem a senha)
export async function usuariosDaConta(conta) {
  let lista;
  if (redis) {
    const emails = await redis.smembers(kEquipe(conta));
    lista = emails.length ? (await redis.mget(...emails.map(kUsuario))).filter(Boolean) : [];
  } else {
    lista = Object.values((await lerArquivo()).usuarios || {}).filter((u) => u.conta === conta);
  }
  // sem a senha nem o segredo da verificação em duas etapas; só se ela está ligada
  return lista.filter((u) => u.conta === conta).map(({ hash, sal, totp, totpPendente, ...u }) => ({ ...u, doisFatores: !!totp?.ativo }));
}

// Pessoa pelo identificador guardado na sessão
export async function lerUsuarioPorId(id) {
  if (!/^[a-z0-9]{3,40}$/.test(id || '')) return null;
  if (redis) {
    const e = await redis.get(kUsuarioId(id));
    return e ? lerUsuario(e) : null;
  }
  return Object.values((await lerArquivo()).usuarios || {}).find((u) => u.id === id) || null;
}

/* ---------- painel das contas (só para a LigorioTec) ---------- */
export async function listarContas() {
  if (redis) {
    const ids = await redis.zrange('contas', 0, -1, { rev: true });
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      out.push(...(await redis.mget(...ids.slice(i, i + 50).map(kConta))).filter(Boolean));
    }
    return out;
  }
  return Object.values((await lerArquivo()).contasInfo || {}).sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
}

// Quantas ordens, visitas, propostas e clientes a conta tem (mostra se a empresa está usando)
export async function usoDaConta(conta) {
  const nomes = ['relatorios', 'visitas', 'propostas', 'clientes'];
  if (redis) {
    const n = await Promise.all(nomes.map((k) => redis.zcard(pre(conta) + k)));
    return Object.fromEntries(nomes.map((k, i) => [k, n[i]]));
  }
  const { db } = await abrir(conta);
  return Object.fromEntries(nomes.map((k) => [k, Object.keys(db[k] || {}).length]));
}
