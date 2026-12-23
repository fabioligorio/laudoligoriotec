'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { brl, fdate } from '@/lib/format';
import { CATEGORIAS } from '@/lib/status';
import Menu from './Menu';
import { abrirNovo } from './NovoTrabalho';

// Janela para escolher o tipo ao criar um atendimento novo
// Primeiro: é sobre um equipamento ou um serviço? Depois: o que vai para o cliente.
export function EscolherTipo({ aberto, fechar, escolher, ocupado, categoriaInicial = 'equipamento' }) {
  const [cat, setCat] = useState(categoriaInicial);
  useEffect(() => { if (aberto) setCat(categoriaInicial); }, [aberto, categoriaInicial]);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e) => e.key === 'Escape' && fechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aberto, fechar]);
  if (!aberto) return null;
  const serv = cat === 'servico';
  return (
    <div className="modal-fundo" onClick={fechar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-tipo" onClick={(e) => e.stopPropagation()}>
        <div className="modal-topo">
          <h3 id="titulo-tipo">Nova ordem de serviço</h3>
          <button type="button" className="icon-btn" aria-label="Fechar" onClick={fechar}>×</button>
        </div>
        <p className="hint">1. É sobre o quê?</p>
        <div className="cat-opcoes" role="radiogroup" aria-label="Categoria da ordem de serviço">
          {Object.entries(CATEGORIAS).map(([k, c]) => (
            <button key={k} type="button" role="radio" aria-checked={cat === k} className="cat-op" onClick={() => setCat(k)} autoFocus={cat === k}>
              <b>{c.rotulo}</b>
              <small>{c.desc}</small>
            </button>
          ))}
        </div>
        <p className="hint">2. O que você vai enviar ao cliente?</p>
        <div className="tipo-opcoes">
          <button type="button" className="tipo-op" onClick={() => escolher('laudo', cat)} disabled={ocupado}>
            <b>{serv ? 'Ordem de serviço e orçamento' : 'Laudo e orçamento'}</b>
            <small>{serv
              ? 'O que foi pedido, o que foi feito e o resultado (página 1), e o orçamento (página 2).'
              : 'Diagnóstico técnico completo (página 1) e orçamento (página 2).'}</small>
          </button>
          <button type="button" className="tipo-op" onClick={() => escolher('orcamento', cat)} disabled={ocupado}>
            <b>Somente orçamento</b>
            <small>Uma página só, com os serviços, {serv ? 'os materiais' : 'as peças'} e os valores.</small>
          </button>
        </div>
      </div>
    </div>
  );
}

// Etapas do trabalho, iguais para ordens e propostas
export const ETAPAS = [
  ['todos', 'Todos'],
  ['fazer', 'A fazer'],
  ['cliente', 'Com o cliente'],
  ['execucao', 'Em execução'],
  ['concluido', 'Concluídos'],
];
const ETAPA_OS = { rascunho: 'fazer', aguardando: 'cliente', aprovado: 'execucao', concluido: 'concluido' };
const ETAPA_PROP = { rascunho: 'fazer', enviada: 'cliente', aprovada: 'execucao', recusada: 'recusada' };
// links antigos (?status=rascunho…) continuam funcionando
const DO_STATUS = { rascunho: 'fazer', aguardando: 'cliente', aprovado: 'execucao', concluido: 'concluido', enviada: 'cliente', aprovada: 'execucao' };

function linhaOS(r) {
  const etapa = ETAPA_OS[r.status] || 'fazer';
  let sit = { rascunho: 'Rascunho', aguardando: 'Esperando aprovação', aprovado: 'Aprovado: executar', concluido: 'Concluído' }[r.status] || 'Rascunho';
  let pill = r.status;
  if (r.status === 'concluido' && !r.pagamento) { sit = 'Concluído · a receber'; pill = 'aguardando'; }
  if (r.status === 'concluido' && r.pagamento) sit = 'Concluído e pago';
  const tipo = r.tipo === 'orcamento' ? 'Orçamento' : r.categoria === 'servico' ? 'Ordem de serviço' : 'Laudo';
  return {
    chave: 'r' + r.id, id: r.id, kind: 'os', etapa, sit, pill, tipo, num: r.num, cliente: r.cliente, titulo: r.equip,
    data: r.data, total: r.total, href: `/r/${r.id}`, pdf: `/r/${r.id}/imprimir`, de: r.propostaNum,
    excluir: r.status !== 'concluido', categoria: r.categoria || 'equipamento',
  };
}
function linhaProposta(p) {
  const etapa = ETAPA_PROP[p.status] || 'fazer';
  const sit = { rascunho: 'Rascunho', enviada: 'Esperando o aceite', aprovada: 'Aceita: gerar ordem', recusada: 'Recusada' }[p.status] || 'Rascunho';
  const pill = { rascunho: 'rascunho', enviada: 'aguardando', aprovada: 'aprovado', recusada: 'cancelada' }[p.status] || 'rascunho';
  return {
    chave: 'p' + p.id, id: p.id, kind: 'proposta', etapa, sit, pill, tipo: 'Proposta', num: p.num, cliente: p.cliente, titulo: p.titulo,
    data: p.data, total: p.total, href: `/propostas/${p.id}`, excluir: p.status !== 'aprovada', categoria: 'servico',
  };
}

