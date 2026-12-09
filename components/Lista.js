'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { brl, fdate } from '@/lib/format';
import { STATUS, TIPOS, CATEGORIAS } from '@/lib/status';
import Menu from './Menu';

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

export default function Lista({ inicial }) {
  const router = useRouter();
  const [itens, setItens] = useState(inicial);
  const [filtro, setFiltro] = useState('todos');
  const [cat, setCat] = useState('todas');
  const [busca, setBusca] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [armado, setArmado] = useState('');
  const [importando, setImportando] = useState('');
  const [escolhendo, setEscolhendo] = useState(false);

  // vindo da página inicial: /laudos?novo=1 abre a escolha do tipo; /laudos?status=rascunho já filtra
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has('novo')) setEscolhendo(true);
    if (['rascunho', 'aguardando', 'aprovado', 'concluido'].includes(q.get('status'))) setFiltro(q.get('status'));
    if (q.size) window.history.replaceState(null, '', '/laudos');
  }, []);

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return itens.filter((r) =>
      (filtro === 'todos' || r.status === filtro) &&
      (cat === 'todas' || (r.categoria || 'equipamento') === cat) &&
      (!q || [r.cliente, r.equip, r.num].some((v) => String(v || '').toLowerCase().includes(q)))
    );
  }, [itens, filtro, cat, busca]);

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

  async function excluir(id) {
    if (armado !== id) {
      setArmado(id);
      setTimeout(() => setArmado((a) => (a === id ? '' : a)), 4000);
      return;
    }
    setArmado('');
    const res = await fetch(`/api/relatorios/${id}`, { method: 'DELETE' });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setErro(j.erro || 'Não foi possível excluir.'); return; }
    setItens((l) => l.filter((r) => r.id !== id));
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

  const contagem = (s) => itens.filter((r) => s === 'todos' || r.status === s).length;

  return (
    <>
      <Menu />
      <input id="importar" type="file" accept="application/json,.json" onChange={importar} hidden />

      <EscolherTipo aberto={escolhendo} fechar={() => setEscolhendo(false)} escolher={(tipo, categoria) => criar({ tipo, categoria })} ocupado={ocupado} />

      {/* celular: botão flutuante para criar */}
      <button className="so-mobile fab" type="button" onClick={() => setEscolhendo(true)} disabled={ocupado} aria-label="Nova ordem de serviço">
        <span aria-hidden="true">+</span> Novo
      </button>

      <main className="lista" id="conteudo" tabIndex={-1}>
        <div className="lista-cab">
          <div className="lista-titulo">
            <h2>Ordens de <em>serviço</em></h2>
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
            <button className="btn primary so-desktop" type="button" onClick={() => setEscolhendo(true)} disabled={ocupado}>+ Nova ordem de serviço</button>
          </div>
        </div>
        {erro && <p className="estado erro" role="alert">{erro}</p>}
        {importando && <p className="estado" role="status">{importando}</p>}

        {itens.length === 0 ? (
          <div className="vazio">
            <strong>Nenhuma ordem de serviço ainda</strong>
            <span>Crie o primeiro a partir do modelo, ou abra o atendimento da Júlia como exemplo.</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="btn primary" type="button" onClick={() => setEscolhendo(true)} disabled={ocupado}>+ Nova ordem de serviço</button>
              <button className="btn" type="button" onClick={() => criar({ exemplo: true })} disabled={ocupado}>Abrir exemplo</button>
            </div>
          </div>
        ) : (
          <>
            <div className="filtros">
              <div className="chips" role="group" aria-label="Filtrar por situação">
                {[['todos', 'Todos'], ['rascunho', 'Rascunhos'], ['aguardando', 'Aguardando autorização'], ['aprovado', 'Aprovados'], ['concluido', 'Concluídos']].map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
                    {t} ({contagem(k)})
                  </button>
                ))}
              </div>
              <div className="chips" role="group" aria-label="Filtrar por categoria">
                {[['todas', 'Tudo'], ['equipamento', 'Equipamentos'], ['servico', 'Serviços']].map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={cat === k} onClick={() => setCat(k)}>{t}</button>
                ))}
              </div>
              <input id="busca" type="search" aria-label="Buscar por cliente, equipamento, serviço ou nº" placeholder="Buscar por cliente, equipamento, serviço ou nº" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </div>
            <div className="tabela">
              <table>
                <thead>
                  <tr><th>Nº</th><th>Cliente</th><th>Equipamento / serviço</th><th>Data</th><th>Total</th><th>Situação</th><th /></tr>
                </thead>
                <tbody>
                  {visiveis.map((r) => (
                    <tr key={r.id} className="linha">
                      <td className="num c-num" data-rotulo="Nº">{r.num}</td>
                      <td className="cli c-cli" data-rotulo="Cliente">{r.cliente || <em style={{ color: 'var(--muted)' }}>sem nome</em>}</td>
                      <td className="c-equip" data-rotulo="Equipamento / serviço">
                        {r.equip}
                        {r.categoria === 'servico' && <span className="tag-tipo serv">{CATEGORIAS.servico.curto}</span>}
                        {r.tipo === 'orcamento' && <span className="tag-tipo">{TIPOS.orcamento.curto}</span>}
                      </td>
                      <td className="num c-data" data-rotulo="Data">{fdate(r.data)}</td>
                      <td className="num c-total" data-rotulo="Total">R$ {brl(r.total)}</td>
                      <td className="c-sit"><span className={`pill ${r.status}`}>{(STATUS[r.status] || STATUS.rascunho).curto}</span></td>
                      <td className="c-acoes">
                        <div className="acoes">
                          <Link className="btn" href={`/r/${r.id}`}>{r.status === 'concluido' ? 'Abrir' : 'Editar'}</Link>
                          <a className="btn" href={`/r/${r.id}/imprimir`} target="_blank" rel="noopener" title="Abre o laudo e o orçamento prontos para salvar em PDF">PDF</a>
                          {r.status !== 'concluido' && (
                            <button className="btn warn" type="button" onClick={() => excluir(r.id)}>
                              {armado === r.id ? 'Confirmar' : 'Excluir'}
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
