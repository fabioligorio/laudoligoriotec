'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { brl, fdate } from '@/lib/format';
import { PERIODOS, noPeriodo, dataDoConcluido } from '@/lib/periodo';
import { FORMAS, pago, hojeBR } from '@/lib/pagamento';
import Menu from './Menu';

const totalDe = (r) => (r.servicos || 0) + (r.produtos || 0);
const FILTROS = [
  ['todos', 'Concluídos'],
  ['receber', 'A receber'],
  ['recebidos', 'Recebidos'],
];

async function gravarPagamento(id, pagamento) {
  const res = await fetch(`/api/relatorios/${id}`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pagamento }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.erro || 'Não foi possível salvar.');
  return j.pagamento || null;
}

// Financeiro: o que foi feito, o que já entrou e o que falta receber
export default function Financeiro({ inicial }) {
  const [lista, setLista] = useState(inicial);
  const [periodo, setPeriodo] = useState('mes');
  const [filtro, setFiltro] = useState('todos');
  const [busca, setBusca] = useState('');
  const [oculto, setOculto] = useState(false);
  const [marcando, setMarcando] = useState(null); // { id, em, forma, erro, enviando }
  const [desfazer, setDesfazer] = useState('');
  const [aviso, setAviso] = useState('');

  // esconder os totais (lembra a escolha neste aparelho)
  useEffect(() => {
    try { setOculto(localStorage.getItem('lt_ocultar_valores') === '1'); } catch {}
    const q = new URLSearchParams(window.location.search).get('ver');
    if (FILTROS.some(([k]) => k === q)) setFiltro(q);
  }, []);
  function alternar() {
    setOculto((o) => {
      try { localStorage.setItem('lt_ocultar_valores', o ? '0' : '1'); } catch {}
      return !o;
    });
  }

  const comDia = useMemo(() => lista.map((r) => ({ ...r, dia: r.status === 'concluido' ? dataDoConcluido(r) : '' })), [lista]);
  const concluidos = comDia.filter((r) => r.status === 'concluido' && noPeriodo(r.dia, periodo));
  const servicos = concluidos.reduce((a, r) => a + (r.servicos || 0), 0);
  const produtos = concluidos.reduce((a, r) => a + (r.produtos || 0), 0);
  const total = servicos + produtos;
  // recebido: pelo dia em que o dinheiro entrou
  const recebidos = comDia.filter((r) => pago(r) && noPeriodo(r.pagamento.em, periodo));
  const recebido = recebidos.reduce((a, r) => a + totalDe(r), 0);
  // a receber: tudo o que ainda não foi pago, de qualquer época
  const pendentes = comDia.filter((r) => !pago(r));
  const aReceber = pendentes.reduce((a, r) => a + Math.max(0, totalDe(r) - (r.sinalPago?.valor || 0)), 0);
  const pendFeitos = pendentes.filter((r) => r.status === 'concluido');
  const v = (n) => (oculto ? 'R$ ••••' : `R$ ${brl(n)}`);

  const base =
    filtro === 'receber'
      ? [...pendentes].sort((a, b) => (a.status === b.status ? String(a.dia || a.data).localeCompare(String(b.dia || b.data)) : a.status === 'concluido' ? -1 : 1))
      : filtro === 'recebidos'
        ? [...recebidos].sort((a, b) => b.pagamento.em.localeCompare(a.pagamento.em))
        : [...concluidos].sort((a, b) => (a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0));
  const q = busca.trim().toLowerCase();
  const visiveis = q ? base.filter((r) => [r.cliente, r.equip, r.num].some((x) => String(x || '').toLowerCase().includes(q))) : base;

  function abrir(r) {
    setAviso('');
    setMarcando({ id: r.id, em: hojeBR(), forma: 'PIX', erro: '', enviando: false });
  }
  async function confirmar() {
    const m = marcando;
    setMarcando({ ...m, enviando: true, erro: '' });
    try {
      const p = await gravarPagamento(m.id, { em: m.em, forma: m.forma });
      setLista((l) => l.map((x) => (x.id === m.id ? { ...x, pagamento: p } : x)));
      const r = lista.find((x) => x.id === m.id);
      setAviso(`Recebido: ${r?.cliente || 'ordem'} · R$ ${brl(totalDe(r || {}))}.`);
      setMarcando(null);
    } catch (e) {
      setMarcando({ ...m, enviando: false, erro: e.message });
    }
  }
  async function voltarPendente(r) {
    if (desfazer !== r.id) {
      setDesfazer(r.id);
      setTimeout(() => setDesfazer((d) => (d === r.id ? '' : d)), 4000);
      return;
    }
    setDesfazer('');
    try {
      await gravarPagamento(r.id, null);
      setLista((l) => l.map((x) => (x.id === r.id ? { ...x, pagamento: null } : x)));
      setAviso(`${r.cliente || 'A ordem'} voltou para a receber.`);
    } catch (e) {
      setAviso(e.message);
    }
  }

  const vazio = {
    todos: [`Nenhum serviço concluído ${periodo === 'tudo' ? 'ainda' : 'nesse período'}`, <>Quando uma ordem for marcada como <b>Concluído</b>, ela aparece aqui.</>],
    receber: ['Nada a receber', 'Todos os serviços aprovados e concluídos já foram pagos.'],
    recebidos: [`Nenhum recebimento ${periodo === 'tudo' ? 'registrado ainda' : 'nesse período'}`, <>Em <b>A receber</b>, use <b>Marcar recebido</b> quando o cliente pagar.</>],
  }[filtro];

  return (
    <>
      <Menu />

      <main className="lista fin" id="conteudo" tabIndex={-1}>
        <div className="lista-titulo">
          <h2>Financeiro</h2>
          <p className="hint"><Link href="/relatorios">Ver relatórios: ticket médio, orçamentos aprovados e faturamento por técnico</Link></p>
        </div>

        <div className="fin-controles">
          <div className="chips" role="group" aria-label="Período">
            {PERIODOS.map(([k, t]) => (
              <button key={k} type="button" aria-pressed={periodo === k} onClick={() => setPeriodo(k)}>{t}</button>
            ))}
          </div>
          <button type="button" className="olho" onClick={alternar} aria-pressed={oculto}>
            {oculto ? 'Mostrar totais' : 'Ocultar totais'}
          </button>
        </div>

        <section className="fat-grade" aria-label="Totais">
          <div className="fat-total">
            <span>Serviços concluídos</span>
            <b>{v(total)}</b>
            <small>{concluidos.length} {concluidos.length === 1 ? 'ordem' : 'ordens'} · serviços {v(servicos)} · peças {v(produtos)}</small>
          </div>
          <button type="button" className={'fat-card' + (filtro === 'recebidos' ? ' ativo' : '')} onClick={() => setFiltro('recebidos')}>
            <span><i className="pt serv" />Recebido</span>
            <b>{v(recebido)}</b>
            <small>{recebidos.length} {recebidos.length === 1 ? 'pagamento' : 'pagamentos'} no período</small>
          </button>
          <button type="button" className={'fat-card receber' + (filtro === 'receber' ? ' ativo' : '')} onClick={() => setFiltro('receber')}>
            <span><i className="pt prod" />A receber</span>
            <b>{v(aReceber)}</b>
            <small>{pendentes.length === 0 ? 'nada pendente' : `${pendFeitos.length} ${pendFeitos.length === 1 ? 'serviço feito' : 'serviços feitos'}${pendentes.length > pendFeitos.length ? ` + ${pendentes.length - pendFeitos.length} aprovado${pendentes.length - pendFeitos.length > 1 ? 's' : ''}` : ''} · de qualquer data`}</small>
          </button>
        </section>

        <div className="fin-lista-topo">
          <div className="seg fin-filtro" role="group" aria-label="Mostrar">
            {FILTROS.map(([k, t]) => (
              <button key={k} type="button" aria-pressed={filtro === k} onClick={() => { setFiltro(k); setMarcando(null); }}>
                {t}{k === 'receber' && pendentes.length > 0 ? <span className="pc-n"> {pendentes.length}</span> : null}
              </button>
            ))}
          </div>
          <input type="search" aria-label="Buscar por cliente, equipamento ou nº" placeholder="Buscar por cliente, equipamento ou nº" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>

        {aviso && <p className="eq-aviso" role="status">{aviso}</p>}

        {visiveis.length === 0 ? (
          <div className="vazio">
            <strong>{vazio[0]}</strong>
            <span>{vazio[1]}</span>
          </div>
        ) : (
          <div className="fin-itens">
            <div className="fin-linha cab so-desktop" aria-hidden="true">
              <span>{filtro === 'recebidos' ? 'Recebido em' : 'Concluído'}</span><span>Cliente</span><span className="n">Total</span><span>Pagamento</span>
            </div>
            {visiveis.map((r) => {
              const aberto = marcando?.id === r.id;
              return (
                <div key={r.id} className={'fin-linha' + (aberto ? ' aberta' : '')}>
                  <span className="fin-data">
                    {filtro === 'recebidos' ? fdate(r.pagamento.em) : r.status === 'concluido' ? fdate(r.dia) : <em className="fin-afazer">Serviço a fazer</em>}
                  </span>
                  <Link href={`/r/${r.id}`} className="fin-cli">
                    <b>{r.cliente || 'Sem nome'}</b>
                    <small>{[r.equip, r.num && `nº ${r.num}`].filter(Boolean).join(' · ')}</small>
                  </Link>
                  <span className="n fin-tot" data-rotulo="Total">R$ {brl(totalDe(r))}</span>
                  <span className="fin-pag">
                    {pago(r) ? (
                      <>
                        <span className="fin-st pago">Recebido {fdate(r.pagamento.em).slice(0, 5)} · {r.pagamento.forma}</span>
                        <button type="button" className="fin-acao leve" onClick={() => voltarPendente(r)}>
                          {desfazer === r.id ? 'Confirmar' : 'Desfazer'}
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="fin-st pendente">A receber</span>
                        {!aberto && <button type="button" className="fin-acao" onClick={() => abrir(r)}>Marcar recebido</button>}
                      </>
                    )}
                  </span>
                  {aberto && (
                    <div className="fin-marcar">
                      <label>Recebido em
                        <input type="date" value={marcando.em} max={hojeBR()} onChange={(e) => setMarcando({ ...marcando, em: e.target.value, erro: '' })} />
                      </label>
                      <label>Forma
                        <select value={marcando.forma} onChange={(e) => setMarcando({ ...marcando, forma: e.target.value })}>
                          {FORMAS.map((f) => <option key={f}>{f}</option>)}
                        </select>
                      </label>
                      <div className="fin-marcar-bts">
                        <button type="button" className="btn primary" disabled={marcando.enviando} onClick={confirmar}>
                          {marcando.enviando ? 'Salvando…' : `Confirmar R$ ${brl(totalDe(r))}`}
                        </button>
                        <button type="button" className="btn ghost" onClick={() => setMarcando(null)}>Cancelar</button>
                      </div>
                      {marcando.erro && <p className="estado erro" role="alert">{marcando.erro}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
