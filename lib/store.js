// Armazenamento dos relatórios.
// Na Vercel: Upstash Redis (um registro JSON por relatório + um índice ordenado).
// No seu computador, sem variáveis configuradas: arquivo .data/db.json.
import { Redis } from '@upstash/redis';
import { promises as fs } from 'fs';
import path from 'path';
import { resumo } from './format';

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const K_INDEX = 'relatorios';
const kRel = (id) => `relatorio:${id}`;
const K_MODELO = 'modelo';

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
    throw new Error('Banco não configurado: conecte o Upstash Redis ao projeto na Vercel.');
  }
  await fs.mkdir(path.dirname(DB_FILE), { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2));
}

/* ---------- relatórios ---------- */
export async function listarRelatorios() {
  if (redis) {
    const ids = await redis.zrange(K_INDEX, 0, -1, { rev: true });
    if (!ids.length) return [];
    const docs = await redis.mget(...ids.map(kRel));
    return docs.filter(Boolean).map(resumo);
  }
  const db = await lerArquivo();
  return Object.values(db.relatorios)
    .sort((a, b) => String(b.atualizadoEm).localeCompare(String(a.atualizadoEm)))
    .map(resumo);
}

// Todos os relatórios completos (para o backup)
export async function todosRelatorios() {
  if (redis) {
    const ids = await redis.zrange(K_INDEX, 0, -1, { rev: true });
    const out = [];
    // em blocos, para não pedir tudo de uma vez
    for (let i = 0; i < ids.length; i += 50) {
      const docs = await redis.mget(...ids.slice(i, i + 50).map(kRel));
      out.push(...docs.filter(Boolean));
    }
    return out;
  }
  const db = await lerArquivo();
  return Object.values(db.relatorios);
}

export async function lerRelatorio(id) {
  if (redis) return (await redis.get(kRel(id))) || null;
  const db = await lerArquivo();
  return db.relatorios[id] || null;
}

export async function gravarRelatorio(r) {
  if (redis) {
    await redis.set(kRel(r.id), r);
    await redis.zadd(K_INDEX, { score: Date.parse(r.atualizadoEm) || Date.now(), member: r.id });
    return r;
  }
  const db = await lerArquivo();
  db.relatorios[r.id] = r;
  await gravarArquivo(db);
  return r;
}

export async function excluirRelatorio(id) {
  if (redis) {
    await redis.del(kRel(id));
    await redis.zrem(K_INDEX, id);
    return;
  }
  const db = await lerArquivo();
  delete db.relatorios[id];
  await gravarArquivo(db);
}

/* ---------- modelo ---------- */
export async function lerModelo() {
  if (redis) return (await redis.get(K_MODELO)) || null;
  return (await lerArquivo()).modelo || null;
}

export async function gravarModelo(m) {
  if (redis) {
    await redis.set(K_MODELO, m);
    return m;
  }
  const db = await lerArquivo();
  db.modelo = m;
  await gravarArquivo(db);
  return m;
}

/* ---------- dados da empresa ---------- */
const K_EMPRESA = 'empresa';

export async function lerEmpresa() {
  if (redis) return (await redis.get(K_EMPRESA)) || null;
  return (await lerArquivo()).empresa || null;
}

export async function gravarEmpresa(e) {
  if (redis) {
    await redis.set(K_EMPRESA, e);
    return e;
  }
  const db = await lerArquivo();
  db.empresa = e;
  await gravarArquivo(db);
  return e;
}

/* ---------- links do cliente ---------- */
// Cada relatório compartilhado tem um código secreto (token) que aponta para ele.
const kLink = (token) => `link:${token}`;

export async function gravarLink(token, id) {
  if (redis) { await redis.set(kLink(token), id); return; }
  const db = await lerArquivo();
  db.links = { ...(db.links || {}), [token]: id };
  await gravarArquivo(db);
}

export async function apagarLink(token) {
  if (!token) return;
  if (redis) { await redis.del(kLink(token)); return; }
  const db = await lerArquivo();
  if (db.links) delete db.links[token];
  await gravarArquivo(db);
}