export default function Lista({ inicial, propostas: propsIniciais = [] }) {
  const router = useRouter();
  const [itens, setItens] = useState(inicial);
  const [propostas, setPropostas] = useState(propsIniciais);
  const [tipo, setTipo] = useState('tudo');
  const [filtro, setFiltro] = useState('todos');
  const [cat, setCat] = useState('todas');
  const [busca, setBusca] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [armado, setArmado] = useState('');
  const [importando, setImportando] = useState('');

  // vindo da página inicial: /laudos?novo=1 abre a escolha do tipo; /laudos?status=rascunho já filtra
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has('novo')) setTimeout(abrirNovo, 0);
    if (DO_STATUS[q.get('status')] || ETAPAS.some(([k]) => k === q.get('status'))) setFiltro(DO_STATUS[q.get('status')] || q.get('status'));
    if (['ordens', 'propostas'].includes(q.get('tipo'))) setTipo(q.get('tipo'));
    if (q.size) window.history.replaceState(null, '', '/laudos');
  }, []);

  // proposta aceita que já virou ordem aparece só pela ordem (sem duplicar)
  const linhas = useMemo(() => {
    const ordens = new Set(itens.map((r) => r.id));
    const ls = [
      ...itens.map(linhaOS),
      ...propostas.filter((p) => !(p.ordemId && ordens.has(p.ordemId))).map(linhaProposta),
    ];
    return ls.sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
  }, [itens, propostas]);
  const doTipo = (l) => tipo === 'tudo' || (tipo === 'propostas' ? l.kind === 'proposta' : l.kind === 'os');
  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return linhas.filter((l) =>
      (filtro === 'todos' ? l.etapa !== 'recusada' : l.etapa === filtro) && doTipo(l) &&
      (cat === 'todas' || l.categoria === cat) &&
      (!q || [l.cliente, l.titulo, l.num].some((v) => String(v || '').toLowerCase().includes(q)))
    );
  }, [linhas, filtro, cat, busca, tipo]);

  async function criar(corpo = {}) {
    setOcupado(true);
    setErro('');
    try {
      const res = await fetch('/api/relatorios', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.erro || 'Não foi possível criar.');
      router.push(`/r/${j.id}`);
    } catch (e) {
      setErro(e.message);
      setOcupado(false);
    }
  }

  async function excluir(l) {
    if (armado !== l.chave) {
      setArmado(l.chave);
      setTimeout(() => setArmado((a) => (a === l.chave ? '' : a)), 4000);
      return;
    }
    setArmado('');
    const res = await fetch(l.kind === 'proposta' ? `/api/propostas/${l.id}` : `/api/relatorios/${l.id}`, { method: 'DELETE' });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setErro(j.erro || 'Não foi possível excluir.'); return; }
    if (l.kind === 'proposta') setPropostas((ps) => ps.filter((p) => p.id !== l.id));
    else setItens((rs) => rs.filter((r) => r.id !== l.id));
  }

  // Lê o arquivo de backup e envia um relatório por vez
  async function importar(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    setErro('');
    let dados;
    try {
      dados = JSON.parse(await arquivo.text());
    } catch {
      setErro('Esse arquivo não é um backup válido.');
      return;
    }
    // aceita tanto o arquivo de backup quanto o .data/db.json do computador
    const lista = Array.isArray(dados.relatorios) ? dados.relatorios : Object.values(dados.relatorios || {});
    if (!lista.length && !dados.modelo) {
      setErro('Nenhum relatório encontrado nesse arquivo.');
      return;
    }
    const enviar = async (corpo) => {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Falha ao importar.');
      return j.resultado;
    };
    const cont = { importado: 0, atualizado: 0, 'ja-existe': 0, falha: 0 };
    try {
      if (dados.modelo) await enviar({ modelo: dados.modelo });
      for (let i = 0; i < lista.length; i++) {
        setImportando(`Importando ${i + 1} de ${lista.length}…`);
        try {
          cont[await enviar({ relatorio: lista[i] })]++;
        } catch {
          cont.falha++;
        }
      }
    } catch (err) {
      setErro(err.message);
    }
    const partes = [
      cont.importado && `${cont.importado} importado(s)`,
      cont.atualizado && `${cont.atualizado} atualizado(s)`,
      cont['ja-existe'] && `${cont['ja-existe']} já existia(m)`,
      cont.falha && `${cont.falha} com falha`,
    ].filter(Boolean);
    setImportando(`Importação concluída: ${partes.join(', ') || 'nada novo'}. Atualizando a lista…`);
    setTimeout(() => window.location.reload(), 1500);
  }

  const contagem = (s) => linhas.filter((l) => doTipo(l) && (s === 'todos' ? l.etapa !== 'recusada' : l.etapa === s)).length;
  const recusadas = linhas.filter((l) => l.etapa === 'recusada').length;

  return (
    <>
      <Menu />
      <input id="importar" type="file" accept="application/json,.json" onChange={importar} hidden />


      <main className="lista" id="conteudo" tabIndex={-1}>
        <div className="lista-cab">
          <div className="lista-titulo">
            <h2>Meus <em>trabalhos</em></h2>
          </div>
          <div className="lista-acoes">
            <details className="lista-opcoes">
              <summary className="btn">Modelo e backup</summary>
              <div className="menu-itens">
                <Link href="/modelo">Editar modelo</Link>
                <a href="/api/backup" download>Baixar backup</a>
                <label htmlFor="importar">Importar backup</label>
              </div>
            </details>
          </div>
        </div>
        {erro && <p className="estado erro" role="alert">{erro}</p>}
        {importando && <p className="estado" role="status">{importando}</p>}

        {linhas.length === 0 ? (
          <div className="vazio">
            <strong>Nenhum trabalho ainda</strong>
            <span>Crie o primeiro a partir do modelo, ou abra o atendimento da Júlia como exemplo.</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="btn primary" type="button" onClick={abrirNovo}>+ Novo trabalho</button>
              <button className="btn" type="button" onClick={() => criar({ exemplo: true })} disabled={ocupado}>Abrir exemplo</button>
            </div>
          </div>
        ) : (
          <>
            <div className="filtros">
              <div className="chips" role="group" aria-label="Filtrar por situação">
                {[...ETAPAS, ...(recusadas ? [['recusada', 'Recusadas']] : [])].map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
                    {t} ({contagem(k)})
                  </button>
                ))}
              </div>
              <div className="chips" role="group" aria-label="Filtrar por tipo">
                {[['tudo', 'Tudo'], ['ordens', 'Ordens e orçamentos'], ['propostas', 'Propostas']].map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{t}</button>
                ))}
              </div>
              <input id="busca" type="search" aria-label="Buscar por cliente, equipamento, serviço ou nº" placeholder="Buscar por cliente, equipamento, serviço ou nº" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </div>
            <div className="tabela">
              <table>
                <thead>
                  <tr><th>Nº</th><th>Cliente</th><th>Trabalho</th><th>Data</th><th>Total</th><th>Situação</th><th /></tr>
                </thead>
                <tbody>
                  {visiveis.map((l) => (
                    <tr key={l.chave} className="linha">
                      <td className="num c-num" data-rotulo="Nº">{l.num}</td>
                      <td className="cli c-cli" data-rotulo="Cliente">{l.cliente || <em style={{ color: 'var(--muted)' }}>sem nome</em>}</td>
                      <td className="c-equip" data-rotulo="Trabalho">
                        <Link href={l.href} className="c-link">{l.titulo || <em style={{ color: 'var(--muted)' }}>sem título</em>}</Link>
                        <span className={'tag-tipo' + (l.kind === 'proposta' ? ' prop' : l.tipo === 'Ordem de serviço' ? ' serv' : '')}>{l.tipo}</span>
                        {l.de && <span className="tag-tipo prop" title="Gerada da proposta aceita">da {l.de}</span>}
                      </td>
                      <td className="num c-data" data-rotulo="Data">{fdate(l.data)}</td>
                      <td className="num c-total" data-rotulo="Total">R$ {brl(l.total)}</td>
                      <td className="c-sit"><span className={`pill ${l.pill}`}>{l.sit}</span></td>
                      <td className="c-acoes">
                        <div className="acoes">
                          <Link className="btn" href={l.href}>Abrir</Link>
                          {l.pdf && <a className="btn" href={l.pdf} target="_blank" rel="noopener" title="Abre pronto para salvar em PDF">PDF</a>}
                          {l.excluir && (
                            <button className="btn warn" type="button" onClick={() => excluir(l)}>
                              {armado === l.chave ? 'Confirmar' : 'Excluir'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {visiveis.length === 0 && (
                    <tr><td colSpan={7} style={{ color: 'var(--muted)', textAlign: 'center' }}>Nada encontrado com esse filtro.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </>
  );
}