export async function relatorioPorToken(token) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token || '')) return null;
  const id = redis ? await redis.get(kLink(token)) : ((await lerArquivo()).links || {})[token];
  if (!id) return null;
  const r = await lerRelatorio(id);
  // só vale se o link ainda for o atual e estiver ativo
  if (!r || !r.compartilhar || r.compartilhar.token !== token || !r.compartilhar.ativo) return null;
  return r;
}

/* ---------- tentativas de login (contra força bruta) ---------- */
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
const K_VISITAS = 'visitas';
const kVis = (id) => `visita:${id}`;

export async function listarVisitas() {
  if (redis) {
    const ids = await redis.zrange(K_VISITAS, 0, -1, { rev: true });
    if (!ids.length) return [];
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      const docs = await redis.mget(...ids.slice(i, i + 50).map(kVis));
      out.push(...docs.filter(Boolean));
    }
    return out;
  }
  const db = await lerArquivo();
  return Object.values(db.visitas || {}).sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
}

export async function lerVisita(id) {
  if (!/^[\w-]{8,64}$/.test(id || '')) return null;
  if (redis) return (await redis.get(kVis(id))) || null;
  return ((await lerArquivo()).visitas || {})[id] || null;
}

export async function gravarVisita(v) {
  if (redis) {
    await redis.set(kVis(v.id), v);
    // ordem pela data do pedido (a mais nova primeiro)
    await redis.zadd(K_VISITAS, { score: Date.parse(v.criadoEm) || Date.now(), member: v.id });
    return v;
  }
  const db = await lerArquivo();
  db.visitas = { ...(db.visitas || {}), [v.id]: v };
  await gravarArquivo(db);
  return v;
}

export async function excluirVisita(id) {
  if (redis) {
    await redis.del(kVis(id));
    await redis.zrem(K_VISITAS, id);
    return;
  }
  const db = await lerArquivo();
  if (db.visitas) delete db.visitas[id];
  await gravarArquivo(db);
}

// link que o cliente abre para ver e confirmar a visita
const kVisLink = (token) => `visita-link:${token}`;

export async function gravarLinkVisita(token, id) {
  if (redis) { await redis.set(kVisLink(token), id); return; }
  const db = await lerArquivo();
  db.visitaLinks = { ...(db.visitaLinks || {}), [token]: id };
  await gravarArquivo(db);
}

export async function apagarLinkVisita(token) {
  if (!token) return;
  if (redis) { await redis.del(kVisLink(token)); return; }
  const db = await lerArquivo();
  if (db.visitaLinks) delete db.visitaLinks[token];
  await gravarArquivo(db);
}

export async function visitaPorToken(token) {
  if (!/^[a-f0-9]{24,64}$/.test(token || '')) return null;
  const id = redis ? await redis.get(kVisLink(token)) : ((await lerArquivo()).visitaLinks || {})[token];
  if (!id) return null;
  const v = await lerVisita(id);
  return v && v.token === token ? v : null;
}

/* ---------- propostas comerciais ---------- */
const K_PROPOSTAS = 'propostas';
const kProp = (id) => `proposta:${id}`;
const kPropLink = (token) => `proposta-link:${token}`;

export async function listarPropostas() {
  if (redis) {
    const ids = await redis.zrange(K_PROPOSTAS, 0, -1, { rev: true });
    if (!ids.length) return [];
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      const docs = await redis.mget(...ids.slice(i, i + 50).map(kProp));
      out.push(...docs.filter(Boolean));
    }
    return out;
  }
  const db = await lerArquivo();
  return Object.values(db.propostas || {}).sort((a, b) => String(b.atualizadoEm).localeCompare(String(a.atualizadoEm)));
}

export async function lerProposta(id) {
  if (!/^[\w-]{8,64}$/.test(id || '')) return null;
  if (redis) return (await redis.get(kProp(id))) || null;
  return ((await lerArquivo()).propostas || {})[id] || null;
}

export async function gravarProposta(p) {
  if (redis) {
    await redis.set(kProp(p.id), p);
    await redis.zadd(K_PROPOSTAS, { score: Date.parse(p.atualizadoEm) || Date.now(), member: p.id });
    return p;
  }
  const db = await lerArquivo();
  db.propostas = { ...(db.propostas || {}), [p.id]: p };
  await gravarArquivo(db);
  return p;
}

export async function excluirProposta(id) {
  if (redis) {
    await redis.del(kProp(id));
    await redis.zrem(K_PROPOSTAS, id);
    return;
  }
  const db = await lerArquivo();
  if (db.propostas) delete db.propostas[id];
  await gravarArquivo(db);
}

export async function gravarLinkProposta(token, id) {
  if (redis) { await redis.set(kPropLink(token), id); return; }
  const db = await lerArquivo();
  db.propostaLinks = { ...(db.propostaLinks || {}), [token]: id };
  await gravarArquivo(db);
}

export async function apagarLinkProposta(token) {
  if (!token) return;
  if (redis) { await redis.del(kPropLink(token)); return; }
  const db = await lerArquivo();
  if (db.propostaLinks) delete db.propostaLinks[token];
  await gravarArquivo(db);
}

export async function propostaPorToken(token) {
  if (!/^[a-f0-9]{32,64}$/.test(token || '')) return null;
  const id = redis ? await redis.get(kPropLink(token)) : ((await lerArquivo()).propostaLinks || {})[token];
  if (!id) return null;
  const p = await lerProposta(id);
  return p && p.token === token && p.linkAtivo ? p : null;
}

/* ---------- clientes (link único com tudo do cliente) ---------- */
const K_CLIENTES = 'clientes';
const kCli = (id) => `cliente:${id}`;
const kCliLink = (token) => `cliente-link:${token}`;

export async function listarClientes() {
  if (redis) {
    const ids = await redis.zrange(K_CLIENTES, 0, -1, { rev: true });
    if (!ids.length) return [];
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      const docs = await redis.mget(...ids.slice(i, i + 50).map(kCli));
      out.push(...docs.filter(Boolean));
    }
    return out;
  }
  const db = await lerArquivo();
  return Object.values(db.clientes || {}).sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
}

export async function lerCliente(id) {
  if (!/^[\w-]{8,64}$/.test(id || '')) return null;
  if (redis) return (await redis.get(kCli(id))) || null;
  return ((await lerArquivo()).clientes || {})[id] || null;
}

export async function gravarCliente(c) {
  if (redis) {
    await redis.set(kCli(c.id), c);
    await redis.zadd(K_CLIENTES, { score: Date.parse(c.atualizadoEm) || Date.now(), member: c.id });
    return c;
  }
  const db = await lerArquivo();
  db.clientes = { ...(db.clientes || {}), [c.id]: c };
  await gravarArquivo(db);
  return c;
}

export async function excluirCliente(id) {
  if (redis) {
    await redis.del(kCli(id));
    await redis.zrem(K_CLIENTES, id);
    return;
  }
  const db = await lerArquivo();
  if (db.clientes) delete db.clientes[id];
  await gravarArquivo(db);
}

export async function gravarLinkCliente(token, id) {
  if (redis) { await redis.set(kCliLink(token), id); return; }
  const db = await lerArquivo();
  db.clienteLinks = { ...(db.clienteLinks || {}), [token]: id };
  await gravarArquivo(db);
}

export async function apagarLinkCliente(token) {
  if (!token) return;
  if (redis) { await redis.del(kCliLink(token)); return; }
  const db = await lerArquivo();
  if (db.clienteLinks) delete db.clienteLinks[token];
  await gravarArquivo(db);
}

export async function clientePorToken(token) {
  if (!/^[a-f0-9]{32,64}$/.test(token || '')) return null;
  const id = redis ? await redis.get(kCliLink(token)) : ((await lerArquivo()).clienteLinks || {})[token];
  if (!id) return null;
  const c = await lerCliente(id);
  return c && c.token === token && c.linkAtivo ? c : null;
}
